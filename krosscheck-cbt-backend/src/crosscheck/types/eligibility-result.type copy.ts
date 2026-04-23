// types/eligibility-result.type.ts
export type EligibilityStatus = 'eligible' | 'partial' | 'not_eligible';

export interface EligibilityResult {
  status: EligibilityStatus;
  finalCutoff: number | null;
  reasons: string[];
}
