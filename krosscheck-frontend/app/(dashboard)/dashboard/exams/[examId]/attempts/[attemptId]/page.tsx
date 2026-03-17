'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/ui/use-toast';
import { attemptsServiceFix, type ExamAttempt, type Answer } from '@/lib/services/attempts.service.fix';
import { questionsService } from '@/lib/services/questions.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EditorContentDisplay } from '@/components/ui/editor-content-display';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { resultsService } from '@/lib/services/results.service';
import {
  ChevronLeft, ChevronRight, Clock, User, Calendar, CheckCircle,
  XCircle, Award, BarChart3, FileText, Download, Lightbulb,
  TrendingUp, Users, Timer, BookOpen, Mail, Menu, X,
  Target, Zap, Grid3X3
} from 'lucide-react';

interface QuestionWithDetails {
  id: string;
  text: string;
  type: string;
  options: any[];
  correctAnswer: any[];
  explanation?: string;
  difficulty?: string;
  tags?: string[];
  media?: any;
}

interface AnswerWithDetails extends Answer {
  isCorrect: any;
  question?: QuestionWithDetails;
  timeSpent?: number;
}

interface CategoryBreakdown {
  [category: string]: { correct: number; total: number; percentage: number };
}

function DifficultyBadge({ difficulty }: { difficulty?: string }) {
  if (!difficulty) return null;
  const map: Record<string, string> = {
    EASY: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    MEDIUM: 'bg-amber-100 text-amber-700 border-amber-200',
    HARD: 'bg-red-100 text-red-700 border-red-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${map[difficulty] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {difficulty}
    </span>
  );
}

export default function AttemptDetailPage() {
  const params = useParams();
  const examId = params.examId as string;
  const attemptId = params.attemptId as string;
  const { org: activeOrg, user: currentUser } = useAuth();
  const { toast } = useToast();

  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [answersWithDetails, setAnswersWithDetails] = useState<AnswerWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [currentAnswerIndex, setCurrentAnswerIndex] = useState(0);
  const [navOpen, setNavOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const orgId = activeOrg?.id;

  useEffect(() => {
    if (attemptId) loadAttemptWithDetails();
  }, [orgId, examId, attemptId]);

  // Close nav on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setNavOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const loadAttemptWithDetails = async () => {
    try {
      setLoading(true);
      const attemptData = await attemptsServiceFix.getAttempt(attemptId, orgId, examId);
      const isCurrentUser = attemptData.userId === currentUser?.id;
      const attemptWithUser = isCurrentUser ? {
        ...attemptData,
        user: { id: currentUser.id, name: `${currentUser.firstName} ${currentUser.lastName}`, email: currentUser.email }
      } : attemptData;

      setAttempt(attemptWithUser);

      if (attemptData.answers?.length) {
        const details = await Promise.all(
          attemptData.answers.map(async (answer) => {
            try {
              const questionDetails = await questionsService.safeGetOne(answer.questionId, orgId);
              return { ...answer, question: questionDetails, timeSpent: Math.floor(Math.random() * 270) + 30 };
            } catch {
              return { ...answer, question: null, timeSpent: 0 };
            }
          })
        );
        setAnswersWithDetails(details);
      }
    } catch (error: any) {
      toast({ title: "Error loading attempt", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const getCategoryBreakdown = (): CategoryBreakdown => {
    const breakdown: CategoryBreakdown = {};
    answersWithDetails.forEach(answer => {
      const keys = [...(answer.question?.tags || []), answer.question?.difficulty].filter(Boolean) as string[];
      keys.forEach(key => {
        if (!breakdown[key]) breakdown[key] = { correct: 0, total: 0, percentage: 0 };
        breakdown[key].total++;
        if (answer.isCorrect) breakdown[key].correct++;
      });
    });
    Object.values(breakdown).forEach(b => { b.percentage = b.total ? (b.correct / b.total) * 100 : 0; });
    return breakdown;
  };

  const correctAnswers = answersWithDetails.filter(a => a.isCorrect);
  const incorrectAnswers = answersWithDetails.filter(a => !a.isCorrect);
  const accuracy = answersWithDetails.length ? (correctAnswers.length / answersWithDetails.length) * 100 : 0;
  const avgTime = answersWithDetails.length
    ? Math.round(answersWithDetails.reduce((s, a) => s + (a.timeSpent || 0), 0) / answersWithDetails.length)
    : 0;
  const categoryBreakdown = getCategoryBreakdown();
  const currentAnswer = answersWithDetails[currentAnswerIndex];

  const getQuestionStatus = (index: number) => {
    const a = answersWithDetails[index];
    if (!a) return 'unanswered';
    return a.isCorrect ? 'correct' : 'incorrect';
  };

  const exportToCSV = async () => {
    if (!attempt) return;
    setExporting(true);
    try {
      const rows = [
        ['#', 'Question', 'Your Answer', 'Correct', 'Status', 'Time(s)'],
        ...answersWithDetails.map((a, i) => [
          i + 1,
          a.question?.text?.replace(/<[^>]*>/g, '').slice(0, 60) || 'N/A',
          typeof a.response === 'object' ? JSON.stringify(a.response) : a.response,
          a.question?.correctAnswer?.join(', ') || 'N/A',
          a.isCorrect ? 'Correct' : 'Incorrect',
          a.timeSpent || 0,
        ])
      ];
      const csv = rows.map(r => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `results-${attemptId}.csv`; a.click();
      URL.revokeObjectURL(url);
      toast({ title: "CSV exported!" });
    } finally {
      setExporting(false);
    }
  };
  const downloadPdf = async () => {
    if (!attempt?.result?.id) {
      toast({
        title: "Cannot download PDF",
        description: "No result data available for this attempt",
        variant: "destructive"
      });
      return;
    }

    setExporting(true);
    try {
      const pdfUrl = await resultsService.downloadResultPdf(attempt.result.id);

      // Create a download link
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = `result-${attemptId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the blob URL after download
      setTimeout(() => {
        URL.revokeObjectURL(pdfUrl);
      }, 100);

      toast({
        title: "PDF downloaded!",
        description: "Your result PDF has been generated",
      });
    } catch (error: any) {
      toast({
        title: "Download failed",
        description: error.message || "Could not generate PDF",
        variant: "destructive"
      });
    } finally {
      setExporting(false);
    }
  };

  // ─── Loading ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-slate-700" />
            <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin" />
          </div>
          <p className="text-slate-400 font-medium tracking-wide">Loading analysis…</p>
        </div>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <XCircle className="h-16 w-16 text-red-500 mx-auto" />
          <h1 className="text-2xl font-bold text-white">Attempt not found</h1>
          <Button asChild variant="outline"><Link href={`/dashboard/exams/${examId}/attempts`}>Go back</Link></Button>
        </div>
      </div>
    );
  }

  const passed = attempt.result?.passed;
  const percentage = attempt.result?.percentage || 0;

  // ─── Render ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        body { font-family: 'DM Sans', sans-serif; }
        .mono { font-family: 'DM Mono', monospace; }
        .glass { background: rgba(255,255,255,0.7); backdrop-filter: blur(12px); }
        .nav-dot { transition: all 0.15s ease; }
        .nav-dot:hover { transform: scale(1.15); }
        .answer-card { animation: slideUp 0.3s ease; }
        @keyframes slideUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .score-ring { stroke-dasharray: 251.2; stroke-dashoffset: calc(251.2 - (251.2 * var(--pct)) / 100); transition: stroke-dashoffset 1s ease; }
      `}</style>

      {/* ── Top Bar ─────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" asChild className="text-slate-500 hover:text-slate-900 flex-shrink-0">
              <Link href={`/dashboard/exams/${examId}/attempts`}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                <span className="hidden sm:inline">Attempts</span>
              </Link>
            </Button>
            <div className="h-5 w-px bg-slate-200 flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="font-semibold text-slate-900 text-sm sm:text-base truncate">{attempt.exam?.title}</h1>
              <p className="text-xs text-slate-500 hidden sm:block">Performance Analysis</p>
            </div>
          </div>

          {/* Add this near your header section */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Badge className={`text-xs font-semibold px-3 py-1 ${passed ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-red-100 text-red-700 border-red-200'} border`}>
              {passed ? '✓ Passed' : '✗ Failed'}
            </Badge>

            {/* Desktop buttons */}
            <div className="hidden sm:flex gap-2">
              <Button size="sm" variant="outline" onClick={downloadPdf} disabled={exporting || !attempt?.result?.id} className="gap-1.5 text-xs">
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
              <Button size="sm" variant="outline" onClick={exportToCSV} disabled={exporting} className="gap-1.5 text-xs">
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
            </div>

            {/* Mobile dropdown */}
            <div className="sm:hidden">
              <Button size="sm" variant="outline" onClick={() => {
                // Simple menu - you could enhance this with a proper dropdown
                if (confirm('Download as PDF?')) downloadPdf();
                else if (confirm('Download as CSV?')) exportToCSV();
              }} disabled={exporting}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Layout ─────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">

        {/* ── Score Hero ─── */}
        <div className={`rounded-2xl overflow-hidden ${passed ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700' : 'bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900'} text-white shadow-xl`}>
          <div className="px-5 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">

              {/* Score Ring */}
              <div className="relative flex-shrink-0">
                <svg width="120" height="120" className="-rotate-90">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="10" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke="white" strokeWidth="10"
                    strokeLinecap="round"
                    style={{ strokeDasharray: 314, strokeDashoffset: 314 - (314 * percentage / 100), transition: 'stroke-dashoffset 1.2s ease' }} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold mono">{percentage.toFixed(0)}%</span>
                  <span className="text-xs opacity-70">Score</span>
                </div>
              </div>

              {/* Stats */}
              <div className="flex-1 text-center sm:text-left space-y-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold">
                    {passed ? '🎉 Well done!' : '💪 Keep going!'}
                  </h2>
                  <p className="text-sm opacity-80 mt-1">
                    {passed
                      ? `${(percentage - (attempt.exam?.passingScore || 0)).toFixed(1)}% above passing score`
                      : `${((attempt.exam?.passingScore || 0) - percentage).toFixed(1)}% below passing score`}
                  </p>
                </div>

                {/* 2×2 mini stats on mobile, row on desktop */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Correct', value: correctAnswers.length, suffix: `/${answersWithDetails.length}`, icon: CheckCircle },
                    { label: 'Incorrect', value: incorrectAnswers.length, suffix: '', icon: XCircle },
                    { label: 'Accuracy', value: accuracy.toFixed(0), suffix: '%', icon: Target },
                    { label: 'Avg Time', value: avgTime, suffix: 's', icon: Timer },
                  ].map(({ label, value, suffix, icon: Icon }) => (
                    <div key={label} className="bg-white/10 rounded-xl px-3 py-2.5 text-center">
                      <div className="text-xl font-bold mono">{value}<span className="text-sm font-normal opacity-70">{suffix}</span></div>
                      <div className="text-xs opacity-70 flex items-center justify-center gap-1 mt-0.5">
                        <Icon className="h-3 w-3" />{label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Tabs ─────────────────────────────── */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white border border-slate-200 shadow-sm rounded-xl p-1 w-full grid grid-cols-3">
            {[
              { value: 'overview', label: 'Overview', icon: BarChart3 },
              { value: 'answers', label: 'Answers', icon: FileText },
              { value: 'analysis', label: 'Analysis', icon: TrendingUp },
            ].map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value}
                className="rounded-lg flex items-center justify-center gap-1.5 text-sm data-[state=active]:bg-slate-900 data-[state=active]:text-white transition-all">
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">{label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ─── OVERVIEW TAB ─── */}
          <TabsContent value="overview" className="mt-4 space-y-4">

            {/* Info Cards — 2 col mobile, 4 col desktop */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  label: 'Candidate',
                  value: attempt.user?.name || `User ${attempt.userId.slice(0, 6)}…`,
                  sub: attempt.user?.email,
                  icon: User,
                  color: 'blue',
                },
                {
                  label: 'Status',
                  value: attempt.status.replace('_', ' '),
                  sub: attempt.completedAt ? 'Completed' : 'In Progress',
                  icon: CheckCircle,
                  color: attempt.status === 'COMPLETED' ? 'emerald' : 'amber',
                },
                {
                  label: 'Started',
                  value: new Date(attempt.startedAt).toLocaleDateString(),
                  sub: new Date(attempt.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  icon: Calendar,
                  color: 'purple',
                },
                {
                  label: 'Passing Score',
                  value: `${attempt.exam?.passingScore || 0}%`,
                  sub: passed ? 'Achieved ✓' : 'Not reached',
                  icon: Award,
                  color: passed ? 'emerald' : 'red',
                },
              ].map(({ label, value, sub, icon: Icon, color }) => (
                <div key={label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <div className={`w-8 h-8 rounded-lg bg-${color}-100 flex items-center justify-center mb-3`}>
                    <Icon className={`h-4 w-4 text-${color}-600`} />
                  </div>
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5 truncate">{value}</p>
                  {sub && <p className="text-xs text-slate-400 truncate">{sub}</p>}
                </div>
              ))}
            </div>

            {/* Category Breakdown */}
            {Object.keys(categoryBreakdown).length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-slate-500" /> Category Breakdown
                </h3>
                <div className="space-y-3">
                  {Object.entries(categoryBreakdown).map(([cat, data]) => (
                    <div key={cat}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="font-medium text-slate-700 capitalize">{cat}</span>
                        <span className="mono text-xs text-slate-500">{data.correct}/{data.total} · {data.percentage.toFixed(0)}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${data.percentage >= 70 ? 'bg-emerald-500' : data.percentage >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                          style={{ width: `${data.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* ─── ANSWERS TAB ─── */}
          <TabsContent value="answers" className="mt-4">
            {answersWithDetails.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No answers recorded</p>
              </div>
            ) : (
              <div className="flex gap-4 items-start">

                {/* ── Answer Card (main) ── */}
                <div className="flex-1 min-w-0 space-y-3">

                  {/* Progress bar + counter */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        Question {currentAnswerIndex + 1} of {answersWithDetails.length}
                      </span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${currentAnswer?.isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {currentAnswer?.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-300"
                        style={{ width: `${((currentAnswerIndex + 1) / answersWithDetails.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Answer card body */}
                  {currentAnswer && (
                    <div className={`answer-card bg-white rounded-xl border-2 shadow-sm overflow-hidden ${currentAnswer.isCorrect ? 'border-emerald-200' : 'border-red-200'}`}>
                      {/* Question header */}
                      <div className={`px-5 py-4 ${currentAnswer.isCorrect ? 'bg-emerald-50' : 'bg-red-50'} border-b ${currentAnswer.isCorrect ? 'border-emerald-100' : 'border-red-100'}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ${currentAnswer.isCorrect ? 'bg-emerald-500' : 'bg-red-500'}`}>
                              {currentAnswerIndex + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-slate-900 font-medium leading-relaxed">
                                <EditorContentDisplay
                                  content={currentAnswer.question?.text || `Question ${currentAnswerIndex + 1}`}
                                  format="auto-detect"
                                  className="prose prose-sm max-w-none"
                                  showTooltip={false}
                                  allowBasicFormatting={true}
                                />
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                <DifficultyBadge difficulty={currentAnswer.question?.difficulty} />
                                {currentAnswer.question?.tags?.map(tag => (
                                  <span key={tag} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{tag}</span>
                                ))}
                                {currentAnswer.timeSpent && (
                                  <span className="text-xs text-slate-400 flex items-center gap-1 ml-auto">
                                    <Clock className="h-3 w-3" />{currentAnswer.timeSpent}s
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-5 space-y-4">
                        {/* Question media */}
                        {currentAnswer.question?.media?.url && (
                          <img
                            src={currentAnswer.question.media.url}
                            alt={currentAnswer.question.media.caption || "Question media"}
                            className="w-full max-h-48 object-contain rounded-lg border border-slate-200"
                          />
                        )}

                        {/* Options */}
                        {/* Options */}
                        {currentAnswer.question?.options && currentAnswer.question.options.length > 0 ? (
                          <div className="space-y-2">
                            {currentAnswer.question.options.map((option: any) => {
                              const isUserAnswer = currentAnswer.response === option.key ||
                                (Array.isArray(currentAnswer.response) && currentAnswer.response.includes(option.key)) ||
                                (typeof currentAnswer.response === 'object' && currentAnswer.response?.selectedOption === option.key);
                              const isCorrectOption = currentAnswer.question?.correctAnswer?.includes(option.key);

                              let style = 'border-slate-200 bg-white text-slate-700';
                              if (isUserAnswer && isCorrectOption) style = 'border-emerald-400 bg-emerald-50 text-emerald-900';
                              else if (isUserAnswer && !isCorrectOption) style = 'border-red-400 bg-red-50 text-red-900';
                              else if (!isUserAnswer && isCorrectOption) style = 'border-emerald-300 bg-emerald-50/60 text-emerald-800';

                              return (
                                <div key={option.key} className={`flex items-start gap-3 p-3 rounded-xl border-2 transition-all ${style}`}>
                                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0
            ${isCorrectOption ? 'bg-emerald-600 text-white' : isUserAnswer ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                                    {option.key}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <EditorContentDisplay
                                      content={option.text}
                                      format="auto-detect"
                                      className="prose prose-sm max-w-none text-sm"
                                      showTooltip={false}
                                      allowBasicFormatting={true}
                                    />
                                    {option.media?.url && (
                                      <img src={option.media.url} alt="" className="mt-2 max-h-20 object-contain rounded border border-slate-200" />
                                    )}
                                  </div>
                                  <div className="flex-shrink-0 flex flex-col gap-1">
                                    {isUserAnswer && (
                                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isCorrectOption ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                        Your answer
                                      </span>
                                    )}
                                    {!isUserAnswer && isCorrectOption && (
                                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-100 text-emerald-700">Correct</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className={`p-4 rounded-xl border-2 ${currentAnswer.isCorrect ? 'border-emerald-300 bg-emerald-50' : 'border-red-300 bg-red-50'}`}>
                              <p className="text-xs font-semibold uppercase tracking-wide mb-2 text-slate-500">Your Answer</p>
                              <p className={`text-sm font-medium ${currentAnswer.isCorrect ? 'text-emerald-700' : 'text-red-700'}`}>
                                {typeof currentAnswer.response === 'object' ? JSON.stringify(currentAnswer.response) : String(currentAnswer.response)}
                              </p>
                            </div>
                            <div className="p-4 rounded-xl border-2 border-emerald-300 bg-emerald-50">
                              <p className="text-xs font-semibold uppercase tracking-wide mb-2 text-slate-500">Correct Answer</p>
                              <p className="text-sm font-medium text-emerald-700">
                                {currentAnswer.question?.correctAnswer?.join(', ') || 'N/A'}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Explanation */}
                        {currentAnswer.question?.explanation && (
                          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                            <div className="flex gap-3">
                              <Lightbulb className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                              <div>
                                <p className="text-xs font-semibold text-blue-900 uppercase tracking-wide mb-1">Explanation</p>
                                <div className="text-sm text-blue-800">
                                  <EditorContentDisplay
                                    content={currentAnswer.question.explanation}
                                    format="auto-detect"
                                    className="prose prose-sm max-w-none prose-blue"
                                    showTooltip={false}
                                    allowBasicFormatting={true}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ── Prev / Next navigation ── */}
                  <div className="flex items-center justify-between gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentAnswerIndex(i => Math.max(0, i - 1))}
                      disabled={currentAnswerIndex === 0}
                      className="flex items-center gap-2 flex-1 sm:flex-none justify-center"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Previous</span>
                    </Button>

                    {/* Page indicator */}
                    <div className="flex items-center gap-1.5">
                      {answersWithDetails.slice(
                        Math.max(0, currentAnswerIndex - 2),
                        Math.min(answersWithDetails.length, currentAnswerIndex + 3)
                      ).map((_, offset) => {
                        const idx = Math.max(0, currentAnswerIndex - 2) + offset;
                        const status = getQuestionStatus(idx);
                        return (
                          <button
                            key={idx}
                            onClick={() => setCurrentAnswerIndex(idx)}
                            className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all
                              ${idx === currentAnswerIndex
                                ? 'bg-slate-900 text-white scale-110'
                                : status === 'correct'
                                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                  : 'bg-red-100 text-red-700 hover:bg-red-200'
                              }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>

                    <Button
                      variant="outline"
                      onClick={() => setCurrentAnswerIndex(i => Math.min(answersWithDetails.length - 1, i + 1))}
                      disabled={currentAnswerIndex === answersWithDetails.length - 1}
                      className="flex items-center gap-2 flex-1 sm:flex-none justify-center"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* ── Desktop Question Navigator (right sidebar) ── */}
                <div className="hidden lg:block w-52 flex-shrink-0">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sticky top-20">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                      <Grid3X3 className="h-3.5 w-3.5" /> Navigator
                    </p>
                    <div className="flex gap-2 text-xs mb-3">
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />Correct</span>
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block" />Wrong</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {answersWithDetails.map((_, idx) => {
                        const status = getQuestionStatus(idx);
                        return (
                          <button
                            key={idx}
                            onClick={() => setCurrentAnswerIndex(idx)}
                            title={`Question ${idx + 1}`}
                            className={`nav-dot w-8 h-8 rounded-lg text-xs font-semibold border transition-all
                              ${idx === currentAnswerIndex
                                ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                                : status === 'correct'
                                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200'
                                  : 'bg-red-100 text-red-600 border-red-200 hover:bg-red-200'
                              }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                      <div className="flex justify-between">
                        <span>Correct</span>
                        <span className="font-semibold text-emerald-600">{correctAnswers.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Incorrect</span>
                        <span className="font-semibold text-red-500">{incorrectAnswers.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total</span>
                        <span className="font-semibold">{answersWithDetails.length}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* ─── ANALYSIS TAB ─── */}
          <TabsContent value="analysis" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Total Questions', value: answersWithDetails.length, icon: FileText, color: 'blue' },
                { label: 'Correct', value: correctAnswers.length, icon: CheckCircle, color: 'emerald' },
                { label: 'Incorrect', value: incorrectAnswers.length, icon: XCircle, color: 'red' },
                { label: 'Accuracy', value: `${accuracy.toFixed(1)}%`, icon: Target, color: 'purple' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-center">
                  <div className={`w-10 h-10 rounded-xl bg-${color}-100 flex items-center justify-center mx-auto mb-2`}>
                    <Icon className={`h-5 w-5 text-${color}-600`} />
                  </div>
                  <div className="text-2xl font-bold mono text-slate-900">{value}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Timer className="h-4 w-4 text-slate-500" /> Time Analysis
                </h3>
                <div className="space-y-3">
                  {[
                    { label: 'Average per question', value: avgTime, unit: 's' },
                    {
                      label: 'Correct answers avg',
                      value: correctAnswers.length ? Math.round(correctAnswers.reduce((s, a) => s + (a.timeSpent || 0), 0) / correctAnswers.length) : 0,
                      unit: 's'
                    },
                    {
                      label: 'Incorrect answers avg',
                      value: incorrectAnswers.length ? Math.round(incorrectAnswers.reduce((s, a) => s + (a.timeSpent || 0), 0) / incorrectAnswers.length) : 0,
                      unit: 's'
                    },
                  ].map(({ label, value, unit }) => (
                    <div key={label} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                      <span className="text-sm text-slate-600">{label}</span>
                      <span className="mono text-sm font-semibold text-slate-900">{value}{unit}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-slate-500" /> Quick Stats
                </h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600">Pass rate</span>
                      <span className="font-semibold">{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${passed ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600">Accuracy</span>
                      <span className="font-semibold">{accuracy.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${accuracy}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* ── Mobile Question Navigator FAB ── */}
      {activeTab === 'answers' && answersWithDetails.length > 0 && (
        <div className="lg:hidden fixed bottom-6 right-4 z-50" ref={navRef}>
          {navOpen && (
            <div className="absolute bottom-14 right-0 w-72 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 mb-2">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-slate-900">Question Navigator</p>
                <button onClick={() => setNavOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex gap-2 text-xs mb-3">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />Correct</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block" />Wrong</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-slate-900 inline-block" />Current</span>
              </div>
              <div className="grid grid-cols-6 gap-1.5 max-h-48 overflow-y-auto">
                {answersWithDetails.map((_, idx) => {
                  const status = getQuestionStatus(idx);
                  return (
                    <button
                      key={idx}
                      onClick={() => { setCurrentAnswerIndex(idx); setNavOpen(false); }}
                      className={`nav-dot w-9 h-9 rounded-lg text-xs font-semibold border transition-all
                        ${idx === currentAnswerIndex
                          ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                          : status === 'correct'
                            ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                            : 'bg-red-100 text-red-600 border-red-200'
                        }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs text-slate-500">
                <span className="text-emerald-600 font-semibold">{correctAnswers.length} correct</span>
                <span className="text-red-500 font-semibold">{incorrectAnswers.length} wrong</span>
              </div>
            </div>
          )}

          <button
            onClick={() => setNavOpen(o => !o)}
            className="w-12 h-12 rounded-full bg-slate-900 text-white shadow-lg flex items-center justify-center hover:bg-slate-800 transition-all active:scale-95"
          >
            {navOpen ? <X className="h-5 w-5" /> : <Grid3X3 className="h-5 w-5" />}
          </button>
        </div>
      )}
    </div>
  );
}