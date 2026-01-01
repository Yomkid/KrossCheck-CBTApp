// validators/olevel.validator.ts
export function validateOlevel(
  userResults: any[],
  requirements: any[],
  reasons: string[],
): boolean {
  const grouped = {};

  for (const req of requirements) {
    grouped[req.groupKey] ||= [];
    grouped[req.groupKey].push(req);
  }

  for (const group of Object.values(grouped) as any[][]) {
    const compulsory = (group as any[]).filter((r) => r.isCompulsory);
    for (const req of compulsory) {
      const found = userResults.find(
        (u) => u.subjectId === req.subjectId && u.grade <= req.minGrade,
      );
      if (!found) {
        reasons.push('Missing or insufficient O’Level subject');
        return false;
      }
    }
  }

  return true;
}
