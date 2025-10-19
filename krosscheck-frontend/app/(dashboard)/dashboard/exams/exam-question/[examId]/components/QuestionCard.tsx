import { ExamQuestion } from '@/lib/services/exam-questions.service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Edit, Trash2, MoreVertical, ArrowUp, ArrowDown, Loader2 } from 'lucide-react';

interface QuestionCardProps {
  examQuestion: ExamQuestion;
  index: number;
  totalQuestions: number;
  isDeleting: boolean;
  onEdit: (question: ExamQuestion) => void;
  onRemove: (examQuestionId: string) => void;
  onReorder: (examQuestionId: string, direction: 'up' | 'down') => void;
}

export function QuestionCard({ 
  examQuestion, 
  index, 
  totalQuestions, 
  isDeleting, 
  onEdit, 
  onRemove, 
  onReorder 
}: QuestionCardProps) {
  return (
    <Card key={examQuestion.id} className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-sm">
                #{examQuestion.order}
              </Badge>
              <Badge variant="secondary" className="text-sm">
                {examQuestion.points} pts
              </Badge>
              {examQuestion.question?.difficulty && (
                <Badge variant={
                  examQuestion.question.difficulty === 'easy' ? 'success' :
                    examQuestion.question.difficulty === 'medium' ? 'warning' : 'destructive'
                }>
                  {examQuestion.question.difficulty}
                </Badge>
              )}
            </div>
            <CardTitle className="text-xl">
              {examQuestion.question?.text || 'Unknown Question'}
            </CardTitle>
            <CardDescription>
              Type: {examQuestion.question?.type || 'N/A'}
              {examQuestion.question?.tags && examQuestion.question.tags.length > 0 && (
                <span className="ml-2">
                  Tags: {examQuestion.question.tags.join(', ')}
                </span>
              )}
            </CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" disabled={isDeleting}>
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MoreVertical className="h-4 w-4" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(examQuestion)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onReorder(examQuestion.id, 'up')}
                disabled={index === 0}
              >
                <ArrowUp className="h-4 w-4 mr-2" />
                Move Up
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onReorder(examQuestion.id, 'down')}
                disabled={index === totalQuestions - 1}
              >
                <ArrowDown className="h-4 w-4 mr-2" />
                Move Down
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onRemove(examQuestion.id)}
                className="text-red-600"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <QuestionContent examQuestion={examQuestion} />
      </CardContent>
    </Card>
  );
}

function QuestionContent({ examQuestion }: { examQuestion: ExamQuestion }) {
  const renderOptions = () => {
    if (!examQuestion.question?.options) return null;

    const options = examQuestion.question.options;

    if (Array.isArray(options) && options.length > 0) {
      return (
        <div className="text-sm text-gray-600">
          <strong>Options:</strong>
          <div className="mt-2 space-y-2">
            {options.map((option: any) => (
              <div key={option.key} className="flex items-start gap-2 p-2 bg-gray-50 rounded">
                <strong className="min-w-6">{option.key}:</strong>
                <div className="flex-1">
                  <div>{option.text}</div>
                  {option.media?.url && (
                    <div className="mt-1 text-xs text-blue-600">
                      <span>Media: {option.media.type}</span>
                      {option.media.type === 'image' && (
                        <img 
                          src={option.media.url} 
                          alt={`Option ${option.key}`}
                          className="mt-1 max-w-xs max-h-20 object-contain rounded border"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Handle object structure fallback
    if (typeof options === 'object' && Object.keys(options).length > 0) {
      return (
        <div className="text-sm text-gray-600">
          <strong>Options:</strong>
          <ul className="list-disc list-inside mt-1">
            {Object.entries(options).map(([key, value]) => (
              <li key={key}>
                <strong>{key}:</strong> {String(value)}
              </li>
            ))}
          </ul>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-2">
      {renderOptions()}

      {examQuestion.question?.correctAnswer && (
        <div className="text-sm text-gray-600">
          <strong>Correct Answer:</strong>{' '}
          {Array.isArray(examQuestion.question.correctAnswer)
            ? examQuestion.question.correctAnswer.join(', ')
            : String(examQuestion.question.correctAnswer)}
        </div>
      )}

      {examQuestion.question?.explanation && (
        <div className="text-sm text-gray-600">
          <strong>Explanation:</strong> {examQuestion.question.explanation}
        </div>
      )}

      <div className="text-xs text-gray-400">
        Added {new Date(examQuestion.createdAt).toLocaleDateString()}
      </div>
    </div>
  );
}