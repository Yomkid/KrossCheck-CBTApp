'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Building2, ArrowLeft, Users, FileText, Calendar, BarChart3,
  Plus, Lock, CheckCircle2, CreditCard, Share2, Download,
  Flag, Clock, ChevronRight, Copy, Mail, Globe,
  X, MessageSquare, Send, ChevronDown, ExternalLink,
  Twitter, Linkedin, Check, MoreHorizontal
} from 'lucide-react';
import { Sector } from '@/types/sector';
import { SectorExam } from '@/types/sector-exam';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSectorById } from '@/lib/services/sectors';
import { sectorExamsService } from '@/lib/services/sector-exams.service';
import { activitiesService } from '@/lib/services/activities.service';
import { analyticsService } from '@/lib/services/analytics.service';
import { subscriptionService, type Plan, type AccessCheckResult } from '@/lib/services/subscriptions';
import { useAuth } from '@/contexts/AuthContext';
import { AddExamModal } from './components/add-exam-modal';
import { ExamsList } from './components/exam-list';
import { ActivitiesLog } from './components/activities-log';
import { AnalyticsDashboard } from './components/analytics-dashboard';
import { Activity, ActivitiesResponse } from '@/types/activity';
import { SectorAnalytics } from '@/types/analytics';

// ── Share Modal ──────────────────────────────────────────────────
function ShareModal({ isOpen, onClose, sector }: {
  isOpen: boolean; onClose: () => void; sector: Sector;
}) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const text = `Check out ${sector.name} on KrossCheck CBT`;

  const copyLink = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shares = [
    {
      label: 'WhatsApp', color: 'bg-[#25D366] hover:bg-[#1ebe57]', icon: (
        <svg className="h-5 w-5 fill-white" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      ),
      href: `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`,
    },
    {
      label: 'Twitter / X', color: 'bg-slate-900 hover:bg-slate-800', icon: (
        <svg className="h-4 w-4 fill-white" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.259 5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      ),
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
    {
      label: 'LinkedIn', color: 'bg-[#0A66C2] hover:bg-[#0958a8]', icon: (
        <Linkedin className="h-4.5 w-4.5 fill-white text-white" />
      ),
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      label: 'Email', color: 'bg-slate-500 hover:bg-slate-600', icon: (
        <Mail className="h-4.5 w-4.5 text-white" />
      ),
      href: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url)}`,
    },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Share sector</h3>
            <p className="text-xs text-slate-400 truncate max-w-[220px]">{sector.name}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
            <X className="h-4 w-4 text-slate-600" />
          </button>
        </div>

        {/* Social icons */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {shares.map(({ label, color, icon, href }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer"
              className="flex flex-col items-center gap-1.5 group">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 ${color}`}>
                {icon}
              </div>
              <span className="text-xs text-slate-500 font-medium">{label.split(' ')[0]}</span>
            </a>
          ))}
        </div>

        {/* Copy link */}
        <div className="flex items-center gap-2 bg-slate-50 rounded-xl border border-slate-200 p-3">
          <Globe className="h-4 w-4 text-slate-400 flex-shrink-0" />
          <span className="text-sm text-slate-600 flex-1 truncate mono">{url}</span>
          <button
            onClick={copyLink}
            className={`flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all
              ${copied ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
          >
            {copied ? <><Check className="h-3 w-3" />Copied</> : <><Copy className="h-3 w-3" />Copy</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Feedback Modal (wraps your existing component or shows a built-in form) ──
function FeedbackModal({ isOpen, onClose, sectorName }: {
  isOpen: boolean; onClose: () => void; sectorName: string;
}) {
  const [type, setType] = useState<'bug' | 'suggestion' | 'other'>('bug');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    if (!message.trim()) return;
    setSubmitting(true);
    // TODO: wire to your feedback service
    await new Promise(r => setTimeout(r, 800));
    setDone(true);
    setSubmitting(false);
    setTimeout(() => { setDone(false); setMessage(''); onClose(); }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Report an issue</h3>
            <p className="text-xs text-slate-400">About: {sectorName}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
            <X className="h-4 w-4 text-slate-600" />
          </button>
        </div>

        {done ? (
          <div className="text-center py-6">
            <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            </div>
            <p className="font-semibold text-slate-900">Report submitted</p>
            <p className="text-sm text-slate-400 mt-1">Thank you for your feedback!</p>
          </div>
        ) : (
          <>
            <div className="flex gap-2 mb-4">
              {(['bug', 'suggestion', 'other'] as const).map(t => (
                <button key={t} onClick={() => setType(t)}
                  className={`flex-1 text-xs font-semibold py-2 rounded-lg border transition-all capitalize
                    ${type === t ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                  {t}
                </button>
              ))}
            </div>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Describe the issue or suggestion…"
              rows={4}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none
                focus:ring-2 focus:ring-blue-500/30 focus:bg-white resize-none placeholder:text-slate-400 text-slate-900"
            />
            <button
              onClick={handleSubmit}
              disabled={submitting || !message.trim()}
              className="w-full mt-3 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600
                disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {submitting ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <><Flag className="h-4 w-4" />Submit Report</>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Stat chip ────────────────────────────────────────────────────
function StatChip({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon className="h-3.5 w-3.5 text-slate-500" />
      </div>
      <div>
        <p className="text-xs text-slate-400 leading-none">{label}</p>
        <p className="font-bold text-slate-900 text-sm mono leading-tight mt-0.5">{value}</p>
      </div>
    </div>
  );
}

// ── Subscribe button ─────────────────────────────────────────────
function SubscribeButton({ subscribed, loading, premium, restricted, premiumPlan, onClick }: {
  subscribed: boolean; loading: boolean; premium?: boolean; restricted?: boolean;
  premiumPlan?: Plan | null; onClick: () => void;
}) {
  if (subscribed) return (
    <button onClick={onClick}
      className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200
        hover:bg-emerald-100 font-semibold px-4 py-2 rounded-xl text-sm transition-all">
      <CheckCircle2 className="h-4 w-4" />
      Subscribed
    </button>
  );
  return (
    <button onClick={onClick} disabled={loading}
      className={`inline-flex items-center gap-2 font-semibold px-4 py-2 rounded-xl text-sm
        transition-all disabled:opacity-60 shadow-sm
        ${premium
          ? 'bg-amber-500 hover:bg-amber-600 text-white'
          : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
      {loading
        ? <div className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
        : <CreditCard className="h-4 w-4" />}
      {restricted ? 'Request Access' : 'Subscribe'}
      {premium && premiumPlan && (
        <span className="opacity-80 text-xs">· ₦{Number(premiumPlan.price).toLocaleString()}</span>
      )}
    </button>
  );
}

// ── Info grid item ───────────────────────────────────────────────
function InfoItem({ label, value, node }: { label: string; value?: string | React.ReactNode; node?: React.ReactNode }) {
  return (
    <div className="bg-slate-50 rounded-xl p-3">
      <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">{label}</p>
      {node || <p className="font-semibold text-slate-800 text-sm">{value}</p>}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────
export default function SectorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sectorId = params.id as string;
  const { user, org: activeOrg, role } = useAuth();
  const isSystemUser = role?.isSystem || false;

  const [shareOpen, setShareOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [isAddExamModalOpen, setIsAddExamModalOpen] = useState(false);
  const [sector, setSector] = useState<Sector | null>(null);
  const [sectorExams, setSectorExams] = useState<SectorExam[]>([]);
  const [activities, setActivities] = useState<ActivitiesResponse | null>(null);
  const [analytics, setAnalytics] = useState<SectorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [examsLoading, setExamsLoading] = useState(false);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [activitiesPage, setActivitiesPage] = useState(1);
  const [accessCheck, setAccessCheck] = useState<AccessCheckResult | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [freePlan, setFreePlan] = useState<Plan | null>(null);
  const [premiumPlan, setPremiumPlan] = useState<Plan | null>(null);

  const subscribed = accessCheck?.hasAccess || false;

  useEffect(() => { fetchSectorData(); }, [sectorId]);

  const fetchSectorData = async () => {
    try {
      setLoading(true);
      const [sectorData, accessResult, free, premium] = await Promise.all([
        getSectorById(sectorId),
        subscriptionService.checkAccess(sectorId),
        subscriptionService.getFreePlan().catch(() => null),
        subscriptionService.getPremiumPlan().catch(() => null),
      ]);
      setSector(sectorData);
      setAccessCheck(accessResult);
      setFreePlan(free);
      setPremiumPlan(premium);
      await fetchSectorExams();
      if (accessResult.hasAccess || !sectorData.isRestricted) {
        await Promise.all([fetchActivities(1), fetchAnalytics()]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSectorExams = async () => {
    try {
      setExamsLoading(true);
      setSectorExams(await sectorExamsService.getSectorExams(sectorId));
    } catch (e) { console.error(e); }
    finally { setExamsLoading(false); }
  };

  const fetchActivities = async (page = 1) => {
    try {
      setActivitiesLoading(true);
      setActivities(await activitiesService.getSectorActivities(sectorId, { page, limit: 10 }));
      setActivitiesPage(page);
    } catch (e) { console.error(e); }
    finally { setActivitiesLoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      setAnalytics(await analyticsService.getSectorAnalytics(sectorId));
    } catch (e) {
      console.error(e);
      if (sector) {
        setAnalytics({
          sectorId, sectorName: sector.name,
          totalExams: sector.examCount || 0, totalAttempts: 0,
          totalPassed: 0, averageScore: 0, passRate: 0,
          examStats: [], lastUpdated: new Date(),
        });
      }
    } finally { setAnalyticsLoading(false); }
  };

  const handleSubscription = async () => {
    if (subscriptionLoading) return;
    setSubscriptionLoading(true);
    try {
      if (subscribed) { alert('Unsubscribe feature coming soon!'); return; }
      const plan = sector?.isPremium ? premiumPlan : freePlan;
      if (!plan) throw new Error('Plan not available');
      await subscriptionService.subscribeToSector(sectorId, plan.id, 'user', {
        onPaymentSuccess: () => {
          setAccessCheck(p => p ? { ...p, hasAccess: true } : { hasAccess: true, reason: '', requiresSubscription: false });
          fetchSectorData();
        },
        onPaymentError: (e) => alert(`Payment failed: ${e}`),
        onPaymentRedirect: (url) => { },
      });
    } catch (e) { alert(e instanceof Error ? e.message : 'Failed'); }
    finally { setSubscriptionLoading(false); }
  };

  const handleStartExam = (examId: string, attemptId?: string) => {
    if (!subscribed && sector?.isRestricted) { handleSubscription(); return; }
    router.push(attemptId ? `/dashboard/exams/${examId}/attempt/${attemptId}` : `/dashboard/exams/${examId}`);
  };

  const handlePreviewExam = (examId: string) => {
    if (!subscribed && sector?.isRestricted) { handleSubscription(); return; }
    router.push(`/dashboard/exams/${examId}/attempts`);
  };

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';

  const getSectorAvatar = () => {
    if (sector?.imageUrl) return (
      <img src={sector.imageUrl} alt={sector.name}
        className="w-12 h-12 sm:w-14 sm:h-14 object-cover rounded-2xl border-2 border-white shadow-sm flex-shrink-0" />
    );
    const g = subscribed ? 'from-emerald-500 to-teal-600' : sector?.isPremium ? 'from-purple-500 to-indigo-600' : 'from-blue-500 to-cyan-600';
    return (
      <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br ${g} flex items-center justify-center shadow-sm flex-shrink-0`}>
        <Building2 className="h-6 w-6 sm:h-7 sm:h-7 text-white" />
      </div>
    );
  };

  // ── Loading ──────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="relative w-14 h-14 mx-auto">
          <div className="absolute inset-0 rounded-full border-4 border-slate-200" />
          <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin" />
        </div>
        <p className="text-slate-500 text-sm font-medium">Loading sector…</p>
      </div>
    </div>
  );

  if (!sector) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="text-center">
        <Building2 className="h-16 w-16 text-slate-200 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Sector Not Found</h2>
        <button onClick={() => router.push('/dashboard/sectors')}
          className="mt-4 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-blue-700 transition-colors">
          Back to Sectors
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        .mono { font-family: 'DM Mono', monospace; }
      `}</style>

      {/* ── Modals ── */}
      {sector && <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} sector={sector} />}
      {sector && <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} sectorName={sector.name} />}

      {/* ══ STICKY HEADER ══════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Row 1: nav + identity + subscribe */}
          <div className="flex items-center gap-3 py-3">
            <button onClick={() => router.push('/dashboard/sectors')}
              className="flex-shrink-0 w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors">
              <ArrowLeft className="h-4 w-4 text-slate-600" />
            </button>

            {getSectorAvatar()}

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-bold text-slate-900 text-base sm:text-lg truncate">{sector.name}</h1>
                {sector.isPremium && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200 flex-shrink-0">
                    Premium
                  </span>
                )}
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0
                  ${sector.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {sector.type}
                </span>
              </div>
              {/* Stats inline — desktop only */}
              <div className="hidden sm:flex items-center gap-4 mt-1">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <FileText className="h-3 w-3" />{sector.examCount || 0} exams
                </span>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <BarChart3 className="h-3 w-3" />{analytics?.averageScore || 0}% avg score
                </span>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Users className="h-3 w-3" />{analytics?.totalAttempts || 0} attempts
                </span>
              </div>
            </div>

            {/* Subscribe — right side of header on all screens */}
            <div className="flex-shrink-0">
              <SubscribeButton
                subscribed={subscribed}
                loading={subscriptionLoading}
                premium={sector.isPremium}
                restricted={sector.isRestricted}
                premiumPlan={premiumPlan}
                onClick={handleSubscription}
              />
            </div>
          </div>

          {/* Row 2: Mobile stats strip */}
          <div className="flex sm:hidden items-center gap-4 pb-3 border-t border-slate-100 pt-2 overflow-x-auto">
            <StatChip icon={FileText} label="Exams" value={sector.examCount || 0} />
            <div className="w-px h-6 bg-slate-100 flex-shrink-0" />
            <StatChip icon={BarChart3} label="Avg Score" value={`${analytics?.averageScore || 0}%`} />
            <div className="w-px h-6 bg-slate-100 flex-shrink-0" />
            <StatChip icon={Users} label="Attempts" value={(analytics?.totalAttempts || 0).toLocaleString()} />
          </div>

          {/* Row 3: Tab nav — sticky to header */}
          <Tabs defaultValue="overview">
            <TabsList className="w-full grid grid-cols-4 bg-transparent border-0 p-0 h-auto gap-0 border-b border-slate-100">
              {[
                { value: 'overview', label: 'Overview', icon: Building2 },
                { value: 'exams', label: `Exams${sectorExams.length ? ` (${sectorExams.length})` : ''}`, icon: FileText },
                { value: 'activities', label: 'Activity', icon: Clock },
                { value: 'analytics', label: 'Analytics', icon: BarChart3 },
              ].map(({ value, label, icon: Icon }) => (
                <TabsTrigger key={value} value={value}
                  className="flex items-center justify-center gap-1.5 h-10 text-xs font-medium
                    text-slate-500 border-b-2 border-transparent rounded-none
                    data-[state=active]:text-blue-600 data-[state=active]:border-blue-600
                    data-[state=active]:bg-transparent hover:text-slate-800 transition-all">
                  <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="hidden xs:inline sm:inline">{label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {/* ══ PAGE BODY ═══════════════════════════════════════ */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">

              {/* ── OVERVIEW ── */}
              <TabsContent value="overview">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                  {/* Left/Main: About */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                      <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-slate-400" /> About this Sector
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        {sector.description || 'No description available.'}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <InfoItem label="Type" value={sector.type} />
                        <InfoItem label="Status" node={
                          <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full mt-1
                            ${sector.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                            {sector.isActive ? 'Active' : 'Inactive'}
                          </span>
                        } />
                        <InfoItem label="Access" value={sector.isRestricted ? 'Restricted' : 'Open'} />
                        <InfoItem label="Created" value={formatDate(sector.createdAt || '')} />
                      </div>

                      {sector.isRestricted && !subscribed && (
                        <div className="mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
                          <Lock className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-amber-800 font-semibold text-sm">Restricted Access</p>
                            <p className="text-amber-700 text-xs mt-0.5">
                              Subscribe to unlock all exams and features in this sector.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Recent exams preview */}
                    {sectorExams.length > 0 && (
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                            <FileText className="h-4 w-4 text-slate-400" /> Recent Exams
                          </h3>
                          <button className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                            View all <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="space-y-2">
                          {sectorExams.slice(0, 3).map(se => (
                            <div key={se.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                              <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                <FileText className="h-4 w-4 text-blue-500" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">{se.exam?.title}</p>
                                <p className="text-xs text-slate-400">{se.exam?.duration}min · {se.exam?.questionCount || se.exam?.totalQuestions || 0} questions</p>
                              </div>
                              <ChevronRight className="h-4 w-4 text-slate-300 flex-shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Quick Actions */}
                  <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">Actions</h3>
                      <div className="space-y-2">
                        {!subscribed && (
                          <button onClick={handleSubscription} disabled={subscriptionLoading}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm text-white
                              transition-colors disabled:opacity-60
                              ${sector.isPremium ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'}`}>
                            {subscriptionLoading
                              ? <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              : <CreditCard className="h-4 w-4" />}
                            {sector.isRestricted ? 'Request Access' : 'Subscribe Now'}
                          </button>
                        )}

                        <button onClick={() => setShareOpen(true)}
                          className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100
                            border border-slate-200 text-slate-700 rounded-xl font-medium text-sm transition-colors">
                          <Share2 className="h-4 w-4 text-slate-500" /> Share Sector
                        </button>

                        <button disabled={!subscribed}
                          className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100
                            border border-slate-200 text-slate-700 rounded-xl font-medium text-sm
                            transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                          <Download className="h-4 w-4 text-slate-500" /> Export Data
                        </button>

                        <button onClick={() => setFeedbackOpen(true)}
                          className="w-full flex items-center gap-3 px-4 py-3 bg-red-50 hover:bg-red-100
                            border border-red-100 text-red-600 rounded-xl font-medium text-sm transition-colors">
                          <Flag className="h-4 w-4" /> Report Issue
                        </button>
                      </div>
                    </div>

                    {/* Subscription status card */}
                    <div className={`rounded-2xl border p-4 ${subscribed ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        {subscribed
                          ? <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          : <Lock className="h-4 w-4 text-slate-400" />}
                        <span className={`text-sm font-semibold ${subscribed ? 'text-emerald-800' : 'text-slate-700'}`}>
                          {subscribed ? 'You\'re subscribed' : 'Not subscribed'}
                        </span>
                      </div>
                      <p className={`text-xs ${subscribed ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {subscribed
                          ? 'You have full access to all exams and features in this sector.'
                          : 'Subscribe to unlock all exams, activities and analytics.'}
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* ── EXAMS ── */}
              <TabsContent value="exams">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <h3 className="font-semibold text-slate-900">Available Exams</h3>
                    {isSystemUser && (
                      <button onClick={() => setIsAddExamModalOpen(true)}
                        className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white
                          text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
                        <Plus className="h-3.5 w-3.5" /> Add Exam
                      </button>
                    )}
                  </div>
                  {examsLoading ? (
                    <div className="p-5 space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
                      ))}
                    </div>
                  ) : (
                    <ExamsList
                      exams={sectorExams}
                      onRemoveExam={async (id) => {
                        if (!confirm('Remove this exam?')) return;
                        await sectorExamsService.remove(id);
                        fetchSectorExams(); fetchSectorData();
                      }}
                      onStartExam={handleStartExam}
                      onPreviewExam={handlePreviewExam}
                      canManage={isSystemUser}
                      isSubscribed={subscribed}
                    />
                  )}
                </div>
              </TabsContent>

              {/* ── ACTIVITIES ── */}
              <TabsContent value="activities">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">Recent Activity</h3>
                    {activities?.meta && activities.meta.totalPages > 1 && (
                      <span className="text-xs text-slate-400 mono">
                        Page {activities.meta.page} of {activities.meta.totalPages}
                      </span>
                    )}
                  </div>

                  {!subscribed && sector?.isRestricted ? (
                    <div className="flex flex-col items-center py-14 px-6 text-center">
                      <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                        <Lock className="h-7 w-7 text-slate-400" />
                      </div>
                      <p className="font-semibold text-slate-700 mb-1">Activities Locked</p>
                      <p className="text-sm text-slate-400 mb-4">Subscribe to see what others are doing in this sector.</p>
                      <button onClick={handleSubscription}
                        className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
                        Subscribe to unlock
                      </button>
                    </div>
                  ) : activitiesLoading ? (
                    <div className="p-5 space-y-3">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="flex gap-3 animate-pulse">
                          <div className="w-8 h-8 bg-slate-100 rounded-full flex-shrink-0" />
                          <div className="flex-1 space-y-2">
                            <div className="h-3 bg-slate-100 rounded w-3/4" />
                            <div className="h-3 bg-slate-100 rounded w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : activities?.data?.length ? (
                    <>
                      <ActivitiesLog activities={activities.data} currentUserId={user?.id} isAdmin={isSystemUser} />
                      {activities.meta.totalPages > 1 && (
                        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100">
                          <button
                            onClick={() => fetchActivities(activitiesPage - 1)}
                            disabled={activitiesPage === 1}
                            className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 transition-colors">
                            ← Previous
                          </button>
                          <span className="text-xs text-slate-400 mono">
                            {activitiesPage} / {activities.meta.totalPages}
                          </span>
                          <button
                            onClick={() => fetchActivities(activitiesPage + 1)}
                            disabled={activitiesPage === activities.meta.totalPages}
                            className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 transition-colors">
                            Next →
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center py-14 text-center">
                      <Clock className="h-10 w-10 text-slate-200 mb-3" />
                      <p className="font-medium text-slate-500 text-sm">No activity yet</p>
                      <p className="text-xs text-slate-400 mt-1">Activity will appear when users take exams</p>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* ── ANALYTICS ── */}
              <TabsContent value="analytics">
                {!subscribed && sector?.isRestricted ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex flex-col items-center py-16 px-6 text-center">
                      <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                        <BarChart3 className="h-7 w-7 text-slate-400" />
                      </div>
                      <p className="font-semibold text-slate-700 mb-1">Analytics Locked</p>
                      <p className="text-sm text-slate-400 mb-4 max-w-xs">Subscribe to access detailed performance analytics and insights.</p>
                      <button onClick={handleSubscription}
                        className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
                        Subscribe to unlock
                      </button>
                    </div>
                  </div>
                ) : analytics ? (
                  <AnalyticsDashboard
                    data={analytics}
                    loading={analyticsLoading}
                    onRefresh={fetchAnalytics}
                    lastUpdated={analytics.lastUpdated}
                  />
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
                    <BarChart3 className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                    <p className="font-medium text-slate-500 text-sm">No analytics data yet</p>
                    <p className="text-xs text-slate-400 mt-1">Data appears once exams are attempted</p>
                  </div>
                )}
              </TabsContent>

            </div>
          </Tabs>
        </div>
      </header>

      {sector && (
        <AddExamModal
          sectorId={sectorId}
          sectorName={sector.name}
          isOpen={isAddExamModalOpen}
          onClose={() => setIsAddExamModalOpen(false)}
          onSuccess={() => { fetchSectorExams(); fetchSectorData(); }}
        />
      )}
    </div>
  );
}