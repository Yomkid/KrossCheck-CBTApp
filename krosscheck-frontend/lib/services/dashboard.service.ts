// lib/services/dashboard.service.ts
// ─────────────────────────────────────────────────────────────────────────────
// SECTOR SOURCE:  GET /sectors
//
// The existing SectorsService.findAll() already:
//   • Returns all active sectors (orgId null = public, orgId set = org-owned)
//   • Includes image relation and resolves imageUrl via resolveFileUrl()
//   • Returns examCount and subscriberCount
//
// We call it directly. No backend changes required.
// ─────────────────────────────────────────────────────────────────────────────

import apiClient from '@/lib/api/client';
import { resultsService, UserResultsSummary } from './results.service';
import { notificationsService, Notification }  from './notifications';
import { activitiesService }                    from './activities.service';

// ─── Identity ─────────────────────────────────────────────────────────────────

export interface ResolvedIdentity {
  activeRoleName: string | undefined;
  isSystemOrg:    boolean;
}

// ─── Data shapes ──────────────────────────────────────────────────────────────

export interface DashboardWallet {
  balance:    number;
  currency:   string;
  status:     'ACTIVE' | 'SUSPENDED';
  dailyLimit: number;
  maxBalance: number;
}

export interface AdminMetrics {
  totalUsers:         number;
  totalOrgs:          number;
  totalExams:         number;
  totalSubscriptions: number;
}

export interface PersonalMetrics {
  totalExams:   number;
  passedExams:  number;
  failedExams:  number;
  averageScore: number;
  passRate:     number;
}

export interface DashboardSector {
  id:           string;
  name:         string;
  type:         string;        // GENERAL | ORGANIZATION | PREMIUM
  imageUrl:     string | null; // already resolved by backend resolveFileUrl()
  isPremium:    boolean;
  isRestricted: boolean;
  examCount:    number;
  orgId:        string | null;
}

export interface DashboardRecentResult {
  id:          string;
  examId:      string;
  examTitle:   string;
  score:       number;
  percentage:  number;
  passed:      boolean;
  completedAt: string;
}

export interface DashboardNotification {
  id:        string;
  title:     string;
  message:   string;
  status:    'UNREAD' | 'READ' | 'ARCHIVED';
  type:      string;
  createdAt: string;
}

export interface DashboardActivity {
  id:          string;
  type:        string;
  examTitle?:  string;
  score?:      number | null;
  percentage?: number | null;
  passed?:     boolean | null;
  timestamp:   Date | string;
}

export interface DashboardPayload {
  wallet:          DashboardWallet  | null;
  sectors:         DashboardSector[];
  identity:        ResolvedIdentity;
  adminMetrics:    AdminMetrics     | null;
  personalMetrics: PersonalMetrics  | null;
  recentResults:   DashboardRecentResult[];
  notifications:   DashboardNotification[];
  recentActivity:  DashboardActivity[];
  errors: Partial<Record<
    'recentResults' | 'personalMetrics' | 'notifications' | 'recentActivity' | 'sectors',
    string
  >>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function safe<T>(
  promise: Promise<T>,
  key: keyof DashboardPayload['errors'],
  errors: DashboardPayload['errors']
): Promise<T | null> {
  return promise.catch((err) => {
    errors[key] = err?.response?.data?.message ?? err?.message ?? 'Failed to load';
    return null;
  });
}

function parseWallet(raw: any): DashboardWallet | null {
  if (!raw) return null;
  return {
    balance:    parseFloat(raw.balance    ?? '0'),
    currency:   raw.currency  ?? 'NGN',
    status:     raw.status    ?? 'ACTIVE',
    dailyLimit: parseFloat(raw.dailyLimit ?? '0'),
    maxBalance: parseFloat(raw.maxBalance ?? '0'),
  };
}

function parseAdminMetrics(raw: any): AdminMetrics | null {
  if (!raw || !('totalUsers' in raw)) return null;
  return {
    totalUsers:         raw.totalUsers         ?? 0,
    totalOrgs:          raw.totalOrgs          ?? 0,
    totalExams:         raw.totalExams         ?? 0,
    totalSubscriptions: raw.totalSubscriptions ?? 0,
  };
}

/**
 * Fetch all sectors.
 *
 * Uses the existing GET /sectors endpoint which already:
 *   - Returns only isActive: true sectors
 *   - Resolves imageUrl via resolveFileUrl() on the backend
 *   - Includes examCount and subscriberCount
 *   - Returns both public (orgId: null) and org-owned (orgId: set) sectors
 *
 * The SectorsGrid component can then filter/group by type if needed.
 */
async function fetchSectors(): Promise<DashboardSector[]> {
  const { data } = await apiClient.get('/sectors');
  return (data ?? []).map((s: any) => ({
    id:           s.id,
    name:         s.name,
    type:         s.type         ?? 'GENERAL',
    // imageUrl comes pre-resolved from backend — use as-is
    imageUrl:     s.imageUrl     || null,
    isPremium:    s.isPremium    ?? false,
    isRestricted: s.isRestricted ?? false,
    examCount:    s.examCount    ?? 0,
    orgId:        s.orgId        ?? null,
  }));
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const dashboardService = {
  resolveIdentity(
    memberships: any[],
    activeOrgId: string | null | undefined
  ): ResolvedIdentity {
    if (!memberships || memberships.length === 0) {
      return { activeRoleName: undefined, isSystemOrg: false };
    }
    const m = activeOrgId
      ? (memberships.find((m) => m.orgId === activeOrgId || m.org?.id === activeOrgId) ?? memberships[0])
      : memberships[0];
    return {
      activeRoleName: m?.role?.name,
      isSystemOrg:    m?.org?.isSystem === true,
    };
  },

  async load(params: {
    userId:     string;
    orgId:      string | null;
    rawWallet:  any;
    rawMetrics: any;
    identity:   ResolvedIdentity;
  }): Promise<DashboardPayload> {
    const { userId, orgId, rawWallet, rawMetrics, identity } = params;
    const errors: DashboardPayload['errors'] = {};

    // All calls run in parallel — one failure never blocks the others
    const [
      resultsRaw,
      summaryRaw,
      notificationsRaw,
      activityRaw,
      sectorsRaw,
    ] = await Promise.all([
      safe(resultsService.getMyRecentResults(5),                                  'recentResults',   errors),
      safe(resultsService.getMyResultsSummary(),                                  'personalMetrics', errors),
      safe(notificationsService.getUserNotifications(userId, orgId ?? undefined), 'notifications',   errors),
      safe(activitiesService.getUserActivities(userId, { limit: 8 }),             'recentActivity',  errors),
      safe(fetchSectors(),                                                         'sectors',         errors),
    ]);

    const recentResults: DashboardRecentResult[] = (resultsRaw ?? []).map((r: any) => ({
      id: r.id, examId: r.examId, examTitle: r.examTitle,
      score: r.score, percentage: r.percentage, passed: r.passed, completedAt: r.completedAt,
    }));

    const personalMetrics: PersonalMetrics | null = summaryRaw ? {
      totalExams:   (summaryRaw as UserResultsSummary).totalExams   ?? 0,
      passedExams:  (summaryRaw as UserResultsSummary).passedExams  ?? 0,
      failedExams:  (summaryRaw as UserResultsSummary).failedExams  ?? 0,
      averageScore: (summaryRaw as UserResultsSummary).averageScore ?? 0,
      passRate:     (summaryRaw as UserResultsSummary).passRate     ?? 0,
    } : null;

    const notifications: DashboardNotification[] = ((notificationsRaw ?? []) as Notification[])
      .slice(0, 6)
      .map((n) => ({ id: n.id, title: n.title, message: n.message, status: n.status, type: n.type, createdAt: n.createdAt }));

    const recentActivity: DashboardActivity[] = ((activityRaw as any)?.data ?? activityRaw ?? []).map((a: any) => ({
      id: a.id, type: a.type,
      examTitle:  a.exam?.title          ?? undefined,
      score:      a.metadata?.score      ?? null,
      percentage: a.metadata?.percentage ?? null,
      passed:     a.metadata?.passed     ?? null,
      timestamp:  a.timestamp,
    }));

    return {
      wallet:          parseWallet(rawWallet),
      sectors:         sectorsRaw ?? [],
      identity,
      adminMetrics:    parseAdminMetrics(rawMetrics),
      personalMetrics,
      recentResults,
      notifications,
      recentActivity,
      errors,
    };
  },

  markNotificationRead(id: string) {
    return notificationsService.markAsRead(id);
  },

  formatBalance(amount: number, currency = 'NGN'): string {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency', currency, minimumFractionDigits: 2,
    }).format(amount);
  },

  getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  },
};