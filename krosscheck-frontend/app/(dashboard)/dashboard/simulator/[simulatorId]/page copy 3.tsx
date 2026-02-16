// app/dashboard/simulator/[simulatorId]/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  ChevronLeft,
  ChevronRight,
  Send,
  Loader2,
  AlertTriangle,
  Info,
  Lightbulb,
  Clock,
  CheckCircle,
  XCircle,
  ArrowBigLeftDash,
  ArrowLeft,
  Award,
  FileText
} from 'lucide-react';
import { ExamTimer } from '@/components/simulator/ExamTimer';
import { SimulatorQuestion } from '@/components/simulator/SimulatorQuestion';
import { SimulatorQuestionsResponse, SimulatorSession } from '@/types/simulator';
import { cn } from '@/lib/utils';

// New Question Navigation Component
function QuestionNavigation({
  questions,
  currentIndex,
  onNavigate,
  practiceMode,
  isPaused
}: {
  questions: any[];
  currentIndex: number;
  onNavigate: (index: number) => void;
  practiceMode: boolean;
  isPaused: boolean;
}) {
  const getQuestionStatus = (question: any, index: number) => {
    if (index === currentIndex) return 'current';
    if (question.isAnswered) return 'answered';
    if (question.isFlagged) return 'flagged';
    return 'unanswered';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'current': return 'bg-blue-600 text-white border-blue-600';
      case 'answered': return 'bg-green-100 text-green-800 border-green-300';
      case 'flagged': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default: return 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200';
    }
  };

  const getPracticeModeIcon = (question: any) => {
    if (!practiceMode || !question.isAnswered) return null;

    if (question.isCorrect) {
      return <CheckCircle className="h-3 w-3 text-green-600 absolute -top-1 -right-1" />;
    }
    return <XCircle className="h-3 w-3 text-red-600 absolute -top-1 -right-1" />;
  };

  return (
    <Card className="h-full">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg mb-2">Question Navigation</h3>
            <p className="text-sm text-gray-600">Click any question to navigate</p>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {questions.map((question, index) => {
              const status = getQuestionStatus(question, index);
              return (
                <button
                  key={question.id}
                  onClick={() => !isPaused && onNavigate(index)}
                  disabled={isPaused}
                  className={`
                    relative p-3 rounded-lg border transition-all duration-200
                    ${getStatusColor(status)}
                    ${!isPaused ? 'hover:scale-105 active:scale-95' : 'opacity-50 cursor-not-allowed'}
                    ${status === 'current' ? 'ring-2 ring-offset-2 ring-blue-400' : ''}
                  `}
                >
                  <div className="flex flex-col items-center">
                    <span className="font-medium text-sm">{index + 1}</span>
                    {question.isFlagged && (
                      <span className="text-xs mt-1">🚩</span>
                    )}
                  </div>
                  {getPracticeModeIcon(question)}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <div className="w-4 h-4 rounded bg-blue-600"></div>
              <span>Current</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-4 h-4 rounded bg-green-100 border border-green-300"></div>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-4 h-4 rounded bg-gray-100 border border-gray-300"></div>
              <span>Unanswered</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-4 h-4 rounded bg-yellow-100 border border-yellow-300"></div>
              <span>Flagged</span>
            </div>
          </div>

          {/* Stats */}
          <div className="pt-4 border-t">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="bg-gray-50 p-2 rounded text-center">
                <div className="font-semibold text-gray-900">
                  {questions.filter(q => q.isAnswered).length}
                </div>
                <div className="text-gray-600">Answered</div>
              </div>
              <div className="bg-gray-50 p-2 rounded text-center">
                <div className="font-semibold text-gray-900">
                  {questions.filter(q => !q.isAnswered).length}
                </div>
                <div className="text-gray-600">Remaining</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SimulatorAttemptPage() {
  const params = useParams();
  const router = useRouter();
  const simulatorId = params.simulatorId as string;
  const { toast } = useToast();

  const [session, setSession] = useState<SimulatorSession | null>(null);
  const [questionsData, setQuestionsData] = useState<SimulatorQuestionsResponse | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    loadSimulatorData();
  }, [simulatorId]);

  const loadSimulatorData = async () => {
    try {
      setLoading(true);
      const [sessionData, questionsResponse] = await Promise.all([
        simulatorService.getSession(simulatorId),
        simulatorService.getQuestions(simulatorId)
      ]);

      setSession(sessionData);
      setQuestionsData(questionsResponse);
      setPracticeMode(sessionData.metadata?.practiceMode || false);
      setIsPaused(sessionData.status === 'PAUSED');

      if (sessionData.status === 'COMPLETED') {
        toast({
          title: "Simulator completed",
          description: "This simulator has already been submitted.",
        });
        router.push(`/dashboard/simulator/${simulatorId}/results`);
        return;
      }

    } catch (error: any) {
      console.error('Error loading simulator:', error);
      toast({
        title: "Error loading simulator",
        description: error.response?.data?.message || 'Failed to load simulator data',
        variant: "destructive"
      });
      router.push('/dashboard/simulator');
    } finally {
      setLoading(false);
    }
  };

  // app/dashboard/simulator/[simulatorId]/page.tsx - Fix the handleAnswerChange function
  const handleAnswerChange = useCallback(async (questionId: string, answerId: string) => {
    try {
      // Auto-save the answer immediately using submitAnswer
      await simulatorService.submitAnswer(simulatorId, {
        questionId: questionId,
        response: { selectedOptions: [answerId] }
      });

      // Update local state
      if (questionsData) {
        const updatedQuestions = questionsData.questions.map(q =>
          q.id === questionId
            ? {
              ...q,
              // We don't have selectedAnswerId in the type, so we'll track it differently
              isAnswered: true
            }
            : q
        );
        setQuestionsData({
          ...questionsData,
          questions: updatedQuestions
        });
      }

      toast({
        title: "Answer saved",
        description: "Your answer has been saved automatically.",
        duration: 1500,
      });

    } catch (error) {
      console.error('Error saving answer:', error);
      toast({
        title: "Error",
        description: "Failed to save answer. Please try again.",
        variant: "destructive"
      });
    }
  }, [simulatorId, questionsData]);

  const handlePause = async () => {
    try {
      await simulatorService.pause(simulatorId, 'User requested pause');
      setIsPaused(true);
      toast({
        title: "Simulator paused",
        description: "Your progress has been saved. Resume when ready.",
      });
    } catch (error: any) {
      toast({
        title: "Error pausing simulator",
        description: error.response?.data?.message || 'Failed to pause',
        variant: "destructive"
      });
    }
  };

  const handleResume = async () => {
    try {
      await simulatorService.resume(simulatorId);
      setIsPaused(false);
      toast({
        title: "Simulator resumed",
        description: "Timer has been restarted.",
      });
    } catch (error: any) {
      toast({
        title: "Error resuming simulator",
        description: error.response?.data?.message || 'Failed to resume',
        variant: "destructive"
      });
    }
  };

  const handleTimeUp = async () => {
    try {
      await simulatorService.submit(simulatorId);
      toast({
        title: "Time's up!",
        description: "Your simulator has been automatically submitted.",
        className: "bg-blue-50 text-blue-800 border-blue-200"
      });
      router.push(`/dashboard/simulator/${simulatorId}/results`);
    } catch (error) {
      console.error('Error auto-submitting:', error);
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const result = await simulatorService.submit(simulatorId);

      toast({
        title: "Simulator submitted!",
        description: `Score: ${result.score.toFixed(1)}% - ${result.passed ? 'Passed ✓' : 'Not passed'}`,
        className: result.passed ? "bg-green-50 text-green-800 border-green-200" : undefined
      });

      router.push(`/dashboard/simulator/${simulatorId}/results`);
    } catch (error: any) {
      console.error('Error submitting simulator:', error);
      toast({
        title: "Error submitting simulator",
        description: error.response?.data?.message || 'Failed to submit',
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
      setShowSubmitDialog(false);
    }
  };

  const navigateToQuestion = (index: number) => {
    if (index >= 0 && index < (questionsData?.questions.length || 0)) {
      setCurrentQuestionIndex(index);
      // Scroll to top of question area
      document.getElementById('question-area')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleTogglePracticeMode = async () => {
    try {
      const newMode = !practiceMode;
      await simulatorService.togglePracticeMode(simulatorId, newMode);
      setPracticeMode(newMode);
      toast({
        title: newMode ? "Practice mode enabled" : "Practice mode disabled",
        description: newMode
          ? "You'll see correct answers immediately"
          : "Answers will be revealed after final submission",
      });

      // Reload questions to get updated practice mode data
      if (newMode) {
        const questionsResponse = await simulatorService.getQuestions(simulatorId);
        setQuestionsData(questionsResponse);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || 'Failed to toggle practice mode',
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        </div>
      </div>
    );
  }

  if (!session || !questionsData) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Simulator not found</h1>
          <p className="text-gray-600">The simulator session doesn't exist.</p>
        </div>
      </div>
    );
  }

  const currentQuestion = questionsData.questions[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Professional Header - Clean, Compact, and Intuitive */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
        <div className="px-6 py-2.5">
          {/* Main Header Row - Everything in one line */}
          <div className="flex items-center justify-between">

            {/* Left Section: Exit + Title + Meta */}
            <div className="flex items-center gap-4 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/dashboard/simulator')}
                className="text-gray-600 hover:text-gray-900 -ml-2"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                <span className="text-sm">Exit</span>
              </Button>

              <div className="flex items-center gap-3 min-w-0">
                <h1 className="text-base font-semibold text-gray-900 truncate">
                  {session.sector.name}
                </h1>

                <div className="hidden md:flex items-center gap-2 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    {questionsData.totalQuestions} Q
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3.5 w-3.5" />
                    {questionsData.totalPoints} pts
                  </span>
                  {session.duration && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {session.duration} min
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Center Section: Practice Mode Toggle - Compact */}
            <div className="hidden lg:flex items-center">
              <div className={cn(
                "flex items-center gap-2 px-2 py-1 rounded-md transition-colors",
                practiceMode ? "bg-blue-50" : "hover:bg-gray-50"
              )}>
                <Lightbulb className={cn(
                  "h-4 w-4",
                  practiceMode ? "text-blue-600" : "text-gray-400"
                )} />
                <span className="text-xs font-medium">
                  Practice
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleTogglePracticeMode}
                  disabled={isPaused}
                  className={cn(
                    "h-6 px-2 text-xs font-medium rounded",
                    practiceMode
                      ? "text-blue-700 hover:text-blue-800 hover:bg-blue-100"
                      : "text-gray-600 hover:text-gray-900"
                  )}
                >
                  {practiceMode ? "On" : "Off"}
                </Button>
              </div>
            </div>

            {/* Right Section: Timer + Submit */}
            <div className="flex items-center gap-3">
              {/* Timer - Compact Design */}
              {session.duration && (
                <div className="flex items-center">
                  <ExamTimer
                    duration={session.duration}
                    startedAt={new Date(session.startedAt)}
                    totalPausedTime={session.totalPausedTime}
                    isPaused={isPaused}
                    onTimeUp={handleTimeUp}
                    onPause={handlePause}
                    onResume={handleResume}
                    canPause={true}
                    compact // You'll need to add a compact prop to ExamTimer component
                  />
                </div>
              )}

              {/* Submit Button - Clean & Prominent */}
              <Button
                onClick={() => setShowSubmitDialog(true)}
                disabled={submitting || isPaused}
                size="sm"
                className={cn(
                  "bg-green-600 hover:bg-green-700 text-white shadow-sm",
                  "px-3 text-xs font-medium",
                  "transition-all duration-200",
                  !submitting && !isPaused && "hover:shadow-md"
                )}
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <Send className="h-3.5 w-3.5 mr-1.5" />
                )}
                Submit
              </Button>
            </div>
          </div>

          {/* Mobile Meta Row - Only visible on small screens */}
          <div className="md:hidden flex items-center gap-3 mt-1.5 text-xs text-gray-500 border-t border-gray-100 pt-1.5">
            <span className="flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" />
              {questionsData.totalQuestions} questions
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Award className="h-3.5 w-3.5" />
              {questionsData.totalPoints} pts
            </span>
            {session.duration && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {session.duration} min
                </span>
              </>
            )}

            {/* Mobile Practice Toggle */}
            <button
              onClick={handleTogglePracticeMode}
              disabled={isPaused}
              className="ml-auto flex items-center gap-1.5 px-2 py-1 rounded bg-gray-50"
            >
              <Lightbulb className={cn(
                "h-3.5 w-3.5",
                practiceMode ? "text-blue-600" : "text-gray-400"
              )} />
              <span className="text-xs font-medium">
                {practiceMode ? "Practice On" : "Practice Off"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Paused Alert - Integrated below header */}
      {isPaused && (
        <div className="sticky top-[49px] z-40 bg-yellow-50 border-b border-yellow-200 px-6 py-1.5">
          <div className="flex items-center justify-between text-xs text-yellow-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Simulator paused</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResume}
              className="h-6 px-2 text-xs font-medium text-yellow-700 hover:text-yellow-800 hover:bg-yellow-100"
            >
              Resume
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="container mx-auto px-6 py-6">
        {/* Alerts & Controls */}
        <div className="space-y-4 mb-6">
          {isPaused && (
            <Alert className="bg-yellow-50 border-yellow-200">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                Simulator is paused. Click Resume to continue.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Question Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Main Question Area */}
          <div className="lg:col-span-2 space-y-6" id="question-area">
            {currentQuestion && (
              <SimulatorQuestion
                simulatorId={simulatorId}
                question={currentQuestion}
                questionNumber={currentQuestionIndex + 1}
                practiceMode={practiceMode}
                isPaused={isPaused}
                onAnswerChange={handleAnswerChange}
              />
            )}

            {/* Question Navigation */}
            <div className="flex justify-between items-center bg-white border rounded-lg p-4">
              <Button
                variant="outline"
                onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                disabled={currentQuestionIndex === 0 || isPaused}
                className="min-w-[120px]"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              <div className="text-sm text-gray-600">
                Press <kbd className="px-2 py-1 bg-gray-100 border rounded">←</kbd> or <kbd className="px-2 py-1 bg-gray-100 border rounded">→</kbd> to navigate
              </div>

              <Button
                onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
                disabled={currentQuestionIndex === questionsData.questions.length - 1 || isPaused}
                className="min-w-[120px]"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>

          {/* Question Navigation Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white border rounded-lg p-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Progress</span>
                  <span className="font-medium">
                    {Math.round(((currentQuestionIndex + 1) / questionsData.totalQuestions) * 100)}%
                  </span>
                </div>
                <Progress value={((currentQuestionIndex + 1) / questionsData.totalQuestions) * 100} />
                <div className="text-xs text-gray-500">
                  Question {currentQuestionIndex + 1} of {questionsData.totalQuestions}
                </div>
              </div>
            </div>
            <QuestionNavigation
              questions={questionsData.questions}
              currentIndex={currentQuestionIndex}
              onNavigate={navigateToQuestion}
              practiceMode={practiceMode}
              isPaused={isPaused}
            />
          </div>
        </div>
      </div>

      {/* Submit Confirmation Dialog */}
      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Simulator?</DialogTitle>
            <DialogDescription>
              Are you sure you want to submit your simulator? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-700">
                    {questionsData.questions.filter(q => q.isAnswered).length}
                  </div>
                  <div className="text-sm text-green-600">Answered</div>
                </div>
                <div className="text-center p-3 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-700">
                    {questionsData.questions.filter(q => !q.isAnswered).length}
                  </div>
                  <div className="text-sm text-orange-600">Unanswered</div>
                </div>
              </div>
              {questionsData.flaggedCount > 0 && (
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-lg font-bold text-blue-700">
                    {questionsData.flaggedCount}
                  </div>
                  <div className="text-sm text-blue-600">Flagged for review</div>
                </div>
              )}
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowSubmitDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={submitting} className="bg-green-600">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Confirm Submit
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}