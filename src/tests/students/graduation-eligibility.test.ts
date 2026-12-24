import { describe, expect, it } from 'vitest';

import {
  evaluateGraduationEligibility,
  type KnecModuleRuleRef,
} from '@/features/students/graduation-eligibility';

const RULES: KnecModuleRuleRef[] = [
  { programmeCode: 'CHN', moduleId: 'm-1905-1', moduleCode: '1905/1', requirementRole: 'core' },
  { programmeCode: 'CHN', moduleId: 'm-1905-2', moduleCode: '1905/2', requirementRole: 'core' },
  { programmeCode: 'CND', moduleId: 'm-1905-1', moduleCode: '1905/1', requirementRole: 'core' },
  { programmeCode: 'CND', moduleId: 'm-1905-2', moduleCode: '1905/2', requirementRole: 'core' },
  { programmeCode: 'DHN', moduleId: 'm-2916-1', moduleCode: '2916/1', requirementRole: 'core' },
  { programmeCode: 'DHN', moduleId: 'm-2916-2', moduleCode: '2916/2', requirementRole: 'core' },
  { programmeCode: 'DHN', moduleId: 'm-2916-3', moduleCode: '2916/3', requirementRole: 'core' },
  { programmeCode: 'DHNT', moduleId: 'm-1905-1', moduleCode: '1905/1', requirementRole: 'prerequisite_cert' },
  { programmeCode: 'DHNT', moduleId: 'm-1905-2', moduleCode: '1905/2', requirementRole: 'prerequisite_cert' },
  { programmeCode: 'DHNT', moduleId: 'm-2916-2', moduleCode: '2916/2', requirementRole: 'transition_core' },
  { programmeCode: 'DHNT', moduleId: 'm-2916-3', moduleCode: '2916/3', requirementRole: 'transition_core' },
];

describe('evaluateGraduationEligibility', () => {
  it('returns null for non-completed students even if all KNEC modules are passed', () => {
    const result = evaluateGraduationEligibility({
      lifecycleStatus: 'active',
      programmeCode: 'CHN',
      rules: RULES,
      passedModuleIds: new Set(['m-1905-1', 'm-1905-2']),
    });
    expect(result.status).toBeNull();
  });

  it('marks Certificate student due for graduation when course + both 1905 modules are completed', () => {
    const result = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'CHN',
      rules: RULES,
      passedModuleIds: new Set(['m-1905-1', 'm-1905-2']),
    });
    expect(result).toEqual({
      status: 'due_for_graduation',
      requiredCount: 2,
      completedCount: 2,
      missingModuleCodes: [],
    });
  });

  it('keeps Certificate student as completed_course when missing a 1905 module', () => {
    const result = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'CND',
      rules: RULES,
      passedModuleIds: new Set(['m-1905-1']),
    });
    expect(result).toEqual({
      status: 'completed_course',
      requiredCount: 2,
      completedCount: 1,
      missingModuleCodes: ['1905/2'],
    });
  });

  it('requires all 3 core 2916 modules for Diploma (DHN/DND)', () => {
    const twoPassed = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'DHN',
      rules: RULES,
      passedModuleIds: new Set(['m-2916-1', 'm-2916-2']),
    });
    expect(twoPassed).toEqual({
      status: 'completed_course',
      requiredCount: 3,
      completedCount: 2,
      missingModuleCodes: ['2916/3'],
    });

    const allThree = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'DHN',
      rules: RULES,
      passedModuleIds: new Set(['m-2916-1', 'm-2916-2', 'm-2916-3']),
    });
    expect(allThree.status).toBe('due_for_graduation');
  });

  it('checks only transition_core (2916/2, 2916/3) for Transition Diploma (DHNT/DNDT)', () => {
    const onlyCert = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'DHNT',
      rules: RULES,
      passedModuleIds: new Set(['m-1905-1', 'm-1905-2']),
    });
    expect(onlyCert).toEqual({
      status: 'completed_course',
      requiredCount: 2,
      completedCount: 0,
      missingModuleCodes: ['2916/2', '2916/3'],
    });

    const oneDip = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'DHNT',
      rules: RULES,
      passedModuleIds: new Set(['m-1905-1', 'm-1905-2', 'm-2916-2']),
    });
    expect(oneDip).toEqual({
      status: 'completed_course',
      requiredCount: 2,
      completedCount: 1,
      missingModuleCodes: ['2916/3'],
    });

    const bothDip = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'DHNT',
      rules: RULES,
      passedModuleIds: new Set(['m-2916-2', 'm-2916-3']),
    });
    expect(bothDip.status).toBe('due_for_graduation');
  });

  it('keeps programmes with no KNEC rules as completed_course', () => {
    const result = evaluateGraduationEligibility({
      lifecycleStatus: 'completed',
      programmeCode: 'CCA',
      rules: RULES,
      passedModuleIds: new Set(),
    });
    expect(result).toEqual({
      status: 'completed_course',
      requiredCount: 0,
      completedCount: 0,
      missingModuleCodes: [],
    });
  });
});
