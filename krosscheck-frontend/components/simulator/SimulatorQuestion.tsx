// components/simulator/SimulatorQuestion.tsx - Fix practice mode feedback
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
import { Flag, Check, X, Lightbulb, Loader2, Clock, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SimulatorQuestionProps {
  simulatorId: string;
  question: SimulatorQuestionType;
  questionNumber: number;
  practiceMode: boolean;
  isPaused: boolean;
  onAnswerChange: (questionId: string, answerId: string) => void;
}

// Local storage to track answers
const getStoredAnswer = (simulatorId: string, questionId: string) => {
  const key = `simulator-${simulatorId}-${questionId}`;
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : null;
};

const setStoredAnswer = (simulatorId: string, questionId: string, answer: any) => {
  const key = `simulator-${simulatorId}-${questionId}`;
  localStorage.setItem(key, JSON.stringify(answer));
};

export function SimulatorQuestion({
  simulatorId,
  question,
  questionNumber,
  practiceMode,
  isPaused,
  onAnswerChange
}: SimulatorQuestionProps) {
  const { toast } = useToast();
  const [selectedAnswer, setSelectedAnswer] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<any>(null);
  const [isFlagged, setIsFlagged] = useState(question.isFlagged);
  const [flagging, setFlagging] = useState(false);
  const [autoSaveTimer, setAutoSaveTimer] = useState<NodeJS.Timeout | null>(null);
  const [hasChanged, setHasChanged] = useState(false);

  // Initialize selected answer
  useEffect(() => {
    setFeedback(null);
    setIsFlagged(question.isFlagged);
    setHasChanged(false);
    
    const storedAnswer = getStoredAnswer(simulatorId, question.id);
    if (storedAnswer) {
      setSelectedAnswer(storedAnswer);
    } else if (question.isAnswered) {
      setSelectedAnswer({ selectedOptions: ['answered'] });
    } else {
      setSelectedAnswer(null);
    }
  }, [simulatorId, question.id, question.isFlagged, question.isAnswered]);

  // Auto-save when answer changes
  useEffect(() => {
    if (!hasChanged || !selectedAnswer || isPaused || saving) return;

    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
    }

    const timer = setTimeout(() => {
      handleAutoSave();
    }, 500);

    setAutoSaveTimer(timer);

    return () => {
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
      }
    };
  }, [selectedAnswer, hasChanged]);

  const handleAutoSave = async () => {
    if (!selectedAnswer || isPaused || saving) return;

    try {
      setSaving(true);
      
      // Store locally
      setStoredAnswer(simulatorId, question.id, selectedAnswer);
      
      // Submit to API
      const responseData = {
        questionId: question.id,
        response: selectedAnswer
      };

      const result = await simulatorService.submitAnswer(simulatorId, responseData);

      // Notify parent
      if (selectedAnswer.selectedOptions?.[0]) {
        onAnswerChange(question.id, selectedAnswer.selectedOptions[0]);
      } else if (selectedAnswer.text) {
        onAnswerChange(question.id, 'text_answer');
      }

      // ✅ FIXED: Show feedback in practice mode
      if (practiceMode && result.feedback) {
        setFeedback({
          isCorrect: result.isCorrect,
          correctAnswer: result.feedback.correctAnswer,
          explanation: result.feedback.explanation,
          difficulty: result.feedback.difficulty,
          tags: result.feedback.tags
        });

        // Show toast with immediate feedback
        toast({
          title: result.isCorrect ? "Correct! ✓" : "Incorrect ✗",
          description: result.feedback.explanation?.substring(0, 100) + (result.feedback.explanation?.length > 100 ? '...' : ''),
          duration: 4000,
          className: result.isCorrect 
            ? "bg-green-50 text-green-800 border-green-200" 
            : "bg-red-50 text-red-800 border-red-200"
        });
      } else {
        // Regular mode: just show saved
        toast({
          title: "Answer saved",
          description: "Your answer has been saved.",
          duration: 1500,
        });
      }

      setHasChanged(false);

    } catch (error: any) {
      console.error('Error saving answer:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to save answer",
        variant: "destructive",
        duration: 2000
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAnswerSelect = (value: any) => {
    if (isPaused) {
      toast({
        title: "Simulator is paused",
        description: "Resume to answer questions",
        variant: "destructive",
        duration: 2000
      });
      return;
    }

    let newSelectedAnswer;
    
    if (question.type === 'MULTIPLE_CHOICE' || question.type === 'TRUE_FALSE') {
      newSelectedAnswer = { selectedOptions: [value] };
    } else if (question.type === 'MULTIPLE_SELECT') {
      const current = selectedAnswer?.selectedOptions || [];
      const updated = current.includes(value)
        ? current.filter((v: string) => v !== value)
        : [...current, value];
      newSelectedAnswer = { selectedOptions: updated };
    } else if (question.type === 'SHORT_ANSWER' || question.type === 'ESSAY') {
      newSelectedAnswer = { text: value };
    }

    setSelectedAnswer(newSelectedAnswer);
    setHasChanged(true);
    setFeedback(null); // Clear previous feedback when user changes answer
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
        duration: 2000
      });
      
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
    if (!question.options) return null;

    let optionsArray;
    
    if (Array.isArray(question.options)) {
      optionsArray = question.options;
    } else if (typeof question.options === 'object') {
      optionsArray = Object.entries(question.options).map(([key, value]) => ({
        id: key,
        text: value
      }));
    } else {
      return null;
    }

    if (question.type === 'MULTIPLE_CHOICE' || question.type === 'TRUE_FALSE') {
      return (
        <RadioGroup
          value={selectedAnswer?.selectedOptions?.[0] || ''}
          onValueChange={handleAnswerSelect}
          disabled={isPaused || saving}
          className="space-y-3"
        >
          {optionsArray.map((option: any, index: number) => {
            const optionId = option.id || option.key || `option-${index}`;
            const optionText = option.text || option.value || option;
            const isSelected = selectedAnswer?.selectedOptions?.[0] === optionId;
            
            // Show correct/incorrect indicators in practice mode
            const isCorrect = practiceMode && feedback?.correctAnswer?.includes(optionId);
            const isIncorrect = practiceMode && isSelected && feedback && !feedback.correctAnswer?.includes(optionId);
            
            return (
              <div
                key={`option-${question.id}-${optionId}`}
                className={cn(
                  "flex items-start gap-3 p-3 rounded-lg border transition-all duration-200",
                  isSelected && "bg-blue-50 border-blue-200",
                  isCorrect && "bg-green-50 border-green-200",
                  isIncorrect && "bg-red-50 border-red-200",
                  !isPaused && !saving && "cursor-pointer hover:bg-gray-50"
                )}
                onClick={() => !isPaused && !saving && handleAnswerSelect(optionId)}
              >
                <div className="flex items-center h-5">
                  <RadioGroupItem 
                    value={optionId} 
                    id={`option-${question.id}-${optionId}`}
                    className="h-4 w-4"
                  />
                </div>
                <Label 
                  htmlFor={`option-${question.id}-${optionId}`} 
                  className="flex-1 cursor-pointer flex items-center gap-2"
                >
                  <span className="font-medium bg-gray-100 px-2 py-1 rounded text-sm min-w-6 text-center">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="flex-1">{optionText}</span>
                  {isCorrect && (
                    <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                  )}
                  {isIncorrect && (
                    <X className="h-5 w-5 text-red-600 flex-shrink-0" />
                  )}
                </Label>
              </div>
            );
          })}
        </RadioGroup>
      );
    }

    if (question.type === 'MULTIPLE_SELECT') {
      return (
        <div className="space-y-3">
          {optionsArray.map((option: any, index: number) => {
            const optionId = option.id || option.key || `option-${index}`;
            const optionText = option.text || option.value || option;
            const isSelected = selectedAnswer?.selectedOptions?.includes(optionId);
            
            // Show correct indicators in practice mode
            const isCorrect = practiceMode && feedback?.correctAnswer?.includes(optionId);
            
            return (
              <div
                key={`option-${question.id}-${optionId}`}
                className={cn(
                  "flex items-start gap-3 p-3 rounded-lg border transition-all duration-200",
                  isSelected && "bg-blue-50 border-blue-200",
                  isCorrect && "bg-green-50 border-green-200",
                  !isPaused && !saving && "cursor-pointer hover:bg-gray-50"
                )}
                onClick={() => !isPaused && !saving && handleAnswerSelect(optionId)}
              >
                <Checkbox
                  id={`option-${question.id}-${optionId}`}
                  checked={isSelected}
                  onCheckedChange={() => handleAnswerSelect(optionId)}
                  disabled={isPaused || saving}
                  className="h-4 w-4"
                />
                <Label 
                  htmlFor={`option-${question.id}-${optionId}`} 
                  className="flex-1 cursor-pointer flex items-center gap-2"
                >
                  <span className="font-medium bg-gray-100 px-2 py-1 rounded text-sm min-w-6 text-center">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="flex-1">{optionText}</span>
                  {isCorrect && (
                    <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                  )}
                </Label>
              </div>
            );
          })}
        </div>
      );
    }

    return null;
  };

  const renderTextInput = () => {
    if (question.type === 'SHORT_ANSWER' || question.type === 'ESSAY') {
      return (
        <div className="space-y-2">
          <Textarea
            value={selectedAnswer?.text || ''}
            onChange={(e) => handleAnswerSelect(e.target.value)}
            placeholder="Type your answer here..."
            disabled={isPaused || saving}
            rows={question.type === 'ESSAY' ? 6 : 3}
            className="resize-y min-h-[100px]"
          />
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center gap-2">
              {saving && (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Saving...</span>
                </>
              )}
            </div>
            {question.type === 'ESSAY' && (
              <div>Recommended: 250-500 words</div>
            )}
          </div>
          
          {/* Practice mode feedback for text answers */}
          {practiceMode && feedback && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-800 mb-1">Feedback</h4>
                  <p className="text-sm text-blue-700">{feedback.explanation || "Your answer has been submitted for review."}</p>
                  {feedback.tags && feedback.tags.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {feedback.tags.map((tag: string) => (
                        <Badge key={tag} variant="outline" className="bg-blue-100 text-blue-700 border-blue-300">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-4">
      <Card className="border-2 border-gray-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                Q{questionNumber}
              </span>
              {isFlagged && (
                <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                  <Flag className="h-3 w-3 mr-1" />
                  Flagged
                </Badge>
              )}
              {practiceMode && (
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                  <Lightbulb className="h-3 w-3 mr-1" />
                  Practice Mode
                </Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge 
                variant="outline" 
                className={cn(
                  question.difficulty === 'EASY' && "bg-green-50 text-green-700 border-green-200",
                  question.difficulty === 'MEDIUM' && "bg-yellow-50 text-yellow-700 border-yellow-200",
                  question.difficulty === 'HARD' && "bg-red-50 text-red-700 border-red-200"
                )}
              >
                {question.difficulty}
              </Badge>
              <Badge variant="secondary" className="font-mono">
                {question.points} {question.points === 1 ? 'point' : 'points'}
              </Badge>
              <Badge variant="outline">
                {question.type?.replace('_', ' ') || 'Question'}
              </Badge>
            </div>
          </div>
          
          <CardDescription className="text-sm">
            <span className="text-gray-600">
              From: {question.sourceExam?.title || 'Exam'}
            </span>
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Question Text */}
          <div className="prose max-w-none">
            <div className="text-lg leading-relaxed font-medium text-gray-800">
              {question.text}
            </div>
          </div>

          {/* Question Media */}
          {question.media && (
            <div className="my-4 border rounded-lg overflow-hidden">
              <img
                src={question.media.url}
                alt="Question media"
                className="max-w-full h-auto"
              />
              {question.media.caption && (
                <div className="px-4 py-2 bg-gray-50 text-sm text-gray-600 border-t">
                  {question.media.caption}
                </div>
              )}
            </div>
          )}

          {/* Answer Instructions */}
          <div className="bg-gray-50 p-4 rounded-lg border">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Lightbulb className="h-4 w-4 text-blue-600" />
              <span>
                {question.type === 'MULTIPLE_CHOICE' && "Select one correct answer"}
                {question.type === 'MULTIPLE_SELECT' && "Select all correct answers"}
                {question.type === 'TRUE_FALSE' && "Select True or False"}
                {question.type === 'SHORT_ANSWER' && "Type your answer"}
                {question.type === 'ESSAY' && "Write your answer in detail"}
                {!question.type && "Answer the question"}
              </span>
            </div>
          </div>

          {/* Answer Options or Text Input */}
          {renderOptions()}
          {renderTextInput()}

          {/* ✅ FIXED: Practice Mode Detailed Feedback */}
          {practiceMode && feedback && question.type !== 'ESSAY' && question.type !== 'SHORT_ANSWER' && (
            <Alert className={cn(
              "transition-all duration-300",
              feedback.isCorrect 
                ? "bg-green-50 border-green-200" 
                : "bg-red-50 border-red-200"
            )}>
              <div className="flex items-start gap-3">
                {feedback.isCorrect ? (
                  <Check className="h-5 w-5 text-green-600 mt-0.5" />
                ) : (
                  <X className="h-5 w-5 text-red-600 mt-0.5" />
                )}
                <AlertDescription className={feedback.isCorrect ? "text-green-800" : "text-red-800"}>
                  <div className="space-y-2">
                    <p className="font-medium">
                      {feedback.isCorrect ? "Correct Answer ✓" : "Incorrect ✗"}
                    </p>
                    
                    {/* Show correct answer(s) */}
                    {feedback.correctAnswer && feedback.correctAnswer.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm font-medium mb-1">Correct answer{feedback.correctAnswer.length > 1 ? 's' : ''}:</p>
                        <div className="flex flex-wrap gap-2">
                          {feedback.correctAnswer.map((answer: string) => (
                            <Badge key={answer} variant="outline" className="bg-white">
                              {answer}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Show explanation */}
                    {feedback.explanation && (
                      <div className="mt-2">
                        <p className="text-sm font-medium mb-1">Explanation:</p>
                        <p className="text-sm">{feedback.explanation}</p>
                      </div>
                    )}
                    
                    {/* Show difficulty and tags */}
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-opacity-20 border-gray-400">
                      {feedback.difficulty && (
                        <Badge variant="outline" className="bg-white">
                          Difficulty: {feedback.difficulty}
                        </Badge>
                      )}
                      {feedback.tags && feedback.tags.map((tag: string) => (
                        <Badge key={tag} variant="outline" className="bg-white">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </AlertDescription>
              </div>
            </Alert>
          )}

          {/* Status Bar */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleToggleFlag}
                disabled={flagging || isPaused || saving}
                className={cn(
                  isFlagged 
                    ? "text-orange-600 border-orange-300 bg-orange-50 hover:bg-orange-100" 
                    : "text-gray-600"
                )}
              >
                <Flag className={cn(
                  "h-4 w-4 mr-2",
                  isFlagged && "fill-orange-600 text-orange-600"
                )} />
                {flagging ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : isFlagged ? (
                  "Unflag"
                ) : (
                  "Flag"
                )}
              </Button>

              {(question.isAnswered || selectedAnswer) && !hasChanged && !saving && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <Check className="h-4 w-4" />
                  <span>Answer saved</span>
                </div>
              )}

              {saving && (
                <div className="flex items-center gap-2 text-sm text-blue-600">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Saving...</span>
                </div>
              )}
            </div>

            <div className="text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>Auto-saves when selected</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}