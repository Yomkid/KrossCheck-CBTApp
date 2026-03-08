// lib/services/dashboard.service.ts
// ─────────────────────────────────────────────────────────────────────────────
// Single source of truth for all dashboard data.
//
// ARCHITECTURE
//   wallet + metrics + sectors  → /auth/me cache (zero extra API calls)
//   results + notifications + activity → parallel safe-wrapped calls
//
// RENDERING DECISIONS — NO hardcoded role names, NO hardcoded permission names
//   'totalUsers' in metrics  → backend decided this user sees admin metrics
//   wallet present           → show wallet card
//   org present              → show org name in banner
//   memberships present      → show role badge (display only)
//   everything else          → always show
//
// The backend already did access control. The frontend just renders what arrived.
// ─────────────────────────────────────────────────────────────────────────────

import { resultsService } from './results.service';
import { notificationsService, Notification } from './notifications';
import { activitiesService } from './activities.service';

// ─── Identity ─────────────────────────────────────────────────────────────────
// Minimal — only for display. Never used for access-control decisions.

export interface ResolvedIdentity {
  /** Display name of the user's role in the active org. Show in badge. Never gate widgets on this. */
  activeRoleName: string | undefined;
  /** True when the active org is a system org. Used for banner colour only. */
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
 * Metrics shape as returned by /auth/me.
 * Backend sends EITHER:
 *   System Administrator → { totalUsers, totalOrgs, totalExams, totalSubscriptions }
 *   Everyone else        → { totalExams, passedExams }
 *
 * We forward whatever arrived. MetricsPanel checks 'totalUsers' in metrics to
 * decide which layout to render. No role name detection required.
 */
export interface DashboardMetrics {
  // admin shape
  totalUsers?:         number;
  totalOrgs?:          number;
  totalSubscriptions?: number;
  // shared / user shape
  totalExams?:         number;
  passedExams?:        number;
  // allow future backend additions
  [key: string]: number | undefined;
}

export interface DashboardSector {
  id:   string;
  name: string;
  type: string;
}

export interface DashboardRecentResult {
  id:          string;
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
  // ── from /auth/me cache (zero extra cost) ─────────────────────────────────
  wallet:   DashboardWallet | null;
  metrics:  DashboardMetrics;
  sectors:  DashboardSector[];
  identity: ResolvedIdentity;

  // ── from extra API calls ───────────────────────────────────────────────────
  recentResults:  DashboardRecentResult[];
  notifications:  DashboardNotification[];
  recentActivity: DashboardActivity[];

  /** Per-section error strings — non-null means that section failed to load */
  errors: Partial<Record<
    'recentResults' | 'notifications' | 'recentActivity',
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

// ─── Service ──────────────────────────────────────────────────────────────────

export const dashboardService = {
  /**
   * Derive minimal identity from memberships.
   *
   * activeRoleName  → for display only (badge in banner)
   * isSystemOrg     → for banner colour only
   *
   * Both are purely cosmetic. No widget is gated on them.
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
   * rawWallet / rawMetrics / rawSectors come from the /auth/me response
   * already cached by AuthContext — no extra network calls.
   *
   * results / notifications / activity are fetched in parallel.
   * Each is individually wrapped so one failure never breaks the page.
   */
  async load(params: {
    userId:     string;
    orgId:      string | null;
    rawWallet:  any;
    rawMetrics: any;
    rawSectors: any[];
    identity:   ResolvedIdentity;
  }): Promise<DashboardPayload> {
    const { userId, orgId, rawWallet, rawMetrics, rawSectors, identity } = params;
    const errors: DashboardPayload['errors'] = {};

    const [resultsRaw, notificationsRaw, activityRaw] = await Promise.all([
      safe(
        resultsService.getMyRecentResults(5),
        'recentResults',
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

    const recentResults: DashboardRecentResult[] = (resultsRaw ?? []).map(
      (r: any) => ({
        id:          r.id,
        examTitle:   r.examTitle,
        score:       r.score,
        percentage:  r.percentage,
        passed:      r.passed,
        completedAt: r.completedAt,
      })
    );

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
      wallet:   parseWallet(rawWallet),
      metrics:  (rawMetrics ?? {}) as DashboardMetrics,
      sectors:  (rawSectors ?? []).map((s: any) => ({
        id:   s.id,
        name: s.name,
        type: s.type ?? 'GENERAL',
      })),
      identity,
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