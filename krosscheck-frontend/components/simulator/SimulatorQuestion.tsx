// components/simulator/SimulatorQuestion.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { SimulatorQuestion as SimulatorQuestionType } from '@/types/simulator';
import { Flag, Check, X, Lightbulb, Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SimulatorQuestionProps {
  simulatorId: string;
  question: SimulatorQuestionType;
  questionNumber: number;
  practiceMode: boolean;
  isPaused: boolean;
  onAnswerSubmitted: () => void;
}

export function SimulatorQuestion({
  simulatorId,
  question,
  questionNumber,
  practiceMode,
  isPaused,
  onAnswerSubmitted
}: SimulatorQuestionProps) {
  const { toast } = useToast();
  const [selectedAnswer, setSelectedAnswer] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<any>(null);
  const [isFlagged, setIsFlagged] = useState(question.isFlagged);
  const [flagging, setFlagging] = useState(false);

  // Reset feedback when question changes
  useEffect(() => {
    setFeedback(null);
    setIsFlagged(question.isFlagged);
    
    // Load existing answer if available
    if (question.isAnswered) {
      // You might want to fetch the actual answer here
      // For now, we'll just mark it as answered
    }
  }, [question.id]);

  const handleAnswerChange = (value: any) => {
    if (question.type === 'MULTIPLE_CHOICE') {
      setSelectedAnswer({ selectedOptions: [value] });
    } else if (question.type === 'MULTIPLE_SELECT') {
      const current = selectedAnswer?.selectedOptions || [];
      const updated = current.includes(value)
        ? current.filter((v: string) => v !== value)
        : [...current, value];
      setSelectedAnswer({ selectedOptions: updated });
    } else if (question.type === 'TRUE_FALSE') {
      setSelectedAnswer({ selectedOptions: [value] });
    } else if (question.type === 'SHORT_ANSWER' || question.type === 'ESSAY') {
      setSelectedAnswer({ text: value });
    }
  };

  const handleSubmitAnswer = async () => {
    if (!selectedAnswer || isPaused) return;

    try {
      setSubmitting(true);
      const response = await simulatorService.submitAnswer(simulatorId, {
        questionId: question.id,
        response: selectedAnswer
      });

      // Show feedback if practice mode
      if (practiceMode && response.feedback) {
        setFeedback(response.feedback);
      }

      toast({
        title: practiceMode 
          ? (response.isCorrect ? "Correct! ✓" : "Incorrect ✗")
          : "Answer saved",
        description: practiceMode && response.feedback?.explanation 
          ? response.feedback.explanation.substring(0, 100) + '...'
          : "Your answer has been saved",
        variant: practiceMode 
          ? (response.isCorrect ? "default" : "destructive")
          : "default",
        className: practiceMode && response.isCorrect 
          ? "bg-green-50 text-green-800 border-green-200"
          : undefined
      });

      onAnswerSubmitted();
    } catch (error: any) {
      console.error('Error submitting answer:', error);
      toast({
        title: "Error saving answer",
        description: error.response?.data?.message || 'Failed to save answer',
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFlag = async () => {
    try {
      setFlagging(true);
      await simulatorService.flagQuestion(simulatorId, {
        questionId: question.id,
        isFlagged: !isFlagged
      });
      
      setIsFlagged(!isFlagged);
      toast({
        title: !isFlagged ? "Question flagged" : "Flag removed",
        description: !isFlagged 
          ? "Question marked for review"
          : "Question unflagged",
      });
      
      onAnswerSubmitted();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || 'Failed to flag question',
        variant: "destructive"
      });
    } finally {
      setFlagging(false);
    }
  };

  const renderOptions = () => {
    if (!question.options || question.options.length === 0) {
      return null;
    }

    if (question.type === 'MULTIPLE_CHOICE' || question.type === 'TRUE_FALSE') {
      return (
        <RadioGroup
          value={selectedAnswer?.selectedOptions?.[0]}
          onValueChange={handleAnswerChange}
          disabled={isPaused}
          className="space-y-3"
        >
          {question.options.map((option: any) => (
            <div
              key={option.key}
              className={cn(
                "flex items-start gap-3 p-3 rounded-lg border transition-colors",
                selectedAnswer?.selectedOptions?.[0] === option.key && "bg-blue-50 border-blue-200",
                feedback && feedback.correctAnswer?.includes(option.key) && "bg-green-50 border-green-200",
                feedback && !feedback.correctAnswer?.includes(option.key) && 
                  selectedAnswer?.selectedOptions?.includes(option.key) && "bg-red-50 border-red-200"
              )}
            >
              <RadioGroupItem value={option.key} id={`option-${option.key}`} />
              <Label htmlFor={`option-${option.key}`} className="flex-1 cursor-pointer">
                <span className="font-medium">{option.key}:</span> {option.text}
                {option.media && (
                  <img
                    src={option.media.url}
                    alt={`Option ${option.key}`}
                    className="mt-2 max-w-full h-auto rounded-md max-h-32 object-contain"
                  />
                )}
              </Label>
              {feedback && feedback.correctAnswer?.includes(option.key) && (
                <Check className="h-5 w-5 text-green-600" />
              )}
              {feedback && !feedback.correctAnswer?.includes(option.key) && 
                selectedAnswer?.selectedOptions?.includes(option.key) && (
                <X className="h-5 w-5 text-red-600" />
              )}
            </div>
          ))}
        </RadioGroup>
      );
    }

    if (question.type === 'MULTIPLE_SELECT') {
      return (
        <div className="space-y-3">
          {question.options.map((option: any) => (
            <div
              key={option.key}
              className={cn(
                "flex items-start gap-3 p-3 rounded-lg border transition-colors",
                selectedAnswer?.selectedOptions?.includes(option.key) && "bg-blue-50 border-blue-200"
              )}
            >
              <Checkbox
                id={`option-${option.key}`}
                checked={selectedAnswer?.selectedOptions?.includes(option.key)}
                onCheckedChange={() => handleAnswerChange(option.key)}
                disabled={isPaused}
              />
              <Label htmlFor={`option-${option.key}`} className="flex-1 cursor-pointer">
                <span className="font-medium">{option.key}:</span> {option.text}
              </Label>
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const renderTextInput = () => {
    if (question.type === 'SHORT_ANSWER') {
      return (
        <Textarea
          value={selectedAnswer?.text || ''}
          onChange={(e) => handleAnswerChange(e.target.value)}
          placeholder="Type your answer here..."
          disabled={isPaused}
          rows={3}
        />
      );
    }

    if (question.type === 'ESSAY') {
      return (
        <Textarea
          value={selectedAnswer?.text || ''}
          onChange={(e) => handleAnswerChange(e.target.value)}
          placeholder="Type your essay here..."
          disabled={isPaused}
          rows={10}
        />
      );
    }

    return null;
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              Question {questionNumber}
              {isFlagged && <Flag className="h-5 w-5 text-orange-500 fill-orange-500" />}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{question.type?.replace('_', ' ')}</Badge>
              <Badge
                variant={
                  question.difficulty === 'EASY' ? 'default' :
                  question.difficulty === 'MEDIUM' ? 'secondary' : 'destructive'
                }
              >
                {question.difficulty}
              </Badge>
              <Badge variant="outline" className="font-mono">
                {question.points} {question.points === 1 ? 'point' : 'points'}
              </Badge>
            </div>
          </div>
          <CardDescription>
            <span className="text-gray-600">{question.sourceExam.title}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Question Text */}
          <div className="text-lg leading-relaxed">{question.text}</div>

          {/* Question Media */}
          {question.media && (
            <div className="my-4">
              <img
                src={question.media.url}
                alt="Question media"
                className="max-w-full h-auto rounded-lg"
              />
            </div>
          )}

          {/* Answer Options or Text Input */}
          {renderOptions()}
          {renderTextInput()}

          {/* Practice Mode Feedback */}
          {feedback && practiceMode && (
            <Alert className={feedback.correctAnswer ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}>
              <Lightbulb className={cn(
                "h-4 w-4",
                feedback.correctAnswer ? "text-green-600" : "text-red-600"
              )} />
              <AlertDescription className={feedback.correctAnswer ? "text-green-800" : "text-red-800"}>
                <p className="font-medium mb-2">
                  {feedback.correctAnswer ? "Correct Answer! ✓" : "Incorrect ✗"}
                </p>
                <p className="text-sm mb-2">
                  <strong>Correct answer:</strong> {feedback.correctAnswer?.join(', ')}
                </p>
                {feedback.explanation && (
                  <p className="text-sm">{feedback.explanation}</p>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleFlag}
              disabled={flagging || isPaused}
              className={isFlagged ? "text-orange-600 border-orange-300" : ""}
            >
              <Flag className={cn("h-4 w-4 mr-2", isFlagged && "fill-orange-600")} />
              {isFlagged ? "Unflag" : "Flag for Review"}
            </Button>

            <Button
              onClick={handleSubmitAnswer}
              disabled={!selectedAnswer || submitting || isPaused}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {question.isAnswered ? "Update Answer" : "Save Answer"}
            </Button>
          </div>

          {question.isAnswered && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <Check className="h-4 w-4" />
              Answer saved
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}