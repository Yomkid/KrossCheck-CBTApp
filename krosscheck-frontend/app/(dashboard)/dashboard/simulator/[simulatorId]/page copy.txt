// app/dashboard/simulator/[simulatorId]/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  Lightbulb
} from 'lucide-react';
import { ExamTimer } from '@/components/simulator/ExamTimer';
import { QuestionPalette } from '@/components/simulator/QuestionPalette';
import { SimulatorQuestion } from '@/components/simulator/SimulatorQuestion';
import { SimulatorQuestionsResponse, SimulatorSession } from '@/types/simulator';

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

      // Check if already completed
      if (sessionData.status === 'COMPLETED') {
        toast({
          title: "Simulator completed",
          description: "This simulator has already been submitted.",
        });
        router.push(`/dashboard/simulator/${simulatorId}/results`);
        return;
      }

      // Check if paused
      if (sessionData.status === 'PAUSED') {
        toast({
          title: "Simulator paused",
          description: "Resume to continue your simulator.",
          variant: "default"
        });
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

  const handlePause = async () => {
    try {
      await simulatorService.pause(simulatorId, 'User requested pause');
      toast({
        title: "Simulator paused",
        description: "Your progress has been saved. Resume when ready.",
      });
      await loadSimulatorData(); // Reload to update pause status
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
      toast({
        title: "Simulator resumed",
        description: "Timer has been restarted.",
      });
      await loadSimulatorData();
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

  const handleAnswerChange = useCallback(() => {
    // Reload questions to update answered status
    simulatorService.getQuestions(simulatorId)
      .then(setQuestionsData)
      .catch(console.error);
  }, [simulatorId]);

  const navigateToQuestion = (index: number) => {
    if (index >= 0 && index < (questionsData?.questions.length || 0)) {
      setCurrentQuestionIndex(index);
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
          ? "You'll see correct answers after each submission"
          : "Answers will be revealed after final submission",
      });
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
  const isPaused = session.status === 'PAUSED';

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.push('/dashboard/simulator')}>
            <ChevronLeft className="h-4 w-4 mr-2" />
            Exit Simulator
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{session.sector.name} Simulator</h1>
            <p className="text-gray-600">
              {questionsData.totalQuestions} questions • {questionsData.totalPoints} points total
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {session.duration && (
            <ExamTimer
              duration={session.duration}
              startedAt={new Date(session.startedAt)}
              totalPausedTime={session.totalPausedTime}
              isPaused={isPaused}
              onTimeUp={handleTimeUp}
              onPause={handlePause}
              onResume={handleResume}
              canPause={true}
            />
          )}

          <Button
            onClick={() => setShowSubmitDialog(true)}
            disabled={submitting || isPaused}
            className="bg-green-600 hover:bg-green-700"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            Submit Simulator
          </Button>
        </div>
      </div>

      {/* Paused Alert */}
      {isPaused && (
        <Alert className="bg-yellow-50 border-yellow-200">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            Simulator is paused. Click Resume to continue.
          </AlertDescription>
        </Alert>
      )}

      {/* Practice Mode Toggle */}
      <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-blue-600" />
          <div>
            <p className="font-medium text-blue-900">Practice Mode</p>
            <p className="text-sm text-blue-700">
              {practiceMode 
                ? "Instant feedback enabled - See correct answers immediately"
                : "Standard mode - Answers revealed after submission"}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleTogglePracticeMode}
          disabled={isPaused}
        >
          {practiceMode ? "Disable" : "Enable"}
        </Button>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Progress: {currentQuestionIndex + 1} of {questionsData.totalQuestions}</span>
          <span>{Math.round(((currentQuestionIndex + 1) / questionsData.totalQuestions) * 100)}% Complete</span>
        </div>
        <Progress value={((currentQuestionIndex + 1) / questionsData.totalQuestions) * 100} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question Palette */}
        <div className="lg:col-span-1">
          <QuestionPalette
            questions={questionsData.questions}
            currentIndex={currentQuestionIndex}
            onNavigate={navigateToQuestion}
            groupByExam={true}
          />
        </div>

        {/* Question Content */}
        <div className="lg:col-span-3 space-y-6">
          {currentQuestion && (
            <SimulatorQuestion
              simulatorId={simulatorId}
              question={currentQuestion}
              questionNumber={currentQuestionIndex + 1}
              practiceMode={practiceMode}
              isPaused={isPaused}
              onAnswerSubmitted={handleAnswerChange}
            />
          )}

          {/* Navigation */}
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
              disabled={currentQuestionIndex === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            <Button
              onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
              disabled={currentQuestionIndex === questionsData.questions.length - 1}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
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
              <div className="flex justify-between">
                <span>Total questions:</span>
                <span className="font-medium">{questionsData.totalQuestions}</span>
              </div>
              <div className="flex justify-between">
                <span>Answered:</span>
                <span className="font-medium text-green-600">
                  {questionsData.questions.filter(q => q.isAnswered).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Unanswered:</span>
                <span className="font-medium text-orange-600">
                  {questionsData.questions.filter(q => !q.isAnswered).length}
                </span>
              </div>
              {questionsData.flaggedCount > 0 && (
                <div className="flex justify-between">
                  <span>Flagged for review:</span>
                  <span className="font-medium text-blue-600">
                    {questionsData.flaggedCount}
                  </span>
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

      {/* Instructions */}
      {session.metadata?.instructions && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-800 flex items-center gap-2">
              <Info className="h-5 w-5" />
              Simulator Instructions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-1 text-blue-700">
              {session.metadata.instructions.map((instruction: string, index: number) => (
                <li key={index}>{instruction}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}