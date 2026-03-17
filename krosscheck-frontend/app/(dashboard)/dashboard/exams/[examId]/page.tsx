'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/ui/use-toast';
import { examsService } from '@/lib/services/exams.service';
import { attemptsServiceFix as attemptsService } from '@/lib/services/attempts.service.fix';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Loader2, Edit, Play, History, Clock, Target, Repeat, FileText,
  Calendar, User, Award, AlertCircle, CheckCircle2, XCircle, Eye,
  Share2, ChevronLeft, MoreVertical, Copy, Archive, Pencil, Trash2,
  Globe, BookOpen, Brain, TrendingUp, UsersRound, FileCheck,
  GraduationCap, Zap, Timer, Trophy, BarChart3, Sparkles,
  Settings, Lock, ChevronRight, Flame
} from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// ── Small reusable bits ───────────────────────────────────────────
function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | number; sub?: string;
  icon: any; color: 'blue' | 'emerald' | 'purple' | 'amber' | 'red';
}) {
  const bg: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600', emerald: 'bg-emerald-50 text-emerald-600',
    purple: 'bg-purple-50 text-purple-600', amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mono mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${bg[color]}`}>
        <Icon className="h-4.5 w-4.5" />
      </div>
    </div>
  );
}

function AttemptRow({ attempt, examId, router }: { attempt: any; examId: string; router: any }) {
  const passed = attempt.result?.passed;
  const pct = attempt.result?.percentage;
  return (
    <button
      onClick={() => router.push(`/dashboard/exams/${examId}/attempts/${attempt.id}`)}
      className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all text-left group"
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
        ${attempt.status === 'IN_PROGRESS' ? 'bg-amber-100' : passed ? 'bg-emerald-100' : attempt.status === 'COMPLETED' ? 'bg-red-100' : 'bg-slate-100'}`}>
        {attempt.status === 'COMPLETED'
          ? passed ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-red-500" />
          : attempt.status === 'IN_PROGRESS'
            ? <Flame className="h-4 w-4 text-amber-600 animate-pulse" />
            : <AlertCircle className="h-4 w-4 text-slate-400" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900">
          {new Date(attempt.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
        <p className="text-xs text-slate-400">
          {attempt.status === 'COMPLETED' && pct !== undefined
            ? `Score: ${pct.toFixed(1)}%`
            : attempt.status.replace('_', ' ').toLowerCase()}
        </p>
      </div>
      {pct !== undefined && (
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0
          ${passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
          {pct.toFixed(0)}%
        </span>
      )}
      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-blue-400 transition-colors flex-shrink-0" />
    </button>
  );
}

// ── Main page ─────────────────────────────────────────────────────
export default function ExamDetailPage() {
  const params = useParams();
  const examId = params.examId as string;
  const router = useRouter();
  const { user, org: activeOrg } = useAuth();
  const { toast } = useToast();

  const [exam, setExam] = useState<any>(null);
  const [recentAttempts, setRecentAttempts] = useState<any[]>([]);
  const [userAttempts, setUserAttempts] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const canEdit = user?.roles?.some((r: any) => r.permissions?.includes('EXAM_UPDATE'));
  const canViewAll = user?.roles?.some((r: any) => r.permissions?.includes('ATTEMPT_READ_ALL'));
  const canStart = user?.roles?.some((r: any) => r.permissions?.includes('ATTEMPT_CREATE'));

  useEffect(() => { loadExamData(); }, [examId, user?.id]);

  const loadExamData = async () => {
    try {
      setLoading(true);
      const [examData, attemptsData] = await Promise.all([
        examsService.safeGetOne(examId, activeOrg?.id),
        attemptsService.listAttempts(examId, activeOrg?.id, canViewAll),
      ]);
      setExam(examData);
      setRecentAttempts(attemptsData.slice(0, 5));
      const mine = attemptsData.filter((a: any) => a.userId === user?.id);
      setUserAttempts(mine);

      if (attemptsData.length > 0) {
        const completed = attemptsData.filter((a: any) => a.status === 'COMPLETED');
        const scores = completed.map((a: any) => a.result?.percentage || 0);
        setAnalytics({
          totalAttempts: attemptsData.length,
          completedAttempts: completed.length,
          averageScore: scores.length ? scores.reduce((a: number, b: number) => a + b, 0) / scores.length : 0,
          passRate: completed.length
            ? (completed.filter((a: any) => a.result?.passed).length / completed.length) * 100 : 0,
          completionRate: (completed.length / attemptsData.length) * 100,
        });
      }
    } catch (error: any) {
      toast({ title: "Error loading exam", description: error.response?.data?.message || 'Failed to load exam', variant: "destructive" });
      router.push('/dashboard/exams');
    } finally {
      setLoading(false);
    }
  };

  const handleStartExam = async () => {
    if (!exam) return;
    const maxed = exam.maxAttempts && userAttempts.length >= exam.maxAttempts;
    if (maxed) return toast({ title: "Maximum attempts reached", variant: "destructive" });

    const live = userAttempts.find((a: any) => a.status === 'IN_PROGRESS');
    if (live) {
      if (confirm('You have an attempt in progress. Continue?'))
        router.push(`/dashboard/exams/${examId}/attempt/${live.id}`);
      return;
    }

    setStarting(true);
    try {
      // This returns StartAttemptResponse
      const response = await attemptsService.startAttempt(examId, activeOrg?.id);

      // ✅ FIX: Only use response.attempt.id - no fallback needed
      const attemptId = response.attempt?.id;

      if (!attemptId) {
        console.error('❌ No attempt ID in response:', response);
        throw new Error('Could not get attempt ID from response');
      }

      router.push(`/dashboard/exams/${examId}/attempt/${attemptId}`);
    } catch (error: any) {
      toast({
        title: "Error starting exam",
        description: error.response?.data?.message || 'Failed to start',
        variant: "destructive"
      });
    } finally {
      setStarting(false);
    }
  };
  const handleArchive = async () => {
    if (!confirm('Archive this exam?') || !activeOrg?.id) return;
    try {
      await examsService.update(examId, activeOrg.id, { status: 'ARCHIVED' });
      toast({ title: "Exam archived" });
      loadExamData();
    } catch (error: any) {
      toast({ title: "Error", description: error.response?.data?.message, variant: "destructive" });
    }
  };

  // ── Loading ────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative w-14 h-14 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-slate-200" />
            <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin" />
          </div>
          <p className="text-slate-500 text-sm font-medium">Loading exam…</p>
        </div>
      </div>
    );
  }

  if (!exam) return null;

  const userBest = userAttempts
    .filter((a: any) => a.status === 'COMPLETED')
    .sort((a: any, b: any) => (b.result?.percentage || 0) - (a.result?.percentage || 0))[0];

  const remainingAttempts = exam.maxAttempts ? exam.maxAttempts - userAttempts.length : Infinity;
  const hasAttemptsLeft = remainingAttempts > 0;
  const liveAttempt = userAttempts.find((a: any) => a.status === 'IN_PROGRESS');

  const statusStyle: Record<string, string> = {
    PUBLISHED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    DRAFT: 'bg-amber-100 text-amber-700 border-amber-200',
    ARCHIVED: 'bg-slate-100 text-slate-500 border-slate-200',
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        body { font-family: 'DM Sans', sans-serif; }
        .mono { font-family: 'DM Mono', monospace; }
        .card-hover { transition: all 0.15s ease; }
        .card-hover:hover { transform: translateY(-1px); box-shadow: 0 4px 20px rgba(0,0,0,0.07); }
      `}</style>

      {/* ── Sticky Header ── */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/exams')}
              className="text-slate-500 flex-shrink-0">
              <ChevronLeft className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Exams</span>
            </Button>
            <div className="h-4 w-px bg-slate-200 flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="font-semibold text-slate-900 text-sm sm:text-base truncate">{exam.title}</h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${statusStyle[exam.status] || statusStyle.DRAFT}`}>
                  {exam.status}
                </span>
                {exam.isPublic && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1">
                    <Globe className="h-3 w-3" />Public
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {canEdit && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => router.push(`/dashboard/exams/${examId}/edit`)}>
                    <Edit className="h-4 w-4 mr-2" /> Edit Exam
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push(`/dashboard/exams/exam-question/${examId}`)}>
                    <FileText className="h-4 w-4 mr-2" /> Manage Questions
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/dashboard/exams/${examId}`); toast({ title: "Link copied" }); }}>
                    <Copy className="h-4 w-4 mr-2" /> Copy Link
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {exam.status !== 'ARCHIVED' && (
                    <DropdownMenuItem onClick={handleArchive} className="text-amber-600">
                      <Archive className="h-4 w-4 mr-2" /> Archive
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {canStart && exam.status === 'PUBLISHED' && hasAttemptsLeft && (
              <Button onClick={handleStartExam} disabled={starting} size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                {starting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                {liveAttempt ? 'Continue' : 'Start'}
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">

        {/* ── Hero banner ── */}
        <div className={`rounded-2xl overflow-hidden text-white shadow-lg
          ${exam.status === 'PUBLISHED'
            ? 'bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800'
            : exam.status === 'ARCHIVED'
              ? 'bg-gradient-to-br from-slate-500 to-slate-700'
              : 'bg-gradient-to-br from-amber-500 to-orange-600'}`}>
          <div className="px-5 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold leading-snug">{exam.title}</h2>
                {exam.description && (
                  <div
                    className="text-sm opacity-80 line-clamp-2 [&_*]:text-white"
                    dangerouslySetInnerHTML={{ __html: exam.description }}
                  />
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs opacity-75">
                  {exam.duration && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{exam.duration} min</span>}
                  {exam.passingScore && <span className="flex items-center gap-1"><Target className="h-3 w-3" />Pass: {exam.passingScore}%</span>}
                  {exam.questions?.length > 0 && <span className="flex items-center gap-1"><FileText className="h-3 w-3" />{exam.questions.length} questions</span>}
                  {exam.maxAttempts && <span className="flex items-center gap-1"><Repeat className="h-3 w-3" />{exam.maxAttempts} attempts</span>}
                </div>
              </div>

              {/* CTA */}
              <div className="flex-shrink-0 space-y-2">
                {canStart && exam.status === 'PUBLISHED' && hasAttemptsLeft && (
                  <button onClick={handleStartExam} disabled={starting}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-semibold px-6 py-2.5 rounded-xl shadow transition-all disabled:opacity-60">
                    {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    {liveAttempt ? 'Continue Exam' : 'Start Exam'}
                  </button>
                )}
                {exam.maxAttempts && (
                  <p className="text-center text-xs opacity-70">
                    {userAttempts.length}/{exam.maxAttempts} attempts used
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Stat cards — 2×2 mobile, 4 desktop ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Duration" value={exam.duration ? `${exam.duration}m` : '∞'} sub="time limit" icon={Clock} color="blue" />
          <StatCard label="Pass Score" value={`${exam.passingScore || 0}%`} sub="required" icon={Target} color="emerald" />
          <StatCard label="Max Attempts" value={exam.maxAttempts || '∞'} sub="allowed" icon={Repeat} color="purple" />
          <StatCard label="Your Attempts" value={userAttempts.length}
            sub={exam.maxAttempts ? `${remainingAttempts > 0 ? remainingAttempts : 0} remaining` : 'unlimited'}
            icon={GraduationCap} color={hasAttemptsLeft ? 'amber' : 'red'} />
        </div>

        {/* ── Main Tabs ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white border border-slate-200 rounded-xl p-1 shadow-sm w-full grid grid-cols-3 sm:grid-cols-4">
            {[
              { value: 'overview', label: 'Overview', icon: Sparkles },
              { value: 'questions', label: `Questions${exam.questions?.length ? ` (${exam.questions.length})` : ''}`, icon: BookOpen },
              { value: 'attempts', label: 'Attempts', icon: History },
              ...(canViewAll || canEdit ? [{ value: 'analytics', label: 'Analytics', icon: BarChart3 }] : []),
            ].map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value}
                className="rounded-lg flex items-center justify-center gap-1.5 text-xs sm:text-sm
                  data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
                <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="hidden xs:inline truncate">{label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ─── OVERVIEW ─── */}
          <TabsContent value="overview" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

              {/* Left: Your progress + info */}
              <div className="lg:col-span-2 space-y-4">

                {/* Your best score */}
                {userBest && (
                  <div className={`rounded-xl p-5 border-2 ${userBest.result?.passed ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Trophy className={`h-5 w-5 ${userBest.result?.passed ? 'text-emerald-600' : 'text-red-500'}`} />
                        <span className="font-semibold text-slate-900">Your Best Score</span>
                      </div>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${userBest.result?.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                        {userBest.result?.passed ? '✓ Passed' : '✗ Failed'}
                      </span>
                    </div>
                    <div className="flex items-end gap-3 mb-3">
                      <span className="text-4xl font-bold mono text-slate-900">{userBest.result?.percentage.toFixed(1)}%</span>
                      <span className="text-sm text-slate-500 pb-1">
                        on {new Date(userBest.startedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="h-2 bg-white/60 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${userBest.result?.passed ? 'bg-emerald-500' : 'bg-red-500'}`}
                        style={{ width: `${userBest.result?.percentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-1 text-xs text-slate-500">
                      <span>0%</span>
                      <span className="text-amber-600">Pass: {exam.passingScore}%</span>
                      <span>100%</span>
                    </div>
                  </div>
                )}

                {/* No attempts yet */}
                {canStart && userAttempts.length === 0 && exam.status === 'PUBLISHED' && (
                  <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center">
                    <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <Zap className="h-7 w-7 text-blue-500" />
                    </div>
                    <h3 className="font-semibold text-slate-900 mb-1">Ready to begin?</h3>
                    <p className="text-sm text-slate-500 mb-4">You haven't attempted this exam yet. Start when you're ready.</p>
                    <button onClick={handleStartExam} disabled={starting}
                      className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors">
                      {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      Start Exam
                    </button>
                  </div>
                )}

                {/* Recent your attempts */}
                {userAttempts.length > 0 && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                        <History className="h-4 w-4 text-slate-500" /> Your Attempts
                      </h3>
                      <button onClick={() => setActiveTab('attempts')}
                        className="text-xs text-blue-600 hover:underline">View all</button>
                    </div>
                    <div className="space-y-2">
                      {userAttempts.slice(0, 3).map((a: any) => (
                        <AttemptRow key={a.id} attempt={a} examId={examId} router={router} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Exam info */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Brain className="h-4 w-4 text-slate-500" /> Exam Details
                  </h3>
                  <div className="grid grid-cols-2 gap-y-3 text-sm">
                    {[
                      { label: 'Created', value: new Date(exam.createdAt).toLocaleDateString() },
                      { label: 'Updated', value: new Date(exam.updatedAt).toLocaleDateString() },
                      { label: 'Questions', value: exam.questions?.length || 0 },
                      { label: 'Visibility', value: exam.isPublic ? 'Public' : 'Private' },
                      { label: 'Total Points', value: exam.questions?.reduce((s: number, q: any) => s + (q.points || 1), 0) || 0 },
                      { label: 'Exam ID', value: exam.id.slice(0, 8) + '…' },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <p className="text-xs text-slate-400 uppercase tracking-wide">{label}</p>
                        <p className="font-medium text-slate-800 mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Quick actions + admin analytics */}
              <div className="space-y-4">
                {/* Quick actions */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
                  <h3 className="font-semibold text-slate-900 mb-3 text-sm uppercase tracking-wide text-slate-500">Actions</h3>

                  {canStart && exam.status === 'PUBLISHED' && hasAttemptsLeft && (
                    <button onClick={handleStartExam} disabled={starting}
                      className="w-full flex items-center gap-3 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-colors">
                      {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      {liveAttempt ? 'Continue Exam' : 'Start Exam'}
                    </button>
                  )}

                  {canViewAll && (
                    <button onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}
                      className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium text-sm transition-colors border border-slate-200">
                      <UsersRound className="h-4 w-4" /> All Attempts ({recentAttempts.length})
                    </button>
                  )}

                  {canEdit && (
                    <>
                      <button onClick={() => router.push(`/dashboard/exams/${examId}/edit`)}
                        className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium text-sm transition-colors border border-slate-200">
                        <Edit className="h-4 w-4" /> Edit Exam
                      </button>
                      <button onClick={() => router.push(`/dashboard/exams/exam-question/${examId}`)}
                        className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium text-sm transition-colors border border-slate-200">
                        <BookOpen className="h-4 w-4" /> Manage Questions
                      </button>
                    </>
                  )}

                  <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/dashboard/exams/${examId}`); toast({ title: "Link copied" }); }}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium text-sm transition-colors border border-slate-200">
                    <Share2 className="h-4 w-4" /> Share Exam
                  </button>
                </div>

                {/* Mini analytics (admin only) */}
                {analytics && (canViewAll || canEdit) && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">Performance</h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Total Attempts', value: analytics.totalAttempts },
                        { label: 'Completion Rate', value: `${analytics.completionRate.toFixed(1)}%` },
                        { label: 'Average Score', value: `${analytics.averageScore.toFixed(1)}%` },
                        { label: 'Pass Rate', value: `${analytics.passRate.toFixed(1)}%` },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex justify-between items-center text-sm">
                          <span className="text-slate-500">{label}</span>
                          <span className="font-bold text-slate-900 mono">{value}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100">
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs text-slate-400 mb-1">
                          <span>Pass rate</span><span>{analytics.passRate.toFixed(0)}%</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${analytics.passRate}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ─── QUESTIONS ─── */}
          <TabsContent value="questions" className="mt-4">
            {(!exam.questions || exam.questions.length === 0) ? (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center">
                <FileText className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                <p className="font-semibold text-slate-700">No questions yet</p>
                {canEdit && (
                  <button onClick={() => router.push(`/dashboard/exams/exam-question/${examId}`)}
                    className="mt-4 inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                    <Pencil className="h-4 w-4" /> Add Questions
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {canEdit && (
                  <div className="flex justify-end">
                    <button onClick={() => router.push(`/dashboard/exams/exam-question/${examId}`)}
                      className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                      <Edit className="h-4 w-4" /> Edit Questions
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {exam.questions.map((eq: any, i: number) => (
                    <div key={eq.id} className="card-hover bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                            {i + 1}
                          </div>
                          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                            {eq.question?.type?.replace('_', ' ') || 'MCQ'}
                          </span>
                        </div>
                        <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-semibold flex-shrink-0">
                          {eq.points || 1}pt
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 line-clamp-2 font-medium">
                        {eq.question?.text?.replace(/<[^>]*>/g, '') || 'Question text'}
                      </p>
                      {eq.question?.difficulty && (
                        <span className={`mt-2 inline-block text-xs px-2 py-0.5 rounded-full font-medium
                          ${eq.question.difficulty === 'EASY' ? 'bg-emerald-100 text-emerald-700'
                            : eq.question.difficulty === 'MEDIUM' ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-600'}`}>
                          {eq.question.difficulty}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* ─── ATTEMPTS ─── */}
          <TabsContent value="attempts" className="mt-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">
                  {canViewAll ? 'All Attempts' : 'Your Attempts'}
                </h3>
                {canViewAll && (
                  <button onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}
                    className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                    Full view <ChevronRight className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="p-4 space-y-2">
                {(canViewAll ? recentAttempts : userAttempts).length === 0 ? (
                  <div className="text-center py-8 text-slate-400">
                    <History className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No attempts yet</p>
                  </div>
                ) : (
                  (canViewAll ? recentAttempts : userAttempts).map((a: any) => (
                    <AttemptRow key={a.id} attempt={a} examId={examId} router={router} />
                  ))
                )}
              </div>
            </div>
          </TabsContent>

          {/* ─── ANALYTICS ─── */}
          {(canViewAll || canEdit) && (
            <TabsContent value="analytics" className="mt-4 space-y-4">
              {!analytics ? (
                <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
                  <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No data yet — analytics appear once attempts are made</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <StatCard label="Total Attempts" value={analytics.totalAttempts} icon={BarChart3} color="blue" />
                    <StatCard label="Completed" value={analytics.completedAttempts} icon={CheckCircle2} color="emerald" />
                    <StatCard label="Avg Score" value={`${analytics.averageScore.toFixed(1)}%`} icon={Target} color="purple" />
                    <StatCard label="Pass Rate" value={`${analytics.passRate.toFixed(1)}%`} icon={TrendingUp} color="amber" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                      <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-slate-500" /> Score Distribution
                      </h3>
                      {[
                        { label: 'Average Score', value: analytics.averageScore, color: 'blue' },
                        { label: 'Pass Rate', value: analytics.passRate, color: 'emerald' },
                        { label: 'Completion Rate', value: analytics.completionRate, color: 'purple' },
                      ].map(({ label, value, color }) => (
                        <div key={label} className="mb-3">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-600">{label}</span>
                            <span className="font-semibold mono">{value.toFixed(1)}%</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full bg-${color}-500`} style={{ width: `${value}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                      <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                        <UsersRound className="h-4 w-4 text-slate-500" /> Participation
                      </h3>
                      <div className="space-y-3">
                        {[
                          { label: 'Total Attempts', value: analytics.totalAttempts },
                          { label: 'Completed', value: analytics.completedAttempts },
                          { label: 'In Progress', value: recentAttempts.filter((a: any) => a.status === 'IN_PROGRESS').length },
                          { label: 'Abandoned', value: analytics.totalAttempts - analytics.completedAttempts - recentAttempts.filter((a: any) => a.status === 'IN_PROGRESS').length },
                        ].map(({ label, value }) => (
                          <div key={label} className="flex justify-between text-sm">
                            <span className="text-slate-500">{label}</span>
                            <span className="font-bold mono text-slate-900">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}