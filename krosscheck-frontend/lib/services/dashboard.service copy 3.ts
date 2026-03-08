// lib/services/dashboard.service.ts
// ─────────────────────────────────────────────────────────────────────────────
// Single source of truth for all dashboard data.
//
// ARCHITECTURE
//   wallet + sectors     → /auth/me cache (zero extra API calls)
//   metrics (exam stats) → /me/results/summary  (always fresh, correct fields)
//   platform metrics     → /auth/me metrics cache (admin shape: totalUsers etc.)
//   results              → /me/results/recent
//   notifications        → /me/notifications (or /notifications)
//   activity             → /activities/:userId
//
// RENDERING — NO hardcoded role names, NO hardcoded permission names
//   'totalUsers' in rawMetrics  → admin metrics panel (backend decided)
//   summaryMetrics present      → personal exam stats panel
//   wallet present              → show wallet card
//   org present                 → show org name in banner
// ─────────────────────────────────────────────────────────────────────────────

import { resultsService, UserResultsSummary } from './results.service';
import { notificationsService, Notification } from './notifications';
import { activitiesService } from './activities.service';

// ─── Identity ─────────────────────────────────────────────────────────────────

export interface ResolvedIdentity {
  /** Display name of the role in the active org. For badge only — never gates widgets. */
  activeRoleName: string | undefined;
  /** True when active org is a system org. Used for banner colour only. */
  isSystemOrg: boolean;
}

// ─── Data shapes ──────────────────────────────────────────────────────────────

export interface DashboardWallet {
  balance:    number;
  currency:   string;
  status:     'ACTIVE' | 'SUSPENDED';
  dailyLimit: number;
  maxBalance: number;
}

/**
 * Platform-wide admin metrics — shape from /auth/me when user is System Administrator.
 * Backend sends this shape only when applicable.
 */
export interface AdminMetrics {
  totalUsers:          number;
  totalOrgs:           number;
  totalExams:          number;
  totalSubscriptions:  number;
}

/**
 * Personal exam metrics — always from /me/results/summary (live, fresh).
 */
export interface PersonalMetrics {
  totalExams:   number;
  passedExams:  number;
  failedExams:  number;
  averageScore: number;
  passRate:     number;
}

export interface DashboardSector {
  id:   string;
  name: string;
  type: string;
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
  // ── from /auth/me cache (zero cost) ────────────────────────────────────
  wallet:        DashboardWallet | null;
  sectors:       DashboardSector[];
  identity:      ResolvedIdentity;

  /**
   * Admin-shape metrics from /auth/me cache.
   * Non-null ONLY when backend returned admin metrics (totalUsers etc.).
   * MetricsPanel checks this first.
   */
  adminMetrics:    AdminMetrics | null;

  /**
   * Personal exam metrics from /me/results/summary.
   * Always present for regular users.
   */
  personalMetrics: PersonalMetrics | null;

  // ── from extra API calls ────────────────────────────────────────────────
  recentResults:  DashboardRecentResult[];
  notifications:  DashboardNotification[];
  recentActivity: DashboardActivity[];

  errors: Partial<Record<
    'recentResults' | 'personalMetrics' | 'notifications' | 'recentActivity',
    string
  >>;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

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

// ─── Service ──────────────────────────────────────────────────────────────────

export const dashboardService = {
  /**
   * Derive minimal identity from memberships.
   * activeRoleName / isSystemOrg are cosmetic only — never gate widgets on them.
   */
  resolveIdentity(
    memberships: any[],
    activeOrgId: string | null | undefined
  ): ResolvedIdentity {
    if (!memberships || memberships.length === 0) {
      return { activeRoleName: undefined, isSystemOrg: false };
    }

    const activeMembership = activeOrgId
      ? (memberships.find(
          (m) => m.orgId === activeOrgId || m.org?.id === activeOrgId
        ) ?? memberships[0])
      : memberships[0];

    return {
      activeRoleName: activeMembership?.role?.name,
      isSystemOrg:    activeMembership?.org?.isSystem === true,
    };
  },

  /**
   * Build the full dashboard payload.
   *
   * rawWallet and rawSectors come from the /auth/me cache.
   * rawMetrics is checked: if it has totalUsers, we treat it as admin metrics.
   * Personal metrics are always fetched fresh from /me/results/summary.
   */
  async load(params: {
    userId:     string;
    orgId:      string | null;
    rawWallet:  any;
    rawMetrics: any;       // from /auth/me cache — may be admin shape or user shape
    rawSectors: any[];
    identity:   ResolvedIdentity;
  }): Promise<DashboardPayload> {
    const { userId, orgId, rawWallet, rawMetrics, rawSectors, identity } = params;
    const errors: DashboardPayload['errors'] = {};

    // ── Parallel calls ────────────────────────────────────────────────────────
    const [resultsRaw, summaryRaw, notificationsRaw, activityRaw] = await Promise.all([
      safe(
        resultsService.getMyRecentResults(5),
        'recentResults',
        errors
      ),
      safe(
        resultsService.getMyResultsSummary(),
        'personalMetrics',
        errors
      ),
      safe(
        notificationsService.getUserNotifications(userId, orgId ?? undefined),
        'notifications',
        errors
      ),
      safe(
        activitiesService.getUserActivities(userId, { limit: 8 }),
        'recentActivity',
        errors
      ),
    ]);

    // ── Map results ───────────────────────────────────────────────────────────
    const recentResults: DashboardRecentResult[] = (resultsRaw ?? []).map((r: any) => ({
      id:          r.id,
      examId:      r.examId,
      examTitle:   r.examTitle,
      score:       r.score,
      percentage:  r.percentage,
      passed:      r.passed,
      completedAt: r.completedAt,
    }));

    // ── Map personal metrics ──────────────────────────────────────────────────
    const personalMetrics: PersonalMetrics | null = summaryRaw
      ? {
          totalExams:   (summaryRaw as UserResultsSummary).totalExams   ?? 0,
          passedExams:  (summaryRaw as UserResultsSummary).passedExams  ?? 0,
          failedExams:  (summaryRaw as UserResultsSummary).failedExams  ?? 0,
          averageScore: (summaryRaw as UserResultsSummary).averageScore ?? 0,
          passRate:     (summaryRaw as UserResultsSummary).passRate     ?? 0,
        }
      : null;

    // ── Map notifications ─────────────────────────────────────────────────────
    const notifications: DashboardNotification[] = (
      (notificationsRaw ?? []) as Notification[]
    )
      .slice(0, 6)
      .map((n) => ({
        id:        n.id,
        title:     n.title,
        message:   n.message,
        status:    n.status,
        type:      n.type,
        createdAt: n.createdAt,
      }));

    // ── Map activity ──────────────────────────────────────────────────────────
    const recentActivity: DashboardActivity[] = (
      (activityRaw as any)?.data ?? activityRaw ?? []
    ).map((a: any) => ({
      id:         a.id,
      type:       a.type,
      examTitle:  a.exam?.title ?? undefined,
      score:      a.metadata?.score      ?? null,
      percentage: a.metadata?.percentage ?? null,
      passed:     a.metadata?.passed     ?? null,
      timestamp:  a.timestamp,
    }));

    return {
      wallet:          parseWallet(rawWallet),
      sectors:         (rawSectors ?? []).map((s: any) => ({
        id:   s.id,
        name: s.name,
        type: s.type ?? 'GENERAL',
      })),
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
      style:                 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  },

  getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  },
};