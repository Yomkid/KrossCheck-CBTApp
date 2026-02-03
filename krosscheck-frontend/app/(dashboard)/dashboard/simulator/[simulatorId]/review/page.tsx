// app/dashboard/simulator/[simulatorId]/review/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { SimulatorReview } from '@/types/simulator';
import { EditorContentDisplay } from '@/components/ui/editor-content-display';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  CheckCircle,
  XCircle,
  Flag,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  Home,
  BarChart3,
  Filter,
  Loader2,
  Eye,
  EyeOff,
  BookOpen,
  Clock,
  Award,
  Target
} from 'lucide-react';

type FilterType = 'all' | 'correct' | 'incorrect' | 'flagged';

export default function SimulatorReviewPage() {
  const params = useParams();
  const router = useRouter();
  const simulatorId = params.simulatorId as string;
  const { toast } = useToast();

  const [review, setReview] = useState<SimulatorReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [filter, setFilter] = useState<FilterType>('all');
  const [showExplanations, setShowExplanations] = useState(true);

  useEffect(() => {
    loadReview();
  }, [simulatorId]);

  const loadReview = async () => {
    try {
      setLoading(true);
      const data = await simulatorService.getReview(simulatorId);
      setReview(data);
    } catch (error: any) {
      console.error('Error loading review:', error);
      toast({
        title: "Error loading review",
        description: error.response?.data?.message || 'Failed to load review',
        variant: "destructive"
      });
      router.push(`/dashboard/simulator/${simulatorId}/results`);
    } finally {
      setLoading(false);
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

  if (!review) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Review not available</h1>
          <p className="text-gray-600">Unable to load review data</p>
        </div>
      </div>
    );
  }

  // Filter questions
  const filteredQuestions = review.questions.filter(q => {
    switch (filter) {
      case 'correct':
        return q.isCorrect;
      case 'incorrect':
        return !q.isCorrect;
      case 'flagged':
        return q.isFlagged;
      default:
        return true;
    }
  });

  const currentQuestion = filteredQuestions[currentIndex];
  const totalFiltered = filteredQuestions.length;

  // Statistics
  const totalQuestions = review.questions.length;
  const correctCount = review.questions.filter(q => q.isCorrect).length;
  const incorrectCount = totalQuestions - correctCount;
  const flaggedCount = review.questions.filter(q => q.isFlagged).length;

  const navigateQuestion = (index: number) => {
    if (index >= 0 && index < totalFiltered) {
      setCurrentIndex(index);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'EASY': return 'bg-green-100 text-green-800 border-green-200';
      case 'MEDIUM': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'HARD': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const renderOptions = (question: any) => {
    const questionType = question.type || 'MULTIPLE_CHOICE';
    
    if (questionType === 'TRUE_FALSE') {
      return (
        <div className="space-y-3">
          {['True', 'False'].map((option) => {
            const isUserAnswer = question.userAnswer?.includes(option);
            const isCorrect = question.correctAnswer?.includes(option);
            
            return (
              <div
                key={option}
                className={`p-4 rounded-lg border-2 transition-all ${
                  isCorrect
                    ? 'bg-green-50 border-green-500'
                    : isUserAnswer && !isCorrect
                    ? 'bg-red-50 border-red-500'
                    : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {isCorrect && (
                      <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                    )}
                    {isUserAnswer && !isCorrect && (
                      <XCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                    )}
                    <span className={`font-medium ${
                      isCorrect ? 'text-green-900' : isUserAnswer ? 'text-red-900' : 'text-gray-900'
                    }`}>
                      {option}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {isUserAnswer && (
                      <Badge variant="outline" className="text-xs">
                        Your Answer
                      </Badge>
                    )}
                    {isCorrect && (
                      <Badge className="bg-green-600 text-xs">
                        Correct
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (questionType === 'SHORT_ANSWER' || questionType === 'ESSAY') {
      return (
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-blue-50 border-2 border-blue-200">
            <p className="text-sm font-medium text-blue-900 mb-2">Your Answer:</p>
            <EditorContentDisplay
              content={question.userAnswer?.[0] || 'No answer provided'}
              format="auto-detect"
              className="prose prose-sm max-w-none"
              showTooltip={false}
              allowBasicFormatting={true}
            />
          </div>
          
          <div className="p-4 rounded-lg bg-green-50 border-2 border-green-500">
            <p className="text-sm font-medium text-green-900 mb-2">
              {question.isCorrect ? '✓ Correct Answer' : 'Expected Answer:'}
            </p>
            <EditorContentDisplay
              content={question.correctAnswer?.[0] || 'N/A'}
              format="auto-detect"
              className="prose prose-sm max-w-none"
              showTooltip={false}
              allowBasicFormatting={true}
            />
          </div>
        </div>
      );
    }

    // MULTIPLE_CHOICE or MULTIPLE_SELECT
    return (
      <div className="space-y-3">
        {question.options?.map((option: any, idx: number) => {
          const optionLetter = String.fromCharCode(65 + idx); // A, B, C, D...
          const isUserAnswer = question.userAnswer?.includes(optionLetter);
          const isCorrect = question.correctAnswer?.includes(optionLetter);

          return (
            <div
              key={idx}
              className={`p-4 rounded-lg border-2 transition-all ${
                isCorrect
                  ? 'bg-green-50 border-green-500'
                  : isUserAnswer && !isCorrect
                  ? 'bg-red-50 border-red-500'
                  : 'bg-white border-gray-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center font-semibold">
                  {optionLetter}
                </div>
                <div className="flex-1 min-w-0">
                  <EditorContentDisplay
                    content={option.text}
                    format="auto-detect"
                    className="prose prose-sm max-w-none"
                    showTooltip={false}
                    allowBasicFormatting={true}
                  />
                  {option.imageUrl && (
                    <img 
                      src={option.imageUrl} 
                      alt={`Option ${optionLetter}`}
                      className="mt-2 max-w-full h-auto rounded"
                    />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {isCorrect && (
                    <div className="flex items-center gap-1 text-green-600">
                      <CheckCircle className="h-5 w-5" />
                      <span className="text-xs font-medium">Correct</span>
                    </div>
                  )}
                  {isUserAnswer && !isCorrect && (
                    <div className="flex items-center gap-1 text-red-600">
                      <XCircle className="h-5 w-5" />
                      <span className="text-xs font-medium">Your Choice</span>
                    </div>
                  )}
                  {isUserAnswer && isCorrect && (
                    <Badge className="bg-green-600 text-xs">
                      Your Answer ✓
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Review Answers</h1>
            <p className="text-gray-600 mt-1">
              Review all questions with correct answers and explanations
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push(`/dashboard/simulator/${simulatorId}/results`)}
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              <span className="hidden md:inline">View Results</span>
              <span className="md:hidden">Results</span>
            </Button>
            <Button onClick={() => router.push('/dashboard/simulator')}>
              <Home className="h-4 w-4 mr-2" />
              <span className="hidden md:inline">Dashboard</span>
              <span className="md:hidden">Home</span>
            </Button>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <Card className="bg-white">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="h-4 w-4 text-blue-600" />
                <p className="text-xs text-gray-600">Total</p>
              </div>
              <p className="text-2xl font-bold text-gray-900">{totalQuestions}</p>
            </CardContent>
          </Card>

          <Card className="bg-green-50 border-green-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <p className="text-xs text-green-700">Correct</p>
              </div>
              <p className="text-2xl font-bold text-green-900">{correctCount}</p>
            </CardContent>
          </Card>

          <Card className="bg-red-50 border-red-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <XCircle className="h-4 w-4 text-red-600" />
                <p className="text-xs text-red-700">Incorrect</p>
              </div>
              <p className="text-2xl font-bold text-red-900">{incorrectCount}</p>
            </CardContent>
          </Card>

          <Card className="bg-orange-50 border-orange-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Flag className="h-4 w-4 text-orange-600" />
                <p className="text-xs text-orange-700">Flagged</p>
              </div>
              <p className="text-2xl font-bold text-orange-900">{flaggedCount}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filter Tabs */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <Tabs value={filter} onValueChange={(v) => { setFilter(v as FilterType); setCurrentIndex(0); }} className="w-full md:w-auto">
                <TabsList className="grid w-full grid-cols-4 md:w-auto">
                  <TabsTrigger value="all" className="text-xs md:text-sm">
                    All ({totalQuestions})
                  </TabsTrigger>
                  <TabsTrigger value="correct" className="text-xs md:text-sm">
                    <CheckCircle className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                    {correctCount}
                  </TabsTrigger>
                  <TabsTrigger value="incorrect" className="text-xs md:text-sm">
                    <XCircle className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                    {incorrectCount}
                  </TabsTrigger>
                  <TabsTrigger value="flagged" className="text-xs md:text-sm">
                    <Flag className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                    {flaggedCount}
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowExplanations(!showExplanations)}
              >
                {showExplanations ? (
                  <><EyeOff className="h-4 w-4 mr-2" /> Hide Explanations</>
                ) : (
                  <><Eye className="h-4 w-4 mr-2" /> Show Explanations</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Question {currentIndex + 1} of {totalFiltered}</span>
            <span>{Math.round(((currentIndex + 1) / totalFiltered) * 100)}% reviewed</span>
          </div>
          <Progress value={((currentIndex + 1) / totalFiltered) * 100} className="h-2" />
        </div>

        {/* Question Card */}
        {currentQuestion && (
          <Card className="border-2">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 border-b">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      Question {currentIndex + 1}
                    </Badge>
                    <Badge className={getDifficultyColor(currentQuestion.difficulty)}>
                      {currentQuestion.difficulty}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {currentQuestion.type?.replace('_', ' ')}
                    </Badge>
                    {currentQuestion.points && (
                      <Badge variant="outline" className="text-xs">
                        <Award className="h-3 w-3 mr-1" />
                        {currentQuestion.points} pts
                      </Badge>
                    )}
                    {currentQuestion.isFlagged && (
                      <Badge className="bg-orange-100 text-orange-800 text-xs">
                        <Flag className="h-3 w-3 mr-1" />
                        Flagged
                      </Badge>
                    )}
                  </div>
                  {currentQuestion.exam?.title && (
                    <p className="text-sm text-gray-600">
                      <Target className="h-3 w-3 inline mr-1" />
                      {currentQuestion.exam.title}
                    </p>
                  )}
                </div>
                <div className={`px-4 py-2 rounded-lg border-2 ${
                  currentQuestion.isCorrect
                    ? 'bg-green-50 border-green-500'
                    : 'bg-red-50 border-red-500'
                }`}>
                  <div className="flex items-center gap-2">
                    {currentQuestion.isCorrect ? (
                      <>
                        <CheckCircle className="h-5 w-5 text-green-600" />
                        <span className="font-semibold text-green-900">Correct</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-red-600" />
                        <span className="font-semibold text-red-900">Incorrect</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 md:p-6 space-y-6">
              {/* Question Text */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">Question:</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <EditorContentDisplay
                    content={currentQuestion.text}
                    format="auto-detect"
                    className="prose prose-sm max-w-none"
                    showTooltip={false}
                    allowBasicFormatting={true}
                  />
                  {currentQuestion.imageUrl && (
                    <img 
                      src={currentQuestion.imageUrl} 
                      alt="Question" 
                      className="mt-3 max-w-full h-auto rounded-lg border"
                    />
                  )}
                </div>
              </div>

              {/* Options */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">Answer Options:</h3>
                {renderOptions(currentQuestion)}
              </div>

              {/* Explanation */}
              {showExplanations && currentQuestion.explanation && (
                <Alert className="bg-blue-50 border-blue-200">
                  <Lightbulb className="h-5 w-5 text-blue-600" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-semibold text-blue-900">Explanation:</p>
                      <EditorContentDisplay
                        content={currentQuestion.explanation}
                        format="auto-detect"
                        className="prose prose-sm max-w-none text-blue-800"
                        showTooltip={false}
                        allowBasicFormatting={true}
                      />
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Tags */}
              {currentQuestion.tags && currentQuestion.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <span className="text-sm text-gray-600">Topics:</span>
                  {currentQuestion.tags.map((tag, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between gap-4">
          <Button
            variant="outline"
            onClick={() => navigateQuestion(currentIndex - 1)}
            disabled={currentIndex === 0}
            className="flex-1 md:flex-none"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          <div className="hidden md:flex items-center gap-2">
            <span className="text-sm text-gray-600">
              {currentIndex + 1} / {totalFiltered}
            </span>
          </div>

          <Button
            onClick={() => navigateQuestion(currentIndex + 1)}
            disabled={currentIndex === totalFiltered - 1}
            className="flex-1 md:flex-none"
          >
            Next
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>

        {/* Quick Jump Navigation (Desktop) */}
        <Card className="hidden md:block">
          <CardHeader>
            <CardTitle className="text-lg">Quick Jump</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-10 gap-2">
              {filteredQuestions.map((q, idx) => (
                <Button
                  key={idx}
                  variant={idx === currentIndex ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative ${
                    q.isCorrect
                      ? 'border-green-500 hover:bg-green-50'
                      : 'border-red-500 hover:bg-red-50'
                  }`}
                >
                  {idx + 1}
                  {q.isFlagged && (
                    <Flag className="h-3 w-3 absolute -top-1 -right-1 text-orange-600" />
                  )}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Empty State */}
        {totalFiltered === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Filter className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No questions found
              </h3>
              <p className="text-gray-600">
                Try changing the filter to see questions
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}