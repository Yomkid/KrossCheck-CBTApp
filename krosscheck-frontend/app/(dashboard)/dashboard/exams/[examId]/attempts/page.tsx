'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Search, RefreshCw, Eye, Play, Clock, CheckCircle, XCircle,
  AlertTriangle, User, BarChart3, Trophy, Medal, Crown,
  ChevronLeft, Timer, Target, TrendingUp, Flame, Filter
} from 'lucide-react';
import apiClient from '@/lib/api/client';

interface SimpleExamAttempt {
  id: string;
  examId: string;
  userId: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  startedAt: string;
  completedAt?: string;
  user?: { id: string; firstName: string; lastName: string; email: string };
  result?: { id: string; score: number; percentage: number; passed: boolean };
  exam?: { id: string; title: string; duration?: number; passingScore?: number; maxAttempts?: number };
}

interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  email?: string;
  percentage: number;
  passed: boolean;
  completedAt: string;
  attemptId: string;
}

function RankIcon({ rank }: { rank: number }) {
  if (rank === 1) return <Crown className="h-4 w-4 text-yellow-500" />;
  if (rank === 2) return <Medal className="h-4 w-4 text-slate-400" />;
  if (rank === 3) return <Medal className="h-4 w-4 text-amber-600" />;
  return <span className="text-sm font-bold text-slate-400 mono w-4 text-center">{rank}</span>;
}

function ScorePill({ percentage, passed }: { percentage: number; passed: boolean }) {
  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold
      ${passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
      {passed ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
      {percentage.toFixed(1)}%
    </div>
  );
}

function StatusBadge({ status, result }: { status: string; result?: any }) {
  if (status === 'COMPLETED' && result) {
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold
        ${result.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
        {result.passed ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
        {result.passed ? 'Passed' : 'Failed'}
      </span>
    );
  }
  if (status === 'IN_PROGRESS') return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
      <Flame className="h-3 w-3" /> Live
    </span>
  );
  if (status === 'ABANDONED') return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
      <XCircle className="h-3 w-3" /> Abandoned
    </span>
  );
  return <span className="text-xs text-slate-400">{status}</span>;
}

export default function ExamAttemptsPage() {
  const params = useParams();
  const examId = params.examId as string;
  const routeOrgId = params.orgId as string;
  const { org: activeOrg, user } = useAuth();
  const { toast } = useToast();

  const orgId = routeOrgId || activeOrg?.id;

  // Determine if user is admin/org member
  const isAdmin = !!(user?.roles?.length || activeOrg?.id);

  const [attempts, setAttempts] = useState<SimpleExamAttempt[]>([]);
  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startingAttempt, setStartingAttempt] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewAsAdmin, setViewAsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState('attempts');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  useEffect(() => {
    if (user?.id) loadData();
  }, [user?.id, examId, viewAsAdmin]);

  // Auto-refresh leaderboard every 30s
  useEffect(() => {
    if (activeTab !== 'leaderboard') return;
    const interval = setInterval(() => {
      loadData(true);
      setLastRefresh(new Date());
    }, 30000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const buildLeaderboard = (attemptsData: SimpleExamAttempt[]): LeaderboardEntry[] => {
    const completed = attemptsData
      .filter(a => a.status === 'COMPLETED' && a.result)
      .sort((a, b) => (b.result?.percentage || 0) - (a.result?.percentage || 0));

    // Best attempt per user
    const seen = new Set<string>();
    const unique = completed.filter(a => {
      if (seen.has(a.userId)) return false;
      seen.add(a.userId);
      return true;
    });

    return unique.map((a, i) => ({
      rank: i + 1,
      userId: a.userId,
      name: a.user ? `${a.user.firstName} ${a.user.lastName}`.trim() : `User ${a.userId.slice(0, 6)}…`,
      email: a.user?.email,
      percentage: a.result?.percentage || 0,
      passed: a.result?.passed || false,
      completedAt: a.completedAt || a.startedAt,
      attemptId: a.id,
    }));
  };

  const loadData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      let attemptsData: SimpleExamAttempt[] = [];

      // Try org route first if admin, else public route
      try {
        if (orgId && (viewAsAdmin || isAdmin)) {
          const res = await apiClient.get(`/orgs/${orgId}/exams/${examId}/attempts`, {
            params: { admin: viewAsAdmin }
          });
          attemptsData = res.data;
        } else {
          const res = await apiClient.get(`/exams/${examId}/attempts`);
          attemptsData = res.data;
        }
      } catch {
        const res = await apiClient.get(`/exams/${examId}/attempts`);
        attemptsData = res.data;
      }

      setAttempts(attemptsData);
      setLeaderboard(buildLeaderboard(attemptsData));

      // Load exam details
      try {
        if (orgId) {
          const res = await apiClient.get(`/orgs/${orgId}/exams/${examId}`);
          setExam(res.data);
        } else {
          const res = await apiClient.get(`/exams/${examId}`);
          setExam(res.data);
        }
      } catch {
        if (attemptsData[0]?.exam) setExam(attemptsData[0].exam);
        else setExam({ id: examId, title: 'Exam' });
      }
    } catch (error: any) {
      if (!silent) toast({
        title: "Error loading attempts",
        description: error.response?.data?.message || 'Failed to load attempts',
        variant: "destructive"
      });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // const handleStartAttempt = async () => {
  //   try {
  //     setStartingAttempt(true);
  //     let newAttempt;
  //     try {
  //       const res = await apiClient.post(`/exams/${examId}/attempts`);
  //       newAttempt = res.data;
  //     } catch {
  //       const res = await apiClient.post(`/orgs/${orgId}/exams/${examId}/attempts`);
  //       newAttempt = res.data;
  //     }
  //     toast({ title: "Attempt started", description: "Good luck!" });
  //     window.location.href = `/dashboard/exams/${examId}/attempt/${newAttempt.id}`;
  //   } catch (error: any) {
  //     toast({
  //       title: "Failed to start",
  //       description: error.response?.data?.message || 'Please try again',
  //       variant: "destructive"
  //     });
  //   } finally {
  //     setStartingAttempt(false);
  //   }
  // };

  const handleStartAttempt = async () => {
    try {
      setStartingAttempt(true);
      let response;
      try {
        const res = await apiClient.post(`/exams/${examId}/attempts`);
        response = res.data;
      } catch {
        const res = await apiClient.post(`/orgs/${orgId}/exams/${examId}/attempts`);
        response = res.data;
      }

      // The response contains { attempt, exam, questions, meta }
      const attemptId = response.attempt?.id || response.id; // Fallback for backward compatibility

      if (!attemptId) {
        console.error('❌ No attempt ID in response:', response);
        throw new Error('Failed to get attempt ID from response');
      }

      toast({ title: "Attempt started", description: "Good luck!" });
      window.location.href = `/dashboard/exams/${examId}/attempt/${attemptId}`;
    } catch (error: any) {
      toast({
        title: "Failed to start",
        description: error.response?.data?.message || 'Please try again',
        variant: "destructive"
      });
    } finally {
      setStartingAttempt(false);
    }
  };

  const getTimeRemaining = (attempt: SimpleExamAttempt) => {
    const duration = attempt.exam?.duration || exam?.duration;
    if (!duration || !attempt.startedAt) return null;
    const end = new Date(new Date(attempt.startedAt).getTime() + duration * 60000);
    const remaining = end.getTime() - Date.now();
    if (remaining <= 0) return 'Expired';
    return `${Math.floor(remaining / 60000)}m left`;
  };

  const getUserName = (attempt: SimpleExamAttempt) => {
    if (attempt.user) return `${attempt.user.firstName} ${attempt.user.lastName}`.trim();
    return `User ${attempt.userId.slice(0, 8)}…`;
  };

  const filteredAttempts = attempts.filter(a => {
    const name = getUserName(a).toLowerCase();
    const matchSearch = name.includes(searchTerm.toLowerCase()) ||
      a.status.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.user?.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: attempts.length,
    completed: attempts.filter(a => a.status === 'COMPLETED').length,
    inProgress: attempts.filter(a => a.status === 'IN_PROGRESS').length,
    passed: attempts.filter(a => a.result?.passed).length,
    avgScore: (() => {
      const scored = attempts.filter(a => a.result?.percentage !== undefined);
      return scored.length ? scored.reduce((s, a) => s + (a.result?.percentage || 0), 0) / scored.length : 0;
    })(),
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
          <p className="text-slate-500 text-sm font-medium">Loading attempts…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        body { font-family: 'DM Sans', sans-serif; }
        .mono { font-family: 'DM Mono', monospace; }
        .card-hover { transition: all 0.15s ease; }
        .card-hover:hover { transform: translateY(-1px); box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
        .leaderboard-row { transition: background 0.1s; }
        .leaderboard-row:hover { background: rgba(59,130,246,0.04); }
        @keyframes pulse-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.6;transform:scale(0.85)} }
        .live-dot { animation: pulse-dot 1.5s ease-in-out infinite; }
      `}</style>

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" asChild className="text-slate-500 flex-shrink-0">
              <Link href={`/dashboard/exams`}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                <span className="hidden sm:inline">Exams</span>
              </Link>
            </Button>
            <div className="h-4 w-px bg-slate-200 flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="font-semibold text-slate-900 text-sm sm:text-base truncate">
                {exam?.title || 'Exam Attempts'}
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">
                {exam?.duration && `${exam.duration}min · `}
                {exam?.passingScore && `Pass: ${exam.passingScore}%`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Live indicator */}
            {stats.inProgress > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
                <div className="live-dot w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-xs font-semibold text-amber-700">{stats.inProgress} live</span>
              </div>
            )}
            <Button size="sm" variant="outline" onClick={() => loadData()} className="gap-1.5 text-xs">
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            {!viewAsAdmin && (
              <Button size="sm" onClick={handleStartAttempt} disabled={startingAttempt}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 text-xs">
                <Play className="h-3.5 w-3.5" />
                {startingAttempt ? 'Starting…' : 'Start Attempt'}
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">

        {/* ── Admin toggle — only shown to admins ── */}
        {isAdmin && (
          <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${viewAsAdmin ? 'bg-blue-100' : 'bg-slate-100'}`}>
                <User className={`h-4 w-4 ${viewAsAdmin ? 'text-blue-600' : 'text-slate-400'}`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {viewAsAdmin ? 'Admin view — all participants' : 'Personal view — your attempts'}
                </p>
                <p className="text-xs text-slate-400">
                  {viewAsAdmin ? `Showing all ${attempts.length} attempts` : 'Only your own attempts shown'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setViewAsAdmin(v => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none
                ${viewAsAdmin ? 'bg-blue-600' : 'bg-slate-200'}`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200
                ${viewAsAdmin ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        )}

        {/* ── Stat Cards — 2×2 on mobile, 4 row on desktop ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Attempts', value: stats.total, icon: BarChart3, color: 'blue', sub: 'all time' },
            { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'emerald', sub: `${stats.passed} passed` },
            { label: 'Live Now', value: stats.inProgress, icon: Flame, color: 'amber', sub: 'in progress' },
            { label: 'Avg Score', value: `${stats.avgScore.toFixed(1)}%`, icon: Target, color: 'purple', sub: 'of completed' },
          ].map(({ label, value, icon: Icon, color, sub }) => (
            <div key={label} className={`card-hover bg-white rounded-xl border border-slate-200 shadow-sm p-4`}>
              <div className={`w-8 h-8 rounded-lg bg-${color}-100 flex items-center justify-center mb-3`}>
                <Icon className={`h-4 w-4 text-${color}-600`} />
              </div>
              <div className="mono text-2xl font-bold text-slate-900">{value}</div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">{label}</div>
              <div className="text-xs text-slate-400">{sub}</div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white border border-slate-200 rounded-xl p-1 shadow-sm w-full grid grid-cols-2">
            <TabsTrigger value="attempts"
              className="rounded-lg flex items-center gap-1.5 text-sm data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
              <BarChart3 className="h-3.5 w-3.5" /> Attempts
            </TabsTrigger>
            <TabsTrigger value="leaderboard"
              className="rounded-lg flex items-center gap-1.5 text-sm data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
              <Trophy className="h-3.5 w-3.5" /> Leaderboard
            </TabsTrigger>
          </TabsList>

          {/* ─── ATTEMPTS TAB ─── */}
          <TabsContent value="attempts" className="mt-4 space-y-3">

            {/* Search + Filter bar */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder={viewAsAdmin ? 'Search by name, email or status…' : 'Search attempts…'}
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-10 bg-white border-slate-200 text-sm h-9"
                />
              </div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="h-9 border border-slate-200 rounded-lg bg-white text-sm px-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All</option>
                <option value="IN_PROGRESS">Live</option>
                <option value="COMPLETED">Completed</option>
                <option value="ABANDONED">Abandoned</option>
              </select>
            </div>

            {filteredAttempts.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                <BarChart3 className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">No attempts found</p>
                <p className="text-xs text-slate-400 mt-1">Try adjusting your search or filter</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredAttempts.map((attempt, i) => {
                  const name = getUserName(attempt);
                  const timeLeft = attempt.status === 'IN_PROGRESS' ? getTimeRemaining(attempt) : null;
                  const duration = attempt.completedAt
                    ? Math.round((new Date(attempt.completedAt).getTime() - new Date(attempt.startedAt).getTime()) / 60000)
                    : null;

                  return (
                    <div key={attempt.id}
                      className="card-hover bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                      <div className="flex items-start justify-between gap-3">

                        {/* Left: user + meta */}
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          {/* Avatar */}
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0
                            ${attempt.status === 'IN_PROGRESS' ? 'bg-amber-100 text-amber-700' :
                              attempt.result?.passed ? 'bg-emerald-100 text-emerald-700' :
                                attempt.status === 'COMPLETED' ? 'bg-red-100 text-red-600' :
                                  'bg-slate-100 text-slate-500'}`}>
                            {name.charAt(0).toUpperCase()}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-slate-900 text-sm">{name}</span>
                              {viewAsAdmin && attempt.user?.email && (
                                <span className="text-xs text-slate-400 hidden sm:inline truncate max-w-[160px]">
                                  {attempt.user.email}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 mt-1 flex-wrap">
                              <StatusBadge status={attempt.status} result={attempt.result} />

                              <span className="text-xs text-slate-400 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {new Date(attempt.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                {' · '}
                                {new Date(attempt.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>

                              {duration && (
                                <span className="text-xs text-slate-400 flex items-center gap-1">
                                  <Timer className="h-3 w-3" />{duration}min
                                </span>
                              )}

                              {timeLeft && (
                                <span className="text-xs text-amber-600 font-semibold flex items-center gap-1">
                                  <div className="live-dot w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                                  {timeLeft}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: score + actions */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {attempt.result && (
                            <ScorePill percentage={attempt.result.percentage} passed={attempt.result.passed} />
                          )}

                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" asChild
                              className="h-8 w-8 p-0 hover:bg-slate-100 rounded-lg">
                              <Link href={`/dashboard/exams/${examId}/attempts/${attempt.id}`}>
                                <Eye className="h-4 w-4 text-slate-500" />
                              </Link>
                            </Button>

                            {attempt.status === 'IN_PROGRESS' && !viewAsAdmin && (
                              <Button variant="ghost" size="sm" asChild
                                className="h-8 w-8 p-0 hover:bg-amber-50 rounded-lg">
                                <Link href={`/dashboard/exams/${examId}/attempt/${attempt.id}`}>
                                  <Play className="h-4 w-4 text-amber-600" />
                                </Link>
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* ─── LEADERBOARD TAB ─── */}
          <TabsContent value="leaderboard" className="mt-4 space-y-4">

            {/* Refresh indicator */}
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Auto-refreshes every 30s · Last updated {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
              <button onClick={() => { loadData(true); setLastRefresh(new Date()); }}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                <RefreshCw className="h-3 w-3" /> Refresh now
              </button>
            </div>

            {/* Top 3 podium */}
            {leaderboard.length >= 3 && (
              <div className="grid grid-cols-3 gap-3">
                {/* 2nd */}
                <div className="card-hover bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-center mt-4">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg font-bold text-slate-600 mx-auto mb-2">
                    {leaderboard[1].name.charAt(0)}
                  </div>
                  <Medal className="h-5 w-5 text-slate-400 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-slate-900 truncate">{leaderboard[1].name.split(' ')[0]}</p>
                  <p className="mono text-sm font-bold text-slate-700 mt-1">{leaderboard[1].percentage.toFixed(1)}%</p>
                </div>

                {/* 1st */}
                <div className="card-hover bg-gradient-to-b from-yellow-50 to-amber-50 rounded-xl border-2 border-yellow-300 shadow-md p-4 text-center -mt-2">
                  <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center text-xl font-bold text-yellow-700 mx-auto mb-2">
                    {leaderboard[0].name.charAt(0)}
                  </div>
                  <Crown className="h-5 w-5 text-yellow-500 mx-auto mb-1" />
                  <p className="text-xs font-bold text-slate-900 truncate">{leaderboard[0].name.split(' ')[0]}</p>
                  <p className="mono text-base font-bold text-yellow-700 mt-1">{leaderboard[0].percentage.toFixed(1)}%</p>
                </div>

                {/* 3rd */}
                <div className="card-hover bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-center mt-6">
                  <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-lg font-bold text-amber-700 mx-auto mb-2">
                    {leaderboard[2].name.charAt(0)}
                  </div>
                  <Medal className="h-5 w-5 text-amber-600 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-slate-900 truncate">{leaderboard[2].name.split(' ')[0]}</p>
                  <p className="mono text-sm font-bold text-slate-700 mt-1">{leaderboard[2].percentage.toFixed(1)}%</p>
                </div>
              </div>
            )}

            {/* Full rankings */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-slate-500" />
                  Full Rankings
                </h3>
                <span className="text-xs text-slate-400">{leaderboard.length} participants</span>
              </div>

              {leaderboard.length === 0 ? (
                <div className="p-12 text-center">
                  <Trophy className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-500 font-medium">No completed attempts yet</p>
                  <p className="text-xs text-slate-400 mt-1">Rankings appear once someone completes the exam</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {leaderboard.map((entry) => (
                    <div key={entry.userId}
                      className={`leaderboard-row px-5 py-3.5 flex items-center gap-4
                        ${entry.rank <= 3 ? 'bg-gradient-to-r from-yellow-50/40 to-transparent' : ''}`}>

                      {/* Rank */}
                      <div className="w-8 flex items-center justify-center flex-shrink-0">
                        <RankIcon rank={entry.rank} />
                      </div>

                      {/* Avatar */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0
                        ${entry.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
                          entry.rank === 2 ? 'bg-slate-200 text-slate-600' :
                            entry.rank === 3 ? 'bg-amber-100 text-amber-700' :
                              'bg-blue-50 text-blue-600'}`}>
                        {entry.name.charAt(0)}
                      </div>

                      {/* Name + email */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{entry.name}</p>
                        {entry.email && (
                          <p className="text-xs text-slate-400 truncate hidden sm:block">{entry.email}</p>
                        )}
                      </div>

                      {/* Score bar */}
                      <div className="hidden sm:flex flex-col gap-1 w-28">
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${entry.passed ? 'bg-emerald-500' : 'bg-red-400'}`}
                            style={{ width: `${entry.percentage}%` }}
                          />
                        </div>
                      </div>

                      {/* Score */}
                      <ScorePill percentage={entry.percentage} passed={entry.passed} />

                      {/* View */}
                      <Button variant="ghost" size="sm" asChild className="h-7 w-7 p-0 flex-shrink-0">
                        <Link href={`/dashboard/exams/${examId}/attempts/${entry.attemptId}`}>
                          <Eye className="h-3.5 w-3.5 text-slate-400" />
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}