'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Search, X } from 'lucide-react';
import { questionsService, type Question } from '@/lib/services/questions.service';
import { examQuestionsService, type AttachQuestionDto } from '@/lib/services/exam-questions.service';

interface AttachQuestionFormProps {
  orgId: string;
  examId: string;
  onSubmit: (results: { success: any[]; failures: any[] }) => void;
  onCancel: () => void;
}

export function AttachQuestionForm({ orgId, examId, onSubmit, onCancel }: AttachQuestionFormProps) {
  const [availableQuestions, setAvailableQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(new Set());
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAvailableQuestions();
  }, [orgId]);

  const loadAvailableQuestions = async () => {
    if (!orgId) return;

    setLoading(true);
    setError(null);
    try {
      // The response is { items: Question[]; total: number }
      const response = await questionsService.list(orgId, {});

      console.log('Response:', response); // Debug

      // Use response.items - that's what the service returns
      const questions = response.items || [];

      console.log('Loaded questions:', questions); // Debug log
      setAvailableQuestions(questions);
    } catch (err: any) {
      console.error('Error loading available questions:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleQuestionToggle = (questionId: string) => {
    setSelectedQuestions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(questionId)) {
        newSet.delete(questionId);
      } else {
        newSet.add(questionId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedQuestions.size === filteredQuestions.length) {
      setSelectedQuestions(new Set());
    } else {
      setSelectedQuestions(new Set(filteredQuestions.map(q => q.id)));
    }
  };

  const handleAttachQuestions = async () => {
    if (selectedQuestions.size === 0) return;

    setAttaching(true);
    setError(null);

    const success: any[] = [];
    const failures: any[] = [];

    try {
      // Convert Set to Array to maintain order
      const questionIds = Array.from(selectedQuestions);

      // Attach questions sequentially to maintain order
      for (let i = 0; i < questionIds.length; i++) {
        const questionId = questionIds[i];
        try {
          const dto: AttachQuestionDto = {
            questionId,
            points: 1, // Default points
            order: i + 1 // IMPORTANT: Add this - start from 1, not 0
          };

          console.log('Sending DTO:', dto);

          const attachedQuestion = await examQuestionsService.attach(orgId, examId, dto);
          success.push(attachedQuestion);
        } catch (err: any) {
          console.error(`Failed to attach question ${questionId}:`, err);
          console.error('Error response:', err.response?.data);

          failures.push({
            questionId,
            error: err.response?.data?.message || err.message || 'Failed to attach question'
          });
        }
      }

      onSubmit({ success, failures });
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to attach questions');
    } finally {
      setAttaching(false);
    }
  };

  // Ensure availableQuestions is always an array before filtering
  const filteredQuestions = Array.isArray(availableQuestions)
    ? availableQuestions.filter(question =>
      question.text?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      question.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    : [];

  const hasSelectedAll = selectedQuestions.size > 0 && selectedQuestions.size === filteredQuestions.length;

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search questions by text or tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="select-all"
              checked={hasSelectedAll && filteredQuestions.length > 0}
              onCheckedChange={handleSelectAll}
              disabled={filteredQuestions.length === 0}
            />
            <Label htmlFor="select-all" className="text-sm">
              {hasSelectedAll ? 'Deselect all' : 'Select all'}
            </Label>
          </div>
          <div className="text-sm text-gray-500">
            {selectedQuestions.size} question(s) selected
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <X className="h-4 w-4 text-red-600 mr-2" />
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchTerm ? 'No questions match your search' : 'No questions available'}
          </div>
        ) : (
          filteredQuestions.map((question) => (
            <QuestionItem
              key={question.id}
              question={question}
              isSelected={selectedQuestions.has(question.id)}
              onToggle={() => handleQuestionToggle(question.id)}
            />
          ))
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t">
        <Button variant="outline" onClick={onCancel} disabled={attaching}>
          Cancel
        </Button>
        <Button
          onClick={handleAttachQuestions}
          disabled={selectedQuestions.size === 0 || attaching}
        >
          {attaching ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Attaching...
            </>
          ) : (
            `Attach ${selectedQuestions.size} Question(s)`
          )}
        </Button>
      </div>
    </div>
  );
}

interface QuestionItemProps {
  question: Question;
  isSelected: boolean;
  onToggle: () => void;
}

function QuestionItem({ question, isSelected, onToggle }: QuestionItemProps) {
  return (
    <Card className={`cursor-pointer transition-colors ${isSelected ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-400'
      }`}>
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggle}
            className="mt-1"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 line-clamp-2">
                  {question.text || 'Untitled Question'}
                </p>
                <div className="flex items-center space-x-2 mt-2">
                  <Badge variant="outline" className="text-xs">
                    {question.type || 'N/A'}
                  </Badge>
                  {question.difficulty && (
                    <Badge variant={
                      question.difficulty === 'easy' ? 'success' :
                        question.difficulty === 'medium' ? 'warning' : 'destructive'
                    } className="text-xs">
                      {question.difficulty}
                    </Badge>
                  )}
                </div>
                {question.tags && question.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {question.tags.slice(0, 3).map((tag, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {question.tags.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{question.tags.length - 3} more
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}