// /src/crosscheck/types/eligibility.types.ts

export type EligibilityStatus = 'eligible' | 'partial' | 'not_eligible';

export interface OlevelCheckResult {
  passed: boolean;
  message: string;
  details: {
    fails: string[];
    warnings: string[];
    totalRequirements: number;
    metRequirements: number;
  };
}

export interface JambCheckResult {
  passed: boolean;
  message: string;
  details: {
    fails: string[];
    totalRequired: number;
    metCount: number;
    optionalMatches?: string[];
  };
}

export interface CutoffCheckResult {
  passed: boolean;
  cutoff: number | null;
  message: string;
  details: {
    jambScore: number;
    requiredCutoff: number | null;
    difference: number | null;
  };
}

export interface FailReason {
  type: string;
  message: string;
  details: any;
}

export interface EligibilityResult {
  status: EligibilityStatus;
  finalCutoff: number | null;
  reasons: string[];
}

export interface EligibilityResults {
  isEligible: boolean;
  finalCutoff: number | null;
  failReasons: FailReason[];
  olevel: OlevelCheckResult;
  jamb: JambCheckResult;
  cutoff: CutoffCheckResult;
}

// /src/crosscheck/types/eligibility.types.ts

export interface EligibilityResponse {
  id: string;
  userId: string;
  profileId: string;
  courseId: string;
  schoolId: string | null;
  admissionYearId: string;
  finalCutoff: number | null;
  eligibilityStatus: EligibilityStatus;
  createdAt: Date;
  failReasons: {
    id: string;
    createdAt: Date;
    reasonType: string;
    message: string;
    details: any;
    crosscheckId: string;
  }[];
  checks: EligibilityResults;
  // ✅ ADD THESE OPTIONAL FIELDS for frontend display
  courseRequirements?: {
    olevel: {
      subjectId: string;
      subjectName: string;
      isCompulsory: boolean;
      minGrade: number;
    }[];
    jamb: {
      subjectId: string;
      subjectName: string;
      isCompulsory: boolean;
    }[];
  };
  studentData?: {
    olevel: {
      subjectId: string;
      subjectName: string;
      grade: number;
    }[];
    jamb: {
      subjectId: string;
      subjectName: string;
      score: number | null;
    }[];
  };
}