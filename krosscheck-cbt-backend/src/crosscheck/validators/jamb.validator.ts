// validators/jamb.validator.ts
export function validateJambSubjects(
  userSubjects: any[],
  required: any[],
  reasons: string[],
): boolean {
  if (userSubjects.length !== 4) {
    reasons.push('JAMB must have exactly 4 subjects');
    return false;
  }

  const subjectIds = userSubjects.map((s) => s.subjectId);

  for (const req of required.filter((r) => r.isCompulsory)) {
    if (!subjectIds.includes(req.subjectId)) {
      reasons.push('Missing compulsory JAMB subject');
      return false;
    }
  }

  return true;
}
