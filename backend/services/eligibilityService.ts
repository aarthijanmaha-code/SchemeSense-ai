export interface RuleCheckItem {
  criterion: string;
  result: 'passed' | 'warning' | 'failed';
  detail: string;
}

export interface DeterministicAssessment {
  status: 'Eligible' | 'Needs Verification' | 'Not Eligible';
  checks: RuleCheckItem[];
}

const QUALIFICATION_RANK: Record<string, number> = {
  '10th': 1,
  '12th': 2,
  Diploma: 3,
  Undergraduate: 4,
  Graduate: 5,
  Postgraduate: 6,
  Doctorate: 7,
};

function calculateAgeAtDate(dobStr: string, cutoffStr: string): number | null {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  const cutoff = cutoffStr ? new Date(cutoffStr) : new Date();
  if (Number.isNaN(dob.getTime()) || Number.isNaN(cutoff.getTime())) return null;

  let age = cutoff.getFullYear() - dob.getFullYear();
  const monthDiff = cutoff.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && cutoff.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export function evaluateExamEligibility(profile: any, exam: any, rule: any): DeterministicAssessment {
  const checks: RuleCheckItem[] = [];

  if (!profile) {
    return {
      status: 'Needs Verification',
      checks: [
        {
          criterion: 'Student Profile',
          result: 'warning',
          detail: 'Complete your student profile (DOB, qualification, category, state) for exact rule matching.',
        },
      ],
    };
  }

  if (!rule) {
    return {
      status: 'Needs Verification',
      checks: [
        {
          criterion: 'Official Notification Rules',
          result: 'warning',
          detail: 'Detailed structured rules pending verification; review the official notification PDF.',
        },
      ],
    };
  }

  // 1. Qualification Check
  const userRank = QUALIFICATION_RANK[profile.qualification] ?? 0;
  const reqRank = QUALIFICATION_RANK[rule.minQualification] ?? 1;
  if (userRank >= reqRank) {
    checks.push({
      criterion: 'Educational Qualification',
      result: 'passed',
      detail: `Your qualification (${profile.qualification}) meets the minimum requirement (${rule.minQualification}).`,
    });
  } else if (userRank === reqRank - 1 && profile.qualification === 'Undergraduate' && rule.minQualification === 'Graduate') {
    checks.push({
      criterion: 'Educational Qualification',
      result: 'warning',
      detail: `Final-year Undergraduate students may apply provisionally if degree completes before document verification (${rule.minQualification} required).`,
    });
  } else {
    checks.push({
      criterion: 'Educational Qualification',
      result: 'failed',
      detail: `Requires at least ${rule.minQualification}; your profile lists ${profile.qualification}.`,
    });
  }

  // 2. Academic Percentage Check — ONLY if officially specified in rule
  if (rule.minPercentageRequired !== null && rule.minPercentageRequired !== undefined) {
    if (profile.academicPercentage === undefined || profile.academicPercentage === null || profile.academicPercentage === '') {
      checks.push({
        criterion: 'Minimum Marks',
        result: 'warning',
        detail: `Official notification specifies ${rule.minPercentageRequired}% marks; update your academic percentage in profile.`,
      });
    } else if (Number(profile.academicPercentage) >= Number(rule.minPercentageRequired)) {
      checks.push({
        criterion: 'Minimum Marks',
        result: 'passed',
        detail: `Your ${profile.academicPercentage}% meets the ${rule.minPercentageRequired}% requirement.`,
      });
    } else {
      checks.push({
        criterion: 'Minimum Marks',
        result: 'failed',
        detail: `Requires minimum ${rule.minPercentageRequired}% marks (profile has ${profile.academicPercentage}%).`,
      });
    }
  } else {
    checks.push({
      criterion: 'Minimum Marks',
      result: 'passed',
      detail: 'Official notification does not require a minimum percentage cutoff.',
    });
  }

  // 3. Age & Official Category Age Relaxation Check
  const age = calculateAgeAtDate(profile.dob, rule.ageCutoffDate);
  const categoryKey = profile.category || 'General';
  const categoryRelaxation = Number(rule.ageRelaxations?.[categoryKey] ?? 0);
  const pwbdRelaxation = profile.isPwBD ? Number(rule.ageRelaxations?.PwBD ?? 0) : 0;
  const totalRelaxation = Math.max(categoryRelaxation, pwbdRelaxation);
  const effectiveMaxAge = Number(rule.maxAgeGeneral) + totalRelaxation;

  if (age === null) {
    checks.push({
      criterion: 'Age Limit',
      result: 'warning',
      detail: 'Date of birth is missing; unable to compute exact age as of cut-off date.',
    });
  } else if (age < Number(rule.minAge)) {
    checks.push({
      criterion: 'Age Limit',
      result: 'failed',
      detail: `Age as of ${rule.ageCutoffDate} is ${age} years; minimum required age is ${rule.minAge} years.`,
    });
  } else if (age > effectiveMaxAge) {
    checks.push({
      criterion: 'Age Limit',
      result: 'failed',
      detail: `Age as of ${rule.ageCutoffDate} is ${age} years; exceeds upper limit of ${effectiveMaxAge} years (${rule.maxAgeGeneral} + ${totalRelaxation} yrs relaxation for ${profile.isPwBD ? 'PwBD/' : ''}${categoryKey}).`,
    });
  } else {
    checks.push({
      criterion: 'Age Limit',
      result: 'passed',
      detail: `Age ${age} years (as of ${rule.ageCutoffDate}) is within ${rule.minAge}–${effectiveMaxAge} years (${totalRelaxation > 0 ? `includes +${totalRelaxation} yrs official relaxation` : 'standard limit'}).`,
    });
  }

  // 4. Domicile / State Rule Check
  if (rule.domicileRequired) {
    const matchesDomicile =
      String(profile.domicile || '').toLowerCase() === String(rule.domicileRequired).toLowerCase() ||
      String(profile.state || '').toLowerCase() === String(rule.domicileRequired).toLowerCase();
    if (matchesDomicile) {
      checks.push({
        criterion: 'State / Domicile Rule',
        result: 'passed',
        detail: `Domicile/State (${profile.domicile || profile.state}) matches ${rule.domicileRequired} state rules.`,
      });
    } else {
      checks.push({
        criterion: 'State / Domicile Rule',
        result: 'warning',
        detail: `${exam.name} is a ${rule.domicileRequired} state exam; verify domicile, language proficiency, and open-category eligibility in official notification.`,
      });
    }
  }

  // 5. Course Requirement (only if specified)
  if (Array.isArray(rule.allowedCourses) && rule.allowedCourses.length > 0) {
    const userCourse = String(profile.course || '').toLowerCase();
    const matched = rule.allowedCourses.some((c: string) => userCourse.includes(c.toLowerCase()));
    if (!userCourse) {
      checks.push({
        criterion: 'Course / Stream',
        result: 'warning',
        detail: `Requires specific course (${rule.allowedCourses.join(', ')}); verify your degree/diploma stream.`,
      });
    } else if (matched) {
      checks.push({
        criterion: 'Course / Stream',
        result: 'passed',
        detail: `Your course (${profile.course}) aligns with ${rule.allowedCourses.join(', ')}.`,
      });
    } else {
      checks.push({
        criterion: 'Course / Stream',
        result: 'warning',
        detail: `Notification lists ${rule.allowedCourses.join(', ')}; verify if ${profile.course} qualifies as equivalent.`,
      });
    }
  }

  const hasFailed = checks.some((c) => c.result === 'failed');
  const hasWarning = checks.some((c) => c.result === 'warning');

  return {
    status: hasFailed ? 'Not Eligible' : hasWarning ? 'Needs Verification' : 'Eligible',
    checks,
  };
}

export function evaluateScholarshipEligibility(profile: any, scholarship: any, rule: any): DeterministicAssessment {
  const checks: RuleCheckItem[] = [];

  if (!profile) {
    return {
      status: 'Needs Verification',
      checks: [
        {
          criterion: 'Student Profile',
          result: 'warning',
          detail: 'Complete your student profile (income, marks, domicile, category) to check scholarship eligibility.',
        },
      ],
    };
  }

  if (!rule) {
    return {
      status: 'Needs Verification',
      checks: [
        {
          criterion: 'Scheme Rules',
          result: 'warning',
          detail: 'Review official portal guidelines for this scheme.',
        },
      ],
    };
  }

  // 1. Qualification
  if (Array.isArray(rule.allowedQualifications) && rule.allowedQualifications.length > 0) {
    if (rule.allowedQualifications.includes(profile.qualification)) {
      checks.push({
        criterion: 'Education Level',
        result: 'passed',
        detail: `${profile.qualification} is covered under this scholarship scheme.`,
      });
    } else {
      checks.push({
        criterion: 'Education Level',
        result: 'failed',
        detail: `Applicable to ${rule.allowedQualifications.join(', ')}; your profile lists ${profile.qualification}.`,
      });
    }
  }

  // 2. Family Annual Income
  if (rule.maxAnnualIncome !== null && rule.maxAnnualIncome !== undefined) {
    const income = Number(profile.annualFamilyIncome ?? 0);
    if (income <= Number(rule.maxAnnualIncome)) {
      checks.push({
        criterion: 'Annual Family Income',
        result: 'passed',
        detail: `Declared family income (INR ${income.toLocaleString('en-IN')}) is within the ceiling of INR ${Number(rule.maxAnnualIncome).toLocaleString('en-IN')}.`,
      });
    } else {
      checks.push({
        criterion: 'Annual Family Income',
        result: 'failed',
        detail: `Family income INR ${income.toLocaleString('en-IN')} exceeds the official ceiling of INR ${Number(rule.maxAnnualIncome).toLocaleString('en-IN')}.`,
      });
    }
  }

  // 3. Minimum Percentage (only if specified)
  if (rule.minPercentage !== null && rule.minPercentage !== undefined) {
    if (profile.academicPercentage === undefined || profile.academicPercentage === null || profile.academicPercentage === '') {
      checks.push({
        criterion: 'Academic Marks',
        result: 'warning',
        detail: `Scheme requires at least ${rule.minPercentage}% marks; update your academic marks in profile.`,
      });
    } else if (Number(profile.academicPercentage) >= Number(rule.minPercentage)) {
      checks.push({
        criterion: 'Academic Marks',
        result: 'passed',
        detail: `Your ${profile.academicPercentage}% meets the ${rule.minPercentage}% merit cutoff.`,
      });
    } else {
      checks.push({
        criterion: 'Academic Marks',
        result: 'failed',
        detail: `Requires minimum ${rule.minPercentage}% marks (profile has ${profile.academicPercentage}%).`,
      });
    }
  }

  // 4. Category
  if (Array.isArray(rule.allowedCategories) && rule.allowedCategories.length > 0) {
    if (rule.allowedCategories.includes(profile.category)) {
      checks.push({
        criterion: 'Community / Category',
        result: 'passed',
        detail: `Category (${profile.category}) is eligible under ${scholarship.name}.`,
      });
    } else {
      checks.push({
        criterion: 'Community / Category',
        result: 'failed',
        detail: `Restricted to ${rule.allowedCategories.join(', ')} categories; profile lists ${profile.category}.`,
      });
    }
  }

  // 5. State / Domicile
  if (Array.isArray(rule.allowedStates) && rule.allowedStates.length > 0) {
    const userState = String(profile.domicile || profile.state || '').toLowerCase();
    const matched = rule.allowedStates.some((s: string) => s.toLowerCase() === userState);
    if (matched) {
      checks.push({
        criterion: 'State / Domicile',
        result: 'passed',
        detail: `Domicile (${profile.domicile || profile.state}) matches scheme state requirement.`,
      });
    } else {
      checks.push({
        criterion: 'State / Domicile',
        result: 'failed',
        detail: `Requires domicile in ${rule.allowedStates.join(', ')}; profile lists ${profile.domicile || profile.state}.`,
      });
    }
  }

  // 6. Course check
  if (Array.isArray(rule.allowedCourses) && rule.allowedCourses.length > 0) {
    const userCourse = String(profile.course || '').toLowerCase();
    const matched = rule.allowedCourses.some((c: string) => userCourse.includes(c.toLowerCase()));
    if (!userCourse) {
      checks.push({
        criterion: 'Course Eligibility',
        result: 'warning',
        detail: `Scheme covers ${rule.allowedCourses.join(', ')}; verify your enrolled course.`,
      });
    } else if (matched) {
      checks.push({
        criterion: 'Course Eligibility',
        result: 'passed',
        detail: `Your course (${profile.course}) matches covered streams.`,
      });
    } else {
      checks.push({
        criterion: 'Course Eligibility',
        result: 'failed',
        detail: `Applicable to ${rule.allowedCourses.join(', ')} courses (profile lists ${profile.course}).`,
      });
    }
  }

  const hasFailed = checks.some((c) => c.result === 'failed');
  const hasWarning = checks.some((c) => c.result === 'warning');

  return {
    status: hasFailed ? 'Not Eligible' : hasWarning ? 'Needs Verification' : 'Eligible',
    checks,
  };
}
