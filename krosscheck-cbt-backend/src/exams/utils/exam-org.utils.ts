// src/common/utils/org.utils.ts
export function toOptionalOrgId(orgId: string | null | undefined): string | undefined {
  return orgId === null ? undefined : orgId;
}