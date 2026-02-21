'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Building2, ArrowLeft, Users, FileText, BarChart3,
  Plus, Lock, CheckCircle2, CreditCard, Share2, Download,
  Flag, Clock, ChevronRight, Copy, Mail, Globe,
  X, Check, Linkedin, Cpu, Zap
} from 'lucide-react';
import { Sector } from '@/types/sector';
import { SectorExam } from '@/types/sector-exam';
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
import FeedbackFormModal from '@/components/dashboard/FeedbackFormModal';
import { ActivitiesResponse } from '@/types/activity';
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
    setTimeout(() => setCopied(false), 2500);
  };

  const shares = [
    {
      label: 'WhatsApp',
      color: 'bg-[#25D366] hover:bg-[#1fb351]',
      icon: <svg className="h-5 w-5 fill-white" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>,
      href: `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`,
    },
    {
      label: 'X / Twitter',
      color: 'bg-black hover:bg-neutral-800',
      icon: <svg className="h-4 w-4 fill-white" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.259 5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
    {
      label: 'LinkedIn',
      color: 'bg-[#0A66C2] hover:bg-[#0858a6]',
      icon: <Linkedin className="h-5 w-5 fill-white text-white" />,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      label: 'Email',
      color: 'bg-slate-600 hover:bg-slate-700',
      icon: <Mail className="h-5 w-5 text-white" />,
      href: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url)}`,
    },
  ];

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-5">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Share Sector</h3>
              <p className="text-sm text-gray-500 truncate max-w-[200px]">{sector.name}</p>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors">
              <X className="h-4 w-4 text-gray-600" />
            </button>
          </div>

          {/* Social grid */}
          <div className="grid grid-cols-4 gap-3 mb-5">
            {shares.map(({ label, color, icon, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 group">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm
                  transition-transform group-hover:scale-105 group-active:scale-95 ${color}`}>
                  {icon}
                </div>
                <span className="text-xs text-gray-500 font-medium">{label.split(' ')[0]}</span>
              </a>
            ))}
          </div>

          {/* Copy link */}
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
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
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
      if (sector) setAnalytics({
        sectorId, sectorName: sector.name,
        totalExams: sector.examCount || 0, totalAttempts: 0,
        totalPassed: 0, averageScore: 0, passRate: 0,
        examStats: [], lastUpdated: new Date(),
      });
    } finally { setAnalyticsLoading(false); }
  };

  const handleSubscription = async () => {
    if (subscriptionLoading) return;
    setSubscriptionLoading(true);
    try {
      if (subscribed) { alert('Unsubscribe coming soon!'); return; }
      const plan = sector?.isPremium ? premiumPlan : freePlan;
      if (!plan) throw new Error('Plan not available');
      await subscriptionService.subscribeToSector(sectorId, plan.id, 'user', {
        onPaymentSuccess: () => {
          setAccessCheck(p => p ? { ...p, hasAccess: true } : { hasAccess: true, reason: '', requiresSubscription: false });
          fetchSectorData();
        },
        onPaymentError: (e) => alert(`Payment failed: ${e}`),
        onPaymentRedirect: () => {},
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

  const handleSimulator = () => {
    if (!subscribed && sector?.isRestricted) { handleSubscription(); return; }
    router.push(`/dashboard/simulator/new/${sectorId}`);
  };

  const formatDate = (d: string) =>
    d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';

  const getSectorAvatar = (size = 'md') => {
    const sz = size === 'lg' ? 'w-16 h-16' : 'w-11 h-11';
    const iconSz = size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';
    if (sector?.imageUrl) return (
      <img src={sector.imageUrl} alt={sector?.name}
        className={`${sz} object-cover rounded-2xl border-2 border-white/20 shadow-lg flex-shrink-0`} />
    );
    const g = subscribed ? 'from-emerald-400 to-teal-500'
      : sector?.isPremium ? 'from-violet-400 to-purple-600'
      : 'from-blue-400 to-indigo-600';
    return (
      <div className={`${sz} rounded-2xl bg-gradient-to-br ${g} flex items-center justify-center shadow-lg flex-shrink-0`}>
        <Building2 className={`${iconSz} text-white`} />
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
        <p className="text-white/60 text-sm font-medium">Loading sector…</p>
      </div>
    </div>
  );

  if (!sector) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="text-center">
        <Building2 className="h-16 w-16 text-white/20 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Sector Not Found</h2>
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
        .tab-active { color: white !important; }
        .header-blur { backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
      `}</style>

      {/* ── Modals ── */}
      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} sector={sector} />
      <FeedbackFormModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />

      {/* ══ STICKY HEADER — dark branded ════════════════════════════ */}
      <div className="sticky top-0 z-40">

        {/* Top identity bar — dark bg */}
        <div className={`bg-slate-900 border-b border-white/10`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center gap-3">

              {/* Back */}
              <button onClick={() => router.push('/dashboard/sectors')}
                className="flex-shrink-0 w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                <ArrowLeft className="h-4 w-4 text-white" />
              </button>

              {/* Avatar */}
              {getSectorAvatar('md')}

              {/* Name + meta */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-bold text-white text-base sm:text-lg leading-tight truncate">
                    {sector.name}
                  </h1>
                  {sector.isPremium && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 flex-shrink-0">
                      Premium
                    </span>
                  )}
                  {subscribed && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex-shrink-0">
                      ✓ Subscribed
                    </span>
                  )}
                </div>
                {/* Desktop stat row */}
                <div className="hidden sm:flex items-center gap-3 mt-0.5">
                  <span className="text-xs text-white/50 flex items-center gap-1">
                    <FileText className="h-3 w-3" />{sector.examCount || 0} exams
                  </span>
                  <span className="text-white/20 text-xs">·</span>
                  <span className="text-xs text-white/50 flex items-center gap-1">
                    <BarChart3 className="h-3 w-3" />{analytics?.averageScore || 0}% avg
                  </span>
                  <span className="text-white/20 text-xs">·</span>
                  <span className="text-xs text-white/50">{sector.type}</span>
                </div>
              </div>

              {/* Action buttons — right side */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Simulator */}
                <button onClick={handleSimulator}
                  className="hidden sm:flex items-center gap-2 bg-violet-600 hover:bg-violet-700
                    text-white text-xs font-semibold px-3 py-2 rounded-xl transition-all shadow-lg shadow-violet-900/40">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Simulator</span>
                </button>

                {/* Subscribe / Subscribed */}
                {subscribed ? (
                  <div className="flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-3 py-2 rounded-xl">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Subscribed</span>
                  </div>
                ) : (
                  <button onClick={handleSubscription} disabled={subscriptionLoading}
                    className={`flex items-center gap-1.5 text-white text-xs font-semibold px-3 py-2 rounded-xl
                      transition-all shadow-lg disabled:opacity-60
                      ${sector.isPremium
                        ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-900/30'
                        : 'bg-blue-600 hover:bg-blue-700 shadow-blue-900/40'}`}>
                    {subscriptionLoading
                      ? <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : <CreditCard className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{sector.isRestricted ? 'Request Access' : 'Subscribe'}</span>
                    {sector.isPremium && premiumPlan && (
                      <span className="hidden md:inline opacity-70">· ₦{Number(premiumPlan.price).toLocaleString()}</span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Mobile stats + simulator */}
            <div className="flex sm:hidden items-center justify-between pt-2.5 mt-2.5 border-t border-white/10">
              <div className="flex items-center gap-4">
                <span className="text-xs text-white/50 flex items-center gap-1">
                  <FileText className="h-3 w-3" />{sector.examCount || 0}
                </span>
                <span className="text-xs text-white/50 flex items-center gap-1">
                  <BarChart3 className="h-3 w-3" />{analytics?.averageScore || 0}%
                </span>
                <span className="text-xs text-white/50">{sector.type}</span>
              </div>
              <button onClick={handleSimulator}
                className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700
                  text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
                <Cpu className="h-3 w-3" /> Simulator
              </button>
            </div>
          </div>
        </div>

        {/* Tab nav bar — slightly lighter dark */}
        <div className="bg-slate-800 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex gap-0">
              {[
                { value: 'overview', label: 'Overview', icon: Building2 },
                { value: 'exams', label: `Exams${sectorExams.length ? ` (${sectorExams.length})` : ''}`, icon: FileText },
                { value: 'activities', label: 'Activity', icon: Clock },
                { value: 'analytics', label: 'Analytics', icon: BarChart3 },
              ].map(({ value, label, icon: Icon }) => (
                /* We render tab triggers here just for visual nav — actual Tabs state lives in the body Tabs wrapper */
                <button key={value} id={`tab-trigger-${value}`}
                  data-tab={value}
                  onClick={() => {
                    // Find and click the real Radix tab trigger in the body
                    const real = document.querySelector(`[data-body-tab="${value}"]`) as HTMLElement;
                    real?.click();
                    // Also update visual state
                    document.querySelectorAll('[data-tab]').forEach(el => {
                      el.setAttribute('data-active', el.getAttribute('data-tab') === value ? 'true' : 'false');
                    });
                  }}
                  data-active={value === 'overview' ? 'true' : 'false'}
                  className="flex items-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2
                    transition-all whitespace-nowrap
                    data-[active=true]:border-blue-400 data-[active=true]:text-blue-300
                    data-[active=false]:border-transparent data-[active=false]:text-white/40
                    data-[active=false]:hover:text-white/70">
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ══ BODY — outside the sticky header ══════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <Tabs defaultValue="overview">
          {/* Hidden triggers that sync with the header nav */}
          <TabsList className="hidden">
            {['overview', 'exams', 'activities', 'analytics'].map(v => (
              <TabsTrigger key={v} value={v} data-body-tab={v} />
            ))}
          </TabsList>

          {/* ── OVERVIEW ── */}
          <TabsContent value="overview">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

              {/* LEFT — About + Recent Exams */}
              <div className="lg:col-span-2 space-y-4">

                {/* Hero banner with subtle color */}
                <div className={`relative overflow-hidden rounded-2xl p-6 text-white
                  ${subscribed
                    ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
                    : sector.isPremium
                      ? 'bg-gradient-to-br from-violet-600 to-purple-800'
                      : 'bg-gradient-to-br from-blue-600 to-indigo-800'}`}>
                  {/* Background circles for depth */}
                  <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/3" />

                  <div className="relative flex items-start gap-4">
                    {getSectorAvatar('lg')}
                    <div className="flex-1 min-w-0">
                      <h2 className="font-bold text-xl leading-snug mb-1">{sector.name}</h2>
                      <p className="text-white/70 text-sm leading-relaxed line-clamp-2">
                        {sector.description || 'No description available.'}
                      </p>
                      {/* Stats row */}
                      <div className="flex items-center gap-4 mt-3 flex-wrap">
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
                    </div>
                  </div>

                  {/* Simulator CTA inside banner */}
                  <div className="relative mt-4 pt-4 border-t border-white/20 flex items-center justify-between gap-3">
                    <p className="text-sm text-white/60 flex items-center gap-2">
                      <Zap className="h-4 w-4 text-white/40" />
                      Practice with the AI-powered simulator
                    </p>
                    <button onClick={handleSimulator}
                      className="flex-shrink-0 flex items-center gap-2 bg-white/15 hover:bg-white/25
                        backdrop-blur text-white font-semibold text-sm px-4 py-2 rounded-xl transition-all border border-white/20">
                      <Cpu className="h-4 w-4" />
                      Try {sector.name.split(' ')[0]} Simulator
                    </button>
                  </div>
                </div>

                {/* Info grid */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <h3 className="font-semibold text-slate-900 text-sm mb-4 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-slate-400" /> Sector Details
                  </h3>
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

                {/* Recent exams preview */}
                {sectorExams.length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-slate-900 text-sm">Recent Exams</h3>
                      <button className="text-xs text-blue-600 hover:underline flex items-center gap-0.5">
                        View all <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="space-y-2">
                      {sectorExams.slice(0, 3).map(se => (
                        <div key={se.id}
                          onClick={() => handleStartExam(se.examId)}
                          className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-blue-50
                            hover:border-blue-200 border border-transparent cursor-pointer transition-all group">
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
                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-blue-500 transition-colors flex-shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT — Actions + Status */}
              <div className="space-y-4">

                {/* Simulator CTA card */}
                <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-5 text-white shadow-lg shadow-violet-200">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center mb-3">
                    <Cpu className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="font-bold text-base mb-1">Try the Simulator</h3>
                  <p className="text-white/70 text-xs leading-relaxed mb-4">
                    AI-powered exam simulation for {sector.name}. Practice until you're confident.
                  </p>
                  <button onClick={handleSimulator}
                    className="w-full flex items-center justify-center gap-2 bg-white text-violet-700
                      font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-violet-50 transition-colors">
                    <Zap className="h-4 w-4" />
                    Try {sector.name.split(' ')[0]} Simulator
                  </button>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Actions</h3>
                  <div className="space-y-2">
                    {!subscribed && (
                      <button onClick={handleSubscription} disabled={subscriptionLoading}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm text-white
                          transition-colors disabled:opacity-60 shadow-sm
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
                        border border-red-200 text-red-600 rounded-xl font-medium text-sm transition-colors">
                      <Flag className="h-4 w-4" /> Report Issue
                    </button>
                  </div>
                </div>

                {/* Subscription status */}
                <div className={`rounded-2xl border p-4
                  ${subscribed
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    {subscribed
                      ? <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      : <Lock className="h-4 w-4 text-slate-400" />}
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
          <TabsContent value="exams">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900">Available Exams</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{sectorExams.length} exam{sectorExams.length !== 1 ? 's' : ''} in this sector</p>
                </div>
                {isSystemUser && (
                  <button onClick={() => setIsAddExamModalOpen(true)}
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white
                      text-xs font-semibold px-3 py-2 rounded-xl transition-colors shadow-sm">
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
                <div>
                  <h3 className="font-bold text-slate-900">Recent Activity</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Live activity feed for this sector</p>
                </div>
                {activities?.meta && activities.meta.totalPages > 1 && (
                  <span className="text-xs text-slate-400 mono bg-slate-100 px-2 py-1 rounded-lg">
                    {activities.meta.page}/{activities.meta.totalPages}
                  </span>
                )}
              </div>

              {!subscribed && sector?.isRestricted ? (
                <div className="flex flex-col items-center py-16 px-6 text-center">
                  <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                    <Lock className="h-7 w-7 text-slate-300" />
                  </div>
                  <p className="font-bold text-slate-700 mb-1">Activities Locked</p>
                  <p className="text-sm text-slate-400 mb-5 max-w-xs">Subscribe to see live exam activity from participants in this sector.</p>
                  <button onClick={handleSubscription}
                    className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm">
                    Subscribe to unlock
                  </button>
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
                        className="text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-30 transition-colors">
                        ← Previous
                      </button>
                      <span className="text-xs text-slate-400 mono">{activitiesPage} / {activities.meta.totalPages}</span>
                      <button onClick={() => fetchActivities(activitiesPage + 1)} disabled={activitiesPage === activities.meta.totalPages}
                        className="text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-30 transition-colors">
                        Next →
                      </button>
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
          <TabsContent value="analytics">
            {!subscribed && sector?.isRestricted ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex flex-col items-center py-16 px-6 text-center">
                  <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                    <BarChart3 className="h-7 w-7 text-slate-300" />
                  </div>
                  <p className="font-bold text-slate-700 mb-1">Analytics Locked</p>
                  <p className="text-sm text-slate-400 mb-5 max-w-xs">Subscribe to access detailed performance analytics and insights.</p>
                  <button onClick={handleSubscription}
                    className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm">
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
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-14 text-center">
                <BarChart3 className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                <p className="font-semibold text-slate-500 text-sm">No analytics data yet</p>
                <p className="text-xs text-slate-400 mt-1">Data appears once exams are attempted</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Exam Modal */}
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