// lib/services/dashboard.service.ts

import { resultsService, UserResultsSummary } from './results.service';
import { notificationsService, Notification } from './notifications';
import { activitiesService } from './activities.service';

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
  id:       string;
  name:     string;
  type:     string;
  imageUrl: string | null;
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
  wallet:          DashboardWallet | null;
  sectors:         DashboardSector[];
  identity:        ResolvedIdentity;
  adminMetrics:    AdminMetrics    | null;
  personalMetrics: PersonalMetrics | null;
  recentResults:   DashboardRecentResult[];
  notifications:   DashboardNotification[];
  recentActivity:  DashboardActivity[];
  errors: Partial<Record<
    'recentResults' | 'personalMetrics' | 'notifications' | 'recentActivity',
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
 * Resolve the image URL for a sector.
 *
 * The backend can return the image in several shapes depending on whether
 * the route includes the Upload relation or flattens it:
 *
 *   Shape A — Prisma include:  s.image = { url: '/uploads/file.png' }
 *   Shape B — pre-flattened:   s.imageUrl = 'https://cdn.example.com/file.png'
 *   Shape C — relative path:   s.imageUrl = 'uploads/file.png'
 *
 * We log what we receive so you can see exactly what's arriving.
 */
function resolveSectorImage(raw: any): string | null {
  // Grab whichever field the backend populated
  const candidate: string | undefined =
    raw.imageUrl          ||   // pre-flattened string field
    raw.image?.url        ||   // nested Upload object
    undefined;

  if (process.env.NODE_ENV !== 'production') {
    // 🔍 Remove this log once images are confirmed working
    console.log('[sector image debug]', {
      id:        raw.id,
      name:      raw.name,
      imageId:   raw.imageId,
      imageUrl:  raw.imageUrl,
      imageObj:  raw.image,
      resolved:  candidate ?? null,
    });
  }

  if (!candidate) return null;

  // Already absolute — use as-is
  if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
    return candidate;
  }

  // Relative path — prepend API base URL
  const base = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
  const path = candidate.replace(/^\/+/, '');
  const resolved = `${base}/${path}`;

  if (process.env.NODE_ENV !== 'production') {
    console.log('[sector image resolved]', resolved);
  }

  return resolved;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const dashboardService = {
  resolveIdentity(memberships: any[], activeOrgId: string | null | undefined): ResolvedIdentity {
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
    rawSectors: any[];
    identity:   ResolvedIdentity;
  }): Promise<DashboardPayload> {
    const { userId, orgId, rawWallet, rawMetrics, rawSectors, identity } = params;
    const errors: DashboardPayload['errors'] = {};

    if (process.env.NODE_ENV !== 'production') {
      console.log('[dashboard] rawSectors sample:', rawSectors?.slice(0, 2));
    }

    const [resultsRaw, summaryRaw, notificationsRaw, activityRaw] = await Promise.all([
      safe(resultsService.getMyRecentResults(5),                                  'recentResults',   errors),
      safe(resultsService.getMyResultsSummary(),                                  'personalMetrics', errors),
      safe(notificationsService.getUserNotifications(userId, orgId ?? undefined), 'notifications',   errors),
      safe(activitiesService.getUserActivities(userId, { limit: 8 }),             'recentActivity',  errors),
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
      wallet:   parseWallet(rawWallet),
      sectors:  (rawSectors ?? []).map((s: any) => ({
        id:       s.id,
        name:     s.name,
        type:     s.type ?? 'GENERAL',
        imageUrl: resolveSectorImage(s),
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
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount);
  },

  getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  },
};