import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from '@jest/globals';
import { ManagementService } from './management.service';

describe('ManagementService', () => {
  const service = new ManagementService();

  const tenant = {
    id: 'tenant-1',
    name: 'Test Organization',
    slug: 'test-org',
    isSystem: false,
  };

  const makeRequest = (
    organization = tenant,
    rolePermissions: Array<{
      permission: { name: string; orgId: string | null };
    }> = [],
  ) => {
    const role = {
      id: 'role-1',
      name: 'Member',
      rolePermissions,
    };

    return {
      activeOrg: organization,
      activeRole: role,
      membership: { role, roleId: role.id },
    };
  };

  it('rejects requests without an active organization context', () => {
    expect(() => service.getContext({})).toThrow(ForbiddenException);
  });

  it('grants only the tenant sections allowed by assigned permissions', () => {
    const result = service.getContext(
      makeRequest(tenant, [
        {
          permission: {
            name: 'MEMBER_MANAGE',
            orgId: tenant.id,
          },
        },
      ]),
    );

    expect(result.scope).toBe('organization');
    expect(result.access.canAccessManagement).toBe(true);
    expect(result.access.isSystemAdmin).toBe(false);
    expect(result.access.sections.users).toBe(true);
    expect(result.access.sections.organizationSettings).toBe(false);
    expect(result.access.sections.organizations).toBe(false);
    expect(result.access.sections.crosscheck).toBe(false);
  });

  it('rejects users without relevant management permissions', () => {
    expect(() =>
      service.getContext(makeRequest()),
    ).toThrow(ForbiddenException);
  });

  it('ignores permissions belonging to another organization', () => {
    expect(() =>
      service.getContext(
        makeRequest(tenant, [
          {
            permission: {
              name: 'MEMBER_MANAGE',
              orgId: 'another-organization',
            },
          },
        ]),
      ),
    ).toThrow(ForbiddenException);
  });

  it('grants all management sections to a System Platform admin', () => {
    const systemOrganization = {
      id: 'system-org',
      name: 'System Platform',
      slug: 'system',
      isSystem: true,
    };

    const result = service.getContext(
      makeRequest(systemOrganization, [
        {
          permission: {
            name: 'SYSTEM_ADMIN',
            orgId: null,
          },
        },
      ]),
    );

    expect(result.scope).toBe('platform');
    expect(result.access.isSystemAdmin).toBe(true);
    expect(result.access.canAccessManagement).toBe(true);
    expect(Object.values(result.access.sections).every(Boolean)).toBe(true);
  });
});
