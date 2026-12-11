import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  const userId = 'user-1';
  const orgId = 'org-1';
  let prisma: any;
  let service: DashboardService;

  beforeEach(() => {
    prisma = {
      membership: { findMany: jest.fn().mockResolvedValue([]) },
      examAttempt: { count: jest.fn().mockResolvedValue(0) },
      examResult: {
        aggregate: jest.fn().mockResolvedValue({ _count: { _all: 0 }, _avg: { percentage: null } }),
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      wallet: { findUnique: jest.fn().mockResolvedValue(null) },
      agentProfile: { findUnique: jest.fn().mockResolvedValue(null) },
      hubCreatorProfile: { findUnique: jest.fn().mockResolvedValue(null) },
      exam: { count: jest.fn().mockResolvedValue(0) },
      auditLog: { findMany: jest.fn().mockResolvedValue([]) },
    };
    service = new DashboardService(prisma);
  });

  it('returns only the personal dashboard when the user has no active organization', async () => {
    const result = await service.getOverview({ user: { id: userId } });

    expect(result.scope).toBe('PERSONAL');
    expect(result.visibleWidgets).toEqual([]);
    expect(result.widgets).toEqual({});
    expect(prisma.examAttempt.count).toHaveBeenCalledWith({ where: { userId } });
  });

  it('rejects a System Platform membership without the global SYSTEM_ADMIN permission', async () => {
    prisma.membership.findMany.mockResolvedValue([{
      userId,
      orgId,
      status: 'ACTIVE',
      org: { id: orgId, name: 'System Platform', slug: 'system', isSystem: true },
      role: {
        id: 'role-1',
        name: 'Member',
        orgId,
        rolePermissions: [{ permission: { name: 'SYSTEM_ADMIN', orgId } }],
      },
    }]);

    await expect(service.getOverview({ user: { id: userId, activeOrgId: orgId } }))
      .rejects.toThrow('System Administrator access required');
  });

  it('limits organization examination metrics to the active organization', async () => {
    prisma.membership.findMany.mockResolvedValue([{
      userId,
      orgId,
      status: 'ACTIVE',
      org: { id: orgId, name: 'Tenant', slug: 'tenant', isSystem: false },
      role: {
        id: 'role-1',
        name: 'Exam Manager',
        orgId,
        rolePermissions: [{ permission: { name: 'EXAM_READ', orgId } }],
      },
    }]);

    const result = await service.getOverview({ user: { id: userId, activeOrgId: orgId } });

    expect(result.scope).toBe('ORGANIZATION');
    expect(result.visibleWidgets).toContain('examinations');
    expect(prisma.exam.count).toHaveBeenCalledWith({ where: { orgId } });
    expect(prisma.examAttempt.count).toHaveBeenCalledWith({ where: { exam: { orgId } } });
  });
});
