// components/shared/QuestionPalette.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Flag } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuestionPaletteProps {
  questions: Array<{
    id: string;
    isAnswered?: boolean;
    isFlagged?: boolean;
    sourceExam?: { title: string };
  }>;
  currentIndex: number;
  onNavigate: (index: number) => void;
  groupByExam?: boolean;
}

export function QuestionPalette({
  questions,
  currentIndex,
  onNavigate,
  groupByExam = false
}: QuestionPaletteProps) {
  const answeredCount = questions.filter(q => q.isAnswered).length;
  const flaggedCount = questions.filter(q => q.isFlagged).length;

  // Group questions by source exam if needed
  const groupedQuestions = groupByExam
    ? questions.reduce((groups, question, index) => {
        const examTitle = question.sourceExam?.title || 'Unknown';
        if (!groups[examTitle]) {
          groups[examTitle] = [];
        }
        groups[examTitle].push({ ...question, originalIndex: index });
        return groups;
      }, {} as Record<string, Array<any>>)
    : null;

  const renderQuestionButton = (question: any, index: number) => (
    <Button
      key={question.id}
      variant={index === currentIndex ? 'default' : 'outline'}
      size="sm"
      className={cn(
        'h-10 w-10 p-0 relative',
        question.isAnswered && 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200',
        question.isFlagged && 'ring-2 ring-orange-400'
      )}
      onClick={() => onNavigate(index)}
    >
      {index + 1}
      {question.isAnswered && (
        <CheckCircle className="h-3 w-3 absolute -top-1 -right-1 text-green-600" />
      )}
      {question.isFlagged && (
        <Flag className="h-3 w-3 absolute -bottom-1 -right-1 text-orange-600 fill-orange-600" />
      )}
    </Button>
  );

  return (
    <Card className="sticky top-4">
      <CardHeader>
        <CardTitle>Questions</CardTitle>
        <CardDescription className="space-y-1">
          <div className="flex items-center justify-between">
            <span>Answered:</span>
            <Badge variant="outline" className="bg-green-50">
              {answeredCount} / {questions.length}
            </Badge>
          </div>
          {flaggedCount > 0 && (
            <div className="flex items-center justify-between">
              <span>Flagged:</span>
              <Badge variant="outline" className="bg-orange-50">
                {flaggedCount}
              </Badge>
            </div>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="max-h-[600px] overflow-y-auto">
        {groupedQuestions ? (
          // Grouped view by exam
          <div className="space-y-4">
            {Object.entries(groupedQuestions).map(([examTitle, examQuestions]) => (
              <div key={examTitle} className="space-y-2">
                <h4 className="text-sm font-medium text-gray-700 sticky top-0 bg-white py-1">
                  {examTitle}
                </h4>
                <div className="grid grid-cols-5 gap-2">
                  {examQuestions.map((question) =>
                    renderQuestionButton(question, question.originalIndex)
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Flat view
          <div className="grid grid-cols-5 gap-2">
            {questions.map((question, index) =>
              renderQuestionButton(question, index)
            )}
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 pt-4 border-t space-y-2 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded border border-gray-300 bg-white" />
            <span>Not answered</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded border border-green-200 bg-green-100" />
            <span>Answered</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded border-2 border-orange-400 bg-white" />
            <span>Flagged for review</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}