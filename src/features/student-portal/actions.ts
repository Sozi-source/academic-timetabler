'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';

import { checkRateLimit, clearRateLimit } from '@/lib/security/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';

import {
  isStudentProfileGateActive,
  STUDENT_PROFILE_REQUIRED_HREF,
} from './guard';
import { studentProfileSchema } from './profile';
import { getStudentPortalIdentity } from './queries';
import {
  createStudentPortalSession,
  getStudentPortalSession,
  revokeStudentPortalSession,
} from './session';

export interface StudentLoginState {
  error: string | null;
}

export interface StudentActivationState {
  error: string | null;
}

const loginSchema = z.object({
  admissionNumber: z.string().trim().min(3).max(80),
  pin: z.string().trim().min(4).max(60),
});

const activationSchema = z.object({
  admissionNumber: z.string().trim().min(3).max(80),
  phoneNumber: z.string().trim().min(7).max(25),
  password: z.string().trim().min(4, 'Password must be at least 4 characters long').max(60),
  confirmPassword: z.string().trim(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export async function studentPortalLogin(
  _state: StudentLoginState,
  formData: FormData,
): Promise<StudentLoginState> {
  const parsed = loginSchema.safeParse({
    admissionNumber: formData.get('admissionNumber'),
    pin: formData.get('password') ?? formData.get('pin'),
  });

  if (!parsed.success) {
    return {
      error: 'Please enter your admission number and password.',
    };
  }

  const rateCheck = checkRateLimit(
    `student-login:${parsed.data.admissionNumber.toUpperCase()}`,
    5,
    15 * 60 * 1000,
  );

  if (!rateCheck.success) {
    const minutes = Math.ceil((rateCheck.retryAfterSec ?? 60) / 60);
    return {
      error: `Too many unsuccessful login attempts. Please try again in ${minutes} minute${minutes > 1 ? 's' : ''}.`,
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc('authenticate_student_portal', {
    supplied_admission_number: parsed.data.admissionNumber,
    supplied_pin: parsed.data.pin,
  });

  if (error || !data) {
    return {
      error: 'Admission number or password is incorrect.',
    };
  }

  clearRateLimit(`student-login:${parsed.data.admissionNumber.toUpperCase()}`);

  await createStudentPortalSession(data as string);

  const student = await getStudentPortalIdentity(data as string).catch(() => null);
  if (student && isStudentProfileGateActive(student)) {
    redirect(STUDENT_PROFILE_REQUIRED_HREF);
  }

  redirect('/student');
}

export async function activateStudentAccount(
  _state: StudentActivationState,
  formData: FormData,
): Promise<StudentActivationState> {
  const rawPassword = formData.get('password') ?? formData.get('newPassword') ?? formData.get('newPin');
  const rawConfirmPassword = formData.get('confirmPassword') ?? formData.get('confirmPin');

  const parsed = activationSchema.safeParse({
    admissionNumber: formData.get('admissionNumber'),
    phoneNumber: formData.get('phoneNumber'),
    password: rawPassword,
    confirmPassword: rawConfirmPassword,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      error: firstIssue ? firstIssue.message : 'Please check your details and try again.',
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc('activate_student_portal_account', {
    supplied_admission_number: parsed.data.admissionNumber,
    supplied_phone_number: parsed.data.phoneNumber,
    new_pin: parsed.data.password,
  });

  if (error || !data) {
    return {
      error: error?.message || 'Unable to activate account. Verify your admission & phone number.',
    };
  }

  await createStudentPortalSession(data as string);

  const student = await getStudentPortalIdentity(data as string).catch(() => null);
  if (student && isStudentProfileGateActive(student)) {
    redirect(STUDENT_PROFILE_REQUIRED_HREF);
  }

  redirect('/student');
}

export async function studentPortalLogout() {
  await revokeStudentPortalSession();

  redirect('/student/login');
}

export async function verifyStudentProfile(formData: FormData) {
  const session = await getStudentPortalSession();

  if (!session) {
    redirect('/student/login');
  }

  const fromRequired = formData.get('fromRequired') === '1';

  if (formData.get('privacyConsent') !== 'on') {
    redirect(
      `/student/profile?${fromRequired ? 'required=1&' : ''}error=${encodeURIComponent('Confirm the Data Privacy & Academic Use Notice before saving.')}`,
    );
  }

  const parsed = studentProfileSchema.safeParse({
    fullName: formData.get('fullName') ?? '',
    kcseIndexNumber: formData.get('kcseIndexNumber') ?? '',
    nationalIdNumber: formData.get('nationalIdNumber') ?? '',
    phoneNumber: formData.get('phoneNumber') ?? '',
    birthCertificateEntryNumber: formData.get('birthCertificateEntryNumber') ?? '',
    email: formData.get('email') ?? '',
  });

  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'invalid';
    redirect(`/student/profile?${fromRequired ? 'required=1&' : ''}error=${encodeURIComponent(msg)}`);
  }

  const kcseRaw = parsed.data.kcseIndexNumber.replace(/\s+/g, '');
  const kcse = /^\d{11}$/.test(kcseRaw)
    ? `${kcseRaw.slice(0, 8)}/${kcseRaw.slice(8)}`
    : kcseRaw;

  const admin = createAdminClient();

  const payload = {
    full_name: parsed.data.fullName,
    kcse_index_number: kcse,
    national_id_number: parsed.data.nationalIdNumber.replace(/\s+/g, ''),
    phone_number: parsed.data.phoneNumber,
    birth_certificate_entry_number: parsed.data.birthCertificateEntryNumber,
    email: parsed.data.email || null,
    details_verified_at: new Date().toISOString(),
  };

  const { error } = await admin
    .from('students')
    .update(payload)
    .eq('id', session.studentId);

  if (error) {
    redirect(`/student/profile?${fromRequired ? 'required=1&' : ''}error=save`);
  }

  await admin.from('student_profile_verifications').insert({
    student_id: session.studentId,
    full_name: payload.full_name,
    kcse_index_number: payload.kcse_index_number,
    national_id_number: payload.national_id_number,
    phone_number: payload.phone_number,
    birth_certificate_entry_number: payload.birth_certificate_entry_number,
    email: payload.email,
  });

  if (fromRequired) {
    redirect('/student?profile_saved=1');
  }

  redirect('/student/profile?saved=1');
}
