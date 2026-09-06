'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Building2, ArrowLeft, Users, FileText, BarChart3,
  Plus, Lock, CheckCircle2, CreditCard, Share2, Download,
  Flag, Clock, ChevronRight, Copy, Mail, Globe,
  X, Check, Linkedin, Cpu, Zap, Play, Info
} from 'lucide-react';
import { Sector } from '@/types/sector';
import type { Plan } from '@/types/plans';
import { SectorExam } from '@/types/sector-exam';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSectorById } from '@/lib/services/sectors';
import { sectorExamsService } from '@/lib/services/sector-exams.service';
import { activitiesService } from '@/lib/services/activities.service';
import { analyticsService } from '@/lib/services/analytics.service';

import {
  subscriptionService,
  type AccessCheckResult,
} from '@/lib/services/subscriptions'; import { useAuth } from '@/contexts/AuthContext'
import { AddExamModal } from './components/add-exam-modal';
import { ExamsList } from './components/exam-list';
import { ActivitiesLog } from './components/activities-log';
import { AnalyticsDashboard } from './components/analytics-dashboard';
import FeedbackFormModal from '@/components/dashboard/FeedbackFormModal';
import { ActivitiesResponse } from '@/types/activity';
import { SectorAnalytics } from '@/types/analytics';
import { ReferralButtonForCurrentUser } from '@/components/referral/ReferralButtonForCurrentUser';

// ── About Full Modal ─────────────────────────────────────────────
function AboutModal({ isOpen, onClose, name, description }: {
  isOpen: boolean; onClose: () => void; name: string; description: string;
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-lg shadow-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0">
          <h3 className="font-bold text-slate-900 text-base">About — {name}</h3>
          <button onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors">
            <X className="h-4 w-4 text-slate-600" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">
          <p className="text-slate-700 text-sm leading-relaxed">{description || 'No description available.'}</p>
        </div>
      </div>
    </div>
  );
}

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
    setTimeout(() => setCopied(false), 2500);
  };
  const shares = [
    {
      label: 'WhatsApp', color: 'bg-[#25D366] hover:bg-[#1fb351]',
      icon: <svg className="h-5 w-5 fill-white" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>,
      href: `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`,
    },
    {
      label: 'X / Twitter', color: 'bg-black hover:bg-neutral-800',
      icon: <svg className="h-4 w-4 fill-white" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.259 5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>,
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
    {
      label: 'LinkedIn', color: 'bg-[#0A66C2] hover:bg-[#0858a6]',
      icon: <Linkedin className="h-5 w-5 fill-white text-white" />,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      label: 'Email', color: 'bg-slate-600 hover:bg-slate-700',
      icon: <Mail className="h-5 w-5 text-white" />,
      href: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url)}`,
    },
  ];
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm shadow-2xl">
        <div className="px-6 pt-6 pb-5">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Share Sector</h3>
              <p className="text-sm text-gray-500 truncate max-w-[200px]">{sector.name}</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors">
              <X className="h-4 w-4 text-gray-600" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-3 mb-5">
            {shares.map(({ label, color, icon, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 group">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 group-active:scale-95 ${color}`}>
                  {icon}
                </div>
                <span className="text-xs text-gray-500 font-medium">{label.split(' ')[0]}</span>
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
            <Globe className="h-4 w-4 text-gray-400 flex-shrink-0" />
            <span className="text-xs text-gray-500 flex-1 truncate font-mono">{url}</span>
            <button onClick={copyLink}
              className={`flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all
                ${copied ? 'bg-emerald-500 text-white' : 'bg-gray-900 text-white hover:bg-gray-700'}`}>
              {copied ? <><Check className="h-3 w-3" />Copied!</> : <><Copy className="h-3 w-3" />Copy</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────
export default function SectorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sectorId = params.id as string;
  const { user, role } = useAuth();
  const isSystemUser = role?.isSystem || false;

  const [shareOpen, setShareOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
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
  const [sectorPlan, setSectorPlan] =
    useState<Plan | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  const subscribed = accessCheck?.hasAccess || false;

  useEffect(() => { fetchSectorData(); }, [sectorId]);

  const fetchSectorData = async () => {
    try {
      setLoading(true);

      const [sectorData, accessResult] =
        await Promise.all([
          getSectorById(sectorId),

          subscriptionService.checkAccess(
            sectorId
          ),
        ]);

      setSector(sectorData);
      setAccessCheck(accessResult);

      // ----------------------------------------
      // Resolve ONLY this sector's assigned plan
      // ----------------------------------------

      let assignedPlan: Plan | null = null;

      if (sectorData.requiredPlanId) {
        /*
         * Fetch the complete Plan object.
         *
         * sector.requiredPlan from /sectors/:id
         * is intentionally only a lightweight plan summary.
         */
        assignedPlan =
          await subscriptionService.getPlanById(
            sectorData.requiredPlanId
          );
      }

      setSectorPlan(assignedPlan);

      setSectorPlan(assignedPlan);

      console.log(
        `🎯 Sector detail "${sectorData.name}" plan:`,
        {
          sectorId:
            sectorData.id,

          requiredPlanId:
            sectorData.requiredPlanId,

          plan:
            assignedPlan
              ? {
                id:
                  assignedPlan.id,

                name:
                  assignedPlan.name,

                code:
                  assignedPlan.code,

                price:
                  assignedPlan.price,
              }
              : null,
        }
      );

      await fetchSectorExams();

      if (
        accessResult.hasAccess ||
        !sectorData.isRestricted
      ) {
        await Promise.all([
          fetchActivities(1),
          fetchAnalytics(),
        ]);
      }
    } catch (error) {
      console.error(
        'Failed to fetch sector data:',
        error
      );

      setSectorPlan(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchSectorExams = async () => {
    try { setExamsLoading(true); setSectorExams(await sectorExamsService.getSectorExams(sectorId)); }
    catch (e) { console.error(e); } finally { setExamsLoading(false); }
  };

  const fetchActivities = async (page = 1) => {
    try {
      setActivitiesLoading(true);
      setActivities(await activitiesService.getSectorActivities(sectorId, { page, limit: 10 }));
      setActivitiesPage(page);
    } catch (e) { console.error(e); } finally { setActivitiesLoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      setAnalytics(await analyticsService.getSectorAnalytics(sectorId));
    } catch (e) {
      console.error(e);
      if (sector) setAnalytics({ sectorId, sectorName: sector.name, totalExams: sector.examCount || 0, totalAttempts: 0, totalPassed: 0, averageScore: 0, passRate: 0, examStats: [], lastUpdated: new Date() });
    } finally { setAnalyticsLoading(false); }
  };

  const handleSubscription = async () => {
    if (
      subscriptionLoading ||
      !sector
    ) {
      return;
    }

    setSubscriptionLoading(true);

    try {
      if (subscribed) {
        setActiveTab('exams');
        return;
      }

      // ----------------------------------------
      // Free/open sector
      // ----------------------------------------

      if (
        !sector.isPremium &&
        !sector.isRestricted
      ) {
        setActiveTab('exams');
        return;
      }

      // ----------------------------------------
      // Premium/restricted sector MUST have
      // a required plan assigned by backend.
      // ----------------------------------------

      if (!sector.requiredPlanId) {
        throw new Error(
          'No subscription plan has been assigned to this sector.'
        );
      }

      if (!sectorPlan) {
        throw new Error(
          'The subscription plan assigned to this sector could not be found.'
        );
      }

      // ----------------------------------------
      // Protection against stale/wrong plan
      // ----------------------------------------

      if (
        sectorPlan.id !==
        sector.requiredPlanId
      ) {
        throw new Error(
          'Sector subscription plan mismatch. Please refresh and try again.'
        );
      }

      console.log(
        '💳 Sector detail subscription:',
        {
          sectorId:
            sector.id,

          sectorName:
            sector.name,

          requiredPlanId:
            sector.requiredPlanId,

          selectedPlanId:
            sectorPlan.id,

          selectedPlanName:
            sectorPlan.name,

          selectedPlanCode:
            sectorPlan.code,

          selectedPlanPrice:
            sectorPlan.price,
        }
      );

      await subscriptionService.subscribeToSector(
        sector.id,
        sectorPlan.id,
        'user',
        {
          onFreeActivation: async () => {
            await fetchSectorData();
          },

          onPaymentError: (message) => {
            alert(
              `Payment failed: ${message}`
            );
          },
        }
      );
    } catch (error) {
      console.error(
        'Sector subscription failed:',
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : 'Failed to subscribe'
      );
    } finally {
      setSubscriptionLoading(false);
    }
  };

  const handleStartExams = () => {
    if (!subscribed && sector?.isRestricted) {
      handleSubscription();
      return;
    }

    setActiveTab('exams');
  };

  const handleStartExam = (examId: string, attemptId?: string) => {
    if (!subscribed && sector?.isRestricted) { handleSubscription(); return; }
    router.push(attemptId ? `/dashboard/exams/${examId}/attempt/${attemptId}` : `/dashboard/exams/${examId}`);
  };

  const handlePreviewExam = (examId: string) => {
    if (!subscribed && sector?.isRestricted) { handleSubscription(); return; }
    router.push(`/dashboard/exams/${examId}/attempts`);
  };

  const handleSimulator = () => {
    if (!subscribed && sector?.isRestricted) { handleSubscription(); return; }
    router.push(`/dashboard/simulator/new/${sectorId}`);
  };

  const formatDate = (d: string) =>
    d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';

  const avatarGradient = subscribed
    ? 'from-emerald-400 to-teal-500'
    : sector?.isPremium ? 'from-violet-400 to-purple-600'
      : 'from-blue-400 to-indigo-600';

  const SectorAvatar = ({ className }: { className: string }) => {
    if (sector?.imageUrl) return (
      <img src={sector.imageUrl} alt={sector.name}
        className={`${className} object-cover border-2 border-white/20 shadow-lg flex-shrink-0`} />
    );
    return (
      <div className={`${className} bg-gradient-to-br ${avatarGradient} flex items-center justify-center shadow-lg flex-shrink-0`}>
        <Building2 className="h-1/2 w-1/2 text-white" />
      </div>
    );
  };

  // ── Loading ──────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="relative w-14 h-14 mx-auto">
          <div className="absolute inset-0 rounded-full border-4 border-white/10" />
          <div className="absolute inset-0 rounded-full border-4 border-t-blue-400 animate-spin" />
        </div>
        <p className="text-white/60 text-sm">Loading sector…</p>
      </div>
    </div>
  );

  if (!sector) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="text-center">
        <Building2 className="h-16 w-16 text-white/20 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-4">Sector Not Found</h2>
        <button onClick={() => router.push('/dashboard/sectors')}
          className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-blue-700 transition-colors">
          Back to Sectors
        </button>
      </div>
    </div>
  );

  const simName = sector.name;

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        .mono { font-family: 'DM Mono', monospace; }
      `}</style>

      {/* ── Modals ── */}
      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} sector={sector} />
      <FeedbackFormModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} name={sector.name} description={sector.description || ''} />

      {/*
        ══ THE TABS WRAPPER MUST WRAP BOTH THE STICKY HEADER AND THE BODY
           so TabsList and TabsContent share the same Tabs context.
      ══════════════════════════════════════════════════════════════════ */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-col min-h-screen"
      >

        {/* ══ STICKY HEADER ════════════════════════════════════════ */}
        <div className="sticky top-0 z-40">

          {/* Identity bar */}
          <div className="bg-slate-900 border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">

              {/* Row 1: back + avatar + name + action buttons */}
              <div className="flex items-center gap-3">

                {/* Back */}
                <button onClick={() => router.push('/dashboard/sectors')}
                  className="flex-shrink-0 w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                  <ArrowLeft className="h-4 w-4 text-white" />
                </button>

                {/* Responsive avatar: 40px mobile → 48px sm → 60px lg */}
                <SectorAvatar className="w-10 h-10 sm:w-12 sm:h-12 lg:w-[60px] lg:h-[60px] rounded-2xl" />

                {/* Name block — takes all available space, wraps naturally */}
                <div className="flex-1 min-w-0">
                  {/* Title — never truncated, wraps on all screens */}
                  <h1 className="font-bold text-white text-sm sm:text-base lg:text-lg leading-snug break-words">
                    {sector.name}
                  </h1>
                  {/* Stats + badges row */}
                  <div className="flex items-center gap-2 flex-wrap mt-0.5">
                    <span className="text-xs text-white/50 flex items-center gap-1">
                      <FileText className="h-3 w-3" />{sector.examCount || 0} exams
                    </span>
                    <span className="text-white/20 text-xs hidden sm:inline">·</span>
                    <span className="text-xs text-white/50 hidden sm:flex items-center gap-1">
                      <BarChart3 className="h-3 w-3" />{analytics?.averageScore || 0}% avg
                    </span>
                    <span className="text-white/20 text-xs hidden sm:inline">·</span>
                    <span className="text-xs text-white/50 hidden sm:inline">{sector.type}</span>
                    {/* Badges sit inline with stats, not pushing title */}
                    {sector.isPremium && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                        Premium
                      </span>
                    )}
                    {subscribed && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                        ✓ Subscribed
                      </span>
                    )}
                  </div>
                </div>

                {/* Desktop action buttons (hidden on mobile — appear in row 2) */}
                <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
                  <button onClick={handleSimulator}
                    className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700
                      text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors shadow-lg shadow-violet-900/40">
                    <Cpu className="h-3.5 w-3.5" />
                    <span>Simulator</span>
                  </button>

                  {subscribed ? (
                    <div className="flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-3 py-2 rounded-xl">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Subscribed</span>
                    </div>
                  ) : (
                    <button
                      onClick={handleSubscription}
                      disabled={
                        subscriptionLoading ||
                        (
                          (
                            sector.isPremium ||
                            sector.isRestricted
                          ) &&
                          !sectorPlan
                        )
                      }
                      className={`
    flex items-center gap-1.5
    text-white text-xs font-semibold
    px-3 py-2 rounded-xl
    transition-all shadow-lg
    disabled:opacity-60
    disabled:cursor-not-allowed

    ${sector.isPremium
                          ? 'bg-amber-500 hover:bg-amber-600'
                          : 'bg-blue-600 hover:bg-blue-700'
                        }
  `}
                    >
                      {subscriptionLoading ? (
                        <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <CreditCard className="h-3.5 w-3.5" />
                      )}

                      <span>
                        {sectorPlan
                          ? 'Subscribe'
                          : sector.isPremium ||
                            sector.isRestricted
                            ? 'Unavailable'
                            : 'Access'}
                      </span>

                      {sectorPlan && (
                        <span className="hidden lg:inline opacity-70">
                          · ₦
                          {Number(
                            sectorPlan.price
                          ).toLocaleString()}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: mobile stats + BOTH action buttons (visible only on mobile) */}
              <div className="sm:hidden flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-white/10">
                {/* Mobile stats */}
                <div className="flex items-center gap-3 text-xs text-white/50 flex-shrink-0">
                  <span className="flex items-center gap-1"><FileText className="h-3 w-3" />{sector.examCount || 0}</span>
                  <span className="flex items-center gap-1"><BarChart3 className="h-3 w-3" />{analytics?.averageScore || 0}%</span>
                </div>
                {/* Both buttons side by side on mobile */}
                <div className="flex items-center gap-2">
                  <button onClick={handleSimulator}
                    className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700
                      text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
                    <Cpu className="h-3 w-3" />
                    <span>Simulator</span>
                  </button>
                  {subscribed ? (
                    <div className="flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-2.5 py-1.5 rounded-lg">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Subscribed</span>
                    </div>
                  ) : (
                    <button onClick={handleSubscription} disabled={subscriptionLoading}
                      className={`flex items-center gap-1.5 text-white text-xs font-semibold px-3 py-1.5 rounded-lg
                        transition-colors disabled:opacity-60
                        ${sector.isPremium ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'}`}>
                      {subscriptionLoading
                        ? <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        : <CreditCard className="h-3 w-3" />}
                      <span>
                        {sectorPlan
                          ? 'Subscribe'
                          : sector.isPremium ||
                            sector.isRestricted
                            ? 'Unavailable'
                            : 'Access'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Tab nav — REAL Radix TabsList inside the sticky header ── */}
          <div className="bg-slate-800 border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <TabsList className="h-auto bg-transparent border-0 p-0 flex w-full rounded-none gap-0">
                {[
                  { value: 'overview', label: 'Overview', icon: Building2 },
                  { value: 'exams', label: `Exams${sectorExams.length ? ` (${sectorExams.length})` : ''}`, icon: FileText },
                  { value: 'activities', label: 'Activity', icon: Clock },
                  { value: 'analytics', label: 'Analytics', icon: BarChart3 },
                ].map(({ value, label, icon: Icon }) => (
                  <TabsTrigger
                    key={value}
                    value={value}
                    data-radix-tab={value}
                    className="
                      flex items-center gap-2 px-3 sm:px-5 py-3 text-xs font-semibold
                      whitespace-nowrap rounded-none border-b-2 border-transparent
                      text-white/40 hover:text-white/70
                      data-[state=active]:text-blue-300 data-[state=active]:border-blue-400
                      data-[state=active]:bg-transparent
                      transition-all flex-1 sm:flex-none justify-center sm:justify-start
                    ">
                    <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                    {/* Always show label text — no xs:hidden tricks */}
                    <span className="hidden sm:inline">{label}</span>
                    {/* On mobile show short labels */}
                    <span className="sm:hidden">
                      {value === 'overview' ? 'Info' : value === 'activities' ? 'Activity' : value.charAt(0).toUpperCase() + value.slice(1)}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </div>
        </div>

        {/* ══ BODY ═════════════════════════════════════════════════ */}
        <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5">

          {/* ── OVERVIEW ── */}
          <TabsContent value="overview" className="mt-0">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

              {/* LEFT — hero banner + info grid + recent exams */}
              <div className="lg:col-span-2 space-y-4">

                {/* Hero banner — NO logo (already in header) */}
                <div className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 text-white
                  ${subscribed
                    ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
                    : sector.isPremium
                      ? 'bg-gradient-to-br from-violet-600 to-purple-800'
                      : 'bg-gradient-to-br from-blue-600 to-indigo-800'}`}>
                  <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/3 pointer-events-none" />

                  {/* Title + description — no logo */}
                  <div className="relative mb-1">
                    {/* <h2 className="font-bold text-lg sm:text-xl leading-snug mb-2">{sector.name}</h2> */}

                    {/* Description: 3 lines max, (i) to expand */}
                    <div className="flex items-start gap-2">
                      <p className="text-white/75 text-sm leading-relaxed line-clamp-3 flex-1">
                        {sector.description || 'No description available.'}
                      </p>
                      {sector.description && sector.description.length > 120 && (
                        <button
                          onClick={() => setAboutOpen(true)}
                          className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors mt-0.5"
                          title="Read full description">
                          <Info className="h-3.5 w-3.5 text-white" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="relative flex items-center gap-4 mt-3 flex-wrap">
                    {[
                      { icon: FileText, label: `${sector.examCount || 0} exams` },
                      { icon: Users, label: `${analytics?.totalAttempts || 0} attempts` },
                      { icon: BarChart3, label: `${analytics?.averageScore || 0}% avg` },
                    ].map(({ icon: Icon, label }) => (
                      <span key={label} className="flex items-center gap-1.5 text-sm text-white/70">
                        <Icon className="h-4 w-4 text-white/50" />{label}
                      </span>
                    ))}
                  </div>

                  {/* TWO action buttons: Start Exams + Try Simulator */}
                  <div className="relative mt-4 pt-4 border-t border-white/20 flex flex-col sm:flex-row gap-2">
                    <button
                      onClick={handleStartExams}
                      className="flex-1 flex items-center justify-center gap-2 bg-white text-slate-900
                        font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-slate-100 transition-colors shadow-sm">
                      <Play className="h-4 w-4" />
                      Start Exams
                    </button>
                    <button
                      onClick={handleSimulator}
                      className="flex-1 flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25
                        border border-white/25 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-all">
                      <Cpu className="h-4 w-4" />
                      Try Simulator
                      {/* Try {simName} Simulator */}
                    </button>
                  </div>
                </div>

                {/* Info grid */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <h3 className="font-semibold text-slate-900 text-sm mb-3">Sector Details</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Type', value: sector.type },
                      { label: 'Status', value: sector.isActive ? 'Active' : 'Inactive', color: sector.isActive ? 'text-emerald-600' : 'text-slate-500' },
                      { label: 'Access', value: sector.isRestricted ? 'Restricted' : 'Open' },
                      { label: 'Created', value: formatDate(sector.createdAt || '') },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="bg-slate-50 rounded-xl p-3">
                        <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">{label}</p>
                        <p className={`font-semibold text-sm ${color || 'text-slate-800'}`}>{value}</p>
                      </div>
                    ))}
                  </div>
                  {sector.isRestricted && !subscribed && (
                    <div className="mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
                      <Lock className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-amber-800 font-semibold text-sm">Restricted Sector</p>
                        <p className="text-amber-700 text-xs mt-0.5">Subscribe to unlock all exams and features.</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Recent exams */}
                {sectorExams.length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-slate-900 text-sm">Recent Exams</h3>
                      <button
                        onClick={() => setActiveTab('exams')}
                        className="text-xs text-blue-600 hover:underline flex items-center gap-0.5"
                      >
                        View all <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="space-y-2">
                      {sectorExams.slice(0, 3).map(se => (
                        <div key={se.id} onClick={() => handleStartExam(se.examId)}
                          className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-blue-50
                            border border-transparent hover:border-blue-200 cursor-pointer transition-all group">
                          <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <FileText className="h-4 w-4 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-blue-700 transition-colors">
                              {se.exam?.title}
                            </p>
                            <p className="text-xs text-slate-400">
                              {se.exam?.duration}min · {se.exam?.questionCount || se.exam?.totalQuestions || 0}Q · {se.exam?.passingScore}% pass
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-blue-500 flex-shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT — simulator card + quick actions + subscription status */}
              <div className="space-y-4">

                {/* Performance card — dark, doughnut chart */}
                {(() => {
                  const pct = analytics?.averageScore ?? 0;
                  const passRate = analytics?.passRate ?? 0;
                  const attempts = analytics?.totalAttempts ?? 0;
                  const passed = analytics?.totalPassed ?? 0;
                  const radius = 44;
                  const circ = 2 * Math.PI * radius;
                  const dash = (pct / 100) * circ;
                  const scoreColor = pct >= 75 ? '#34d399' : pct >= 50 ? '#60a5fa' : pct >= 30 ? '#fbbf24' : '#f87171';
                  return (
                    <div className="bg-slate-900 rounded-2xl p-5 text-white shadow-lg">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="text-xs text-white/40 uppercase tracking-wider font-semibold">Performance</p>
                          {/* <p className="text-sm font-semibold text-white/70 mt-0.5 truncate max-w-[140px]">{sector.name}</p> */}
                        </div>
                        <div className="w-8 h-8 bg-white/10 rounded-xl flex items-center justify-center">
                          <BarChart3 className="h-4 w-4 text-white/60" />
                        </div>
                      </div>

                      {/* Doughnut + mini stats */}
                      <div className="flex items-center gap-4 mb-4">
                        {/* SVG doughnut */}
                        <div className="relative flex-shrink-0 w-[100px] h-[100px]">
                          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                            <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="11" />
                            <circle
                              cx="50" cy="50" r={radius} fill="none"
                              stroke={scoreColor} strokeWidth="11" strokeLinecap="round"
                              strokeDasharray={`${dash} ${circ - dash}`}
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-xl font-bold text-white mono leading-none">{pct}%</span>
                            <span className="text-[10px] text-white/40 mt-0.5">avg score</span>
                          </div>
                        </div>

                        {/* Stats list */}
                        <div className="flex-1 space-y-2.5">
                          {[
                            { label: 'Attempts', value: attempts.toLocaleString() },
                            { label: 'Passed', value: passed.toLocaleString() },
                            { label: 'Pass Rate', value: `${passRate}%` },
                          ].map(({ label, value }) => (
                            <div key={label} className="flex justify-between items-center">
                              <span className="text-xs text-white/40">{label}</span>
                              <span className="text-xs font-bold text-white mono">{value}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Score bar */}
                      <div className="h-1 bg-white/10 rounded-full overflow-hidden mb-4">
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, backgroundColor: scoreColor }} />
                      </div>

                      {/* Action buttons */}
                      {/* <div className="space-y-2">
                        <button onClick={handleStartExams}
                          className="w-full flex items-center justify-center gap-2 bg-white text-slate-900
                            font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-slate-100 transition-colors">
                          <Play className="h-4 w-4" />
                          Start Exams
                        </button>
                        <button onClick={handleSimulator}
                          className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20
                            border border-white/15 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-all">
                          <Cpu className="h-4 w-4" />
                          Try {simName} Simulator
                        </button>
                      </div> */}
                    </div>
                  );
                })()}

                {/* Quick Actions */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Actions</h3>
                  <div className="space-y-2">
                    <ReferralButtonForCurrentUser />
                    {!subscribed && (
                      <button
                        onClick={handleSubscription}
                        disabled={
                          subscriptionLoading ||
                          (
                            (
                              sector.isPremium ||
                              sector.isRestricted
                            ) &&
                            !sectorPlan
                          )
                        }
                        className={`
      w-full flex items-center gap-3
      px-4 py-3 rounded-xl
      font-semibold text-sm text-white
      transition-colors
      disabled:opacity-60
      disabled:cursor-not-allowed
      shadow-sm

      ${sector.isPremium
                            ? 'bg-amber-500 hover:bg-amber-600'
                            : 'bg-blue-600 hover:bg-blue-700'
                          }
    `}
                      >
                        {subscriptionLoading ? (
                          <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <CreditCard className="h-4 w-4" />
                        )}

                        {sectorPlan
                          ? `Subscribe — ₦${Number(
                            sectorPlan.price
                          ).toLocaleString()}`
                          : sector.isPremium ||
                            sector.isRestricted
                            ? 'Plan Not Configured'
                            : 'Access Sector'}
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
                        border border-red-200 text-red-600 rounded-xl font-medium text-sm transition-colors">
                      <Flag className="h-4 w-4" /> Report Issue
                    </button>
                  </div>
                </div>

                {/* Subscription status */}
                <div className={`rounded-2xl border p-4 ${subscribed ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    {subscribed ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Lock className="h-4 w-4 text-slate-400" />}
                    <span className={`text-sm font-bold ${subscribed ? 'text-emerald-800' : 'text-slate-700'}`}>
                      {subscribed ? "You're subscribed" : 'Not subscribed'}
                    </span>
                  </div>
                  <p className={`text-xs leading-relaxed ${subscribed ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {subscribed
                      ? 'You have full access to all exams and features in this sector.'
                      : 'Subscribe to unlock all exams, simulator, activities and analytics.'}
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ── EXAMS ── */}
          <TabsContent value="exams" className="mt-0">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900">Available Exams</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{sectorExams.length} exam{sectorExams.length !== 1 ? 's' : ''} in this sector</p>
                </div>
                {isSystemUser && (
                  <button onClick={() => setIsAddExamModalOpen(true)}
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors shadow-sm">
                    <Plus className="h-3.5 w-3.5" /> Add Exam
                  </button>
                )}
              </div>
              {examsLoading ? (
                <div className="p-5 space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
              ) : (
                <ExamsList exams={sectorExams}
                  onRemoveExam={async (id) => { if (!confirm('Remove this exam?')) return; await sectorExamsService.remove(id); fetchSectorExams(); fetchSectorData(); }}
                  onStartExam={handleStartExam} onPreviewExam={handlePreviewExam}
                  canManage={isSystemUser} isSubscribed={subscribed} />
              )}
            </div>
          </TabsContent>

          {/* ── ACTIVITIES ── */}
          <TabsContent value="activities" className="mt-0">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Recent Activity</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Live feed for this sector</p>
                </div>
                {activities?.meta && activities.meta.totalPages > 1 && (
                  <span className="text-xs text-slate-400 mono bg-slate-100 px-2 py-1 rounded-lg">{activities.meta.page}/{activities.meta.totalPages}</span>
                )}
              </div>
              {!subscribed && sector?.isRestricted ? (
                <div className="flex flex-col items-center py-16 px-6 text-center">
                  <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                    <Lock className="h-7 w-7 text-slate-300" />
                  </div>
                  <p className="font-bold text-slate-700 mb-1">Activities Locked</p>
                  <p className="text-sm text-slate-400 mb-5 max-w-xs">Subscribe to see live exam activity from participants in this sector.</p>
                  <button onClick={handleSubscription} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors">Subscribe to unlock</button>
                </div>
              ) : activitiesLoading ? (
                <div className="p-5 space-y-4">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="flex gap-3 animate-pulse">
                      <div className="w-8 h-8 bg-slate-100 rounded-full flex-shrink-0 mt-0.5" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 bg-slate-100 rounded w-3/4" />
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
                      <button onClick={() => fetchActivities(activitiesPage - 1)} disabled={activitiesPage === 1}
                        className="text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-30">← Previous</button>
                      <span className="text-xs text-slate-400 mono">{activitiesPage} / {activities.meta.totalPages}</span>
                      <button onClick={() => fetchActivities(activitiesPage + 1)} disabled={activitiesPage === activities.meta.totalPages}
                        className="text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-30">Next →</button>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center py-16 text-center">
                  <Clock className="h-10 w-10 text-slate-200 mb-3" />
                  <p className="font-semibold text-slate-500 text-sm">No activity yet</p>
                  <p className="text-xs text-slate-400 mt-1">Activity appears when users take exams</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ── ANALYTICS ── */}
          <TabsContent value="analytics" className="mt-0">
            {!subscribed && sector?.isRestricted ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex flex-col items-center py-16 px-6 text-center">
                  <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                    <BarChart3 className="h-7 w-7 text-slate-300" />
                  </div>
                  <p className="font-bold text-slate-700 mb-1">Analytics Locked</p>
                  <p className="text-sm text-slate-400 mb-5 max-w-xs">Subscribe to access detailed performance analytics.</p>
                  <button onClick={handleSubscription} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors">Subscribe to unlock</button>
                </div>
              </div>
            ) : analytics ? (
              <AnalyticsDashboard data={analytics} loading={analyticsLoading} onRefresh={fetchAnalytics} lastUpdated={analytics.lastUpdated} />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-14 text-center">
                <BarChart3 className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                <p className="font-semibold text-slate-500 text-sm">No analytics data yet</p>
                <p className="text-xs text-slate-400 mt-1">Data appears once exams are attempted</p>
              </div>
            )}
          </TabsContent>

        </div>
      </Tabs>

      {sector && (
        <AddExamModal sectorId={sectorId} sectorName={sector.name} isOpen={isAddExamModalOpen}
          onClose={() => setIsAddExamModalOpen(false)}
          onSuccess={() => { fetchSectorExams(); fetchSectorData(); }} />
      )}
    </div>
  );
}