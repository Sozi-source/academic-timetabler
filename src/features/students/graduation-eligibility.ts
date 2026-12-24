export interface KnecModuleRuleRef {
  programmeCode: string;
  moduleId: string;
  moduleCode: string;
  requirementRole: string;
}

export type GraduationEligibilityStatus = 'due_for_graduation' | 'completed_course';

export interface GraduationEligibilityResult {
  status: GraduationEligibilityStatus | null;
  requiredCount: number;
  completedCount: number;
  missingModuleCodes: string[];
}

/**
 * Evaluates whether a student who has completed their course is due for graduation.
 * Both conditions must hold:
 * 1. `lifecycleStatus === 'completed'`
 * 2. Every `core` or `transition_core` KNEC module configured in
 *    `knec_programme_module_rules` for the student's programme is `completed` or `exempt`.
 *
 * - Cert (CHN/CND): 1905/1, 1905/2
 * - Diploma (DHN/DND): 2916/1, 2916/2, 2916/3
 * - Transition Diploma (DHNT/DNDT): 2916/2, 2916/3
 */
export function evaluateGraduationEligibility(params: {
  lifecycleStatus: string | null | undefined;
  programmeCode: string | null | undefined;
  rules: KnecModuleRuleRef[];
  passedModuleIds: ReadonlySet<string>;
}): GraduationEligibilityResult {
  if (params.lifecycleStatus !== 'completed') {
    return {
      status: null,
      requiredCount: 0,
      completedCount: 0,
      missingModuleCodes: [],
    };
  }

  const progCode = (params.programmeCode ?? '').trim().toUpperCase();
  const required = params.rules
    .filter(
      (r) =>
        r.programmeCode.trim().toUpperCase() === progCode &&
        (r.requirementRole === 'core' || r.requirementRole === 'transition_core'),
    )
    .sort((a, b) => a.moduleCode.localeCompare(b.moduleCode));

  if (required.length === 0) {
    return {
      status: 'completed_course',
      requiredCount: 0,
      completedCount: 0,
      missingModuleCodes: [],
    };
  }

  const missingModuleCodes: string[] = [];
  let completedCount = 0;

  for (const rule of required) {
    if (params.passedModuleIds.has(rule.moduleId)) {
      completedCount += 1;
    } else {
      missingModuleCodes.push(rule.moduleCode);
    }
  }

  return {
    status: missingModuleCodes.length === 0 ? 'due_for_graduation' : 'completed_course',
    requiredCount: required.length,
    completedCount,
    missingModuleCodes,
  };
}
