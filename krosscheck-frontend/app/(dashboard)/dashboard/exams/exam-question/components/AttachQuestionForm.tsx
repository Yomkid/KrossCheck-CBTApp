// components/AttachQuestionForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { questionsService } from '@/lib/services/questions.service';
import { AttachQuestionDto, examQuestionsService } from '@/lib/services/exam-questions.service';
import { Loader2, AlertCircle, Search, Check, Plus, X, ChevronDown, ChevronUp } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/system/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/system/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface AttachQuestionFormProps {
  orgId: string;
  examId: string;
  onSubmit: (results: { success: any[], failures: any[] }) => void;
  onCancel: () => void;
}

interface QuestionWithSelection {
  id: string;
  text: string;
  type: string;
  difficulty?: string;
  tags: string[];
  points: number;
  order: number;
  selected: boolean;
}

export function AttachQuestionForm({ orgId, examId, onSubmit, onCancel }: AttachQuestionFormProps) {
  const [questions, setQuestions] = useState<QuestionWithSelection[]>([]);
  const [filteredQuestions, setFilteredQuestions] = useState<QuestionWithSelection[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [defaultPoints, setDefaultPoints] = useState<number>(1);
  const [autoOrder, setAutoOrder] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [allTypes, setAllTypes] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [resultsDialogOpen, setResultsDialogOpen] = useState(false);
  const [attachResults, setAttachResults] = useState<{ success: any[], failures: any[] }>({ success: [], failures: [] });

  useEffect(() => {
    loadAvailableQuestions();
  }, [orgId]);

  useEffect(() => {
    filterQuestions();
  }, [questions, searchTerm, typeFilter, difficultyFilter, tagFilter]);

  const loadAvailableQuestions = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await questionsService.list(orgId, {});

      let questionsArray = [];

      if (Array.isArray(response)) {
        questionsArray = response;
      } else if (response && typeof response === 'object') {
        // Check the actual response structure
        if ('items' in response && Array.isArray(response.items)) {
          questionsArray = response.items;
        } else if ('data' in response && Array.isArray(response.data)) {
          questionsArray = response.data;
        } else if ('questions' in response && Array.isArray(response.questions)) {
          questionsArray = response.questions;
        } else {
          // Check if any property is an array
          questionsArray = Object.values(response).find(val => Array.isArray(val)) || [];
        }
      }

      // For debugging, log the response structure
      console.log('Questions response:', response);
      console.log('Extracted questions:', questionsArray);

      const formattedQuestions: QuestionWithSelection[] = questionsArray.map((q: any) => ({
        id: q.id,
        text: q.text || q.title || `Question ${q.id}`,
        type: q.type || 'unknown',
        difficulty: q.difficulty,
        tags: q.tags || [],
        points: defaultPoints,
        order: q.order || 0, // Add order from question if exists
        selected: false
      }));

      setQuestions(formattedQuestions);

      // Extract unique tags and types
      const tags = new Set<string>();
      const types = new Set<string>();

      formattedQuestions.forEach(q => {
        q.tags.forEach(tag => tags.add(tag));
        types.add(q.type);
      });

      setAllTags(Array.from(tags));
      setAllTypes(Array.from(types));

    } catch (err: any) {
      console.error('Error loading questions:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const filterQuestions = () => {
    let filtered = questions;

    if (searchTerm) {
      filtered = filtered.filter(q =>
        q.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(q => q.type === typeFilter);
    }

    if (difficultyFilter !== 'all') {
      filtered = filtered.filter(q => q.difficulty === difficultyFilter);
    }

    if (tagFilter !== 'all') {
      filtered = filtered.filter(q => q.tags.includes(tagFilter));
    }

    setFilteredQuestions(filtered);
  };

  const toggleQuestionSelection = (questionId: string) => {
    setQuestions(prev => prev.map(q =>
      q.id === questionId ? { ...q, selected: !q.selected } : q
    ));
  };

  const selectAll = () => {
    setQuestions(prev => prev.map(q => ({ ...q, selected: true })));
  };

  const deselectAll = () => {
    setQuestions(prev => prev.map(q => ({ ...q, selected: false })));
  };

  // In your AttachQuestionForm component, update the handleSubmit function:
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selected = questions.filter(q => q.selected);

    if (selected.length === 0) {
      setError('Please select at least one question');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Don't modify order here - let backend handle it
      const attachData: AttachQuestionDto[] = selected.map((q, index) => {
        const dto: any = {
          questionId: q.id,
          points: q.points || 1
        };

        // ONLY send order if it's a valid number >= 1
        // If order is 0, undefined, or null, DON'T include it
        if (q.order && q.order >= 1) {
          dto.order = q.order;
        }

        // If autoOrder is enabled AND we don't have a valid order, use index+1
        if (autoOrder && (!q.order || q.order < 1)) {
          dto.order = index + 1;
        }

        return dto;
      });

      console.log('Sending data:', attachData);

      // Use the bulk endpoint
      const results = await examQuestionsService.attachBulk(orgId, examId, attachData);

      // All questions were successful with bulk endpoint
      setAttachResults({
        success: results,
        failures: []
      });

      onSubmit({
        success: results,
        failures: []
      });

    } catch (err: any) {
      console.error('Error in bulk attach operation:', err);

      // Handle bulk operation errors
      if (err.response?.status === 400) {
        setError(err.response?.data?.message || 'Failed to attach questions');
      } else {
        setError(err.message || 'Failed to attach questions');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateSelectedPoints = (points: number) => {
    setQuestions(prev => prev.map(q =>
      q.selected ? { ...q, points } : q
    ));
    setDefaultPoints(points);
  };

  const reorderSelected = (direction: 'up' | 'down', index: number) => {
    const selected = questions.filter(q => q.selected);
    if (selected.length <= 1) return;

    setQuestions(prev => {
      const newQuestions = [...prev];

      // Get the IDs of selected questions in current order
      const selectedIds = selected.map(q => q.id);

      if (direction === 'up' && index > 0) {
        // Swap orders for the two selected questions
        const currentId = selectedIds[index];
        const prevId = selectedIds[index - 1];

        return newQuestions.map(q => {
          if (q.id === currentId) {
            return { ...q, order: selected[index - 1].order };
          }
          if (q.id === prevId) {
            return { ...q, order: selected[index].order };
          }
          return q;
        });
      } else if (direction === 'down' && index < selected.length - 1) {
        // Swap orders for the two selected questions
        const currentId = selectedIds[index];
        const nextId = selectedIds[index + 1];

        return newQuestions.map(q => {
          if (q.id === currentId) {
            return { ...q, order: selected[index + 1].order };
          }
          if (q.id === nextId) {
            return { ...q, order: selected[index].order };
          }
          return q;
        });
      }
      return newQuestions;
    });
  };

  const selectedCount = questions.filter(q => q.selected).length;
  const selectedQuestions = questions.filter(q => q.selected);

  return (
    <>
    <Button 
  type="button" 
  variant="outline" 
  onClick={async () => {
    // Test with minimal payload
    const testPayload = {
      questions: [
        {
          questionId: questions[0]?.id,
          points: 1
          // No order field
        }
      ]
    };
    
    console.log('Testing with:', testPayload);
    
    try {
      const result = await examQuestionsService.attachBulk(orgId, examId, testPayload.questions);
      console.log('Test success:', result);
    } catch (err: any) {
      console.error('Test error:', err.response?.data);
    }
  }}
>
  Test Minimal Payload
</Button>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>Add Questions tsddso Exam</Label>

          {error && (
            <Alert variant="destructive" className="py-2">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        {/* Filters Section */}
        <Card>
          <CardContent className="pt-6">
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="all">All Types</option>
                    {allTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Difficulty</Label>
                  <select
                    value={difficultyFilter}
                    onChange={(e) => setDifficultyFilter(e.target.value)}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Tags</Label>
                  <select
                    value={tagFilter}
                    onChange={(e) => setTagFilter(e.target.value)}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="all">All Tags</option>
                    {allTags.map(tag => (
                      <option key={tag} value={tag}>{tag}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">
                    {filteredQuestions.length} questions found
                  </span>
                  {selectedCount > 0 && (
                    <span className="text-sm text-blue-600">
                      ({selectedCount} selected)
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <Button type="button" variant="outline" size="sm" onClick={selectAll}>
                    Select All
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={deselectAll}>
                    Deselect All
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Questions List */}
        {loading ? (
          <div className="flex items-center justify-center p-8 border rounded-md">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Loading questions...
          </div>
        ) : filteredQuestions.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No questions found</h3>
              <p className="text-gray-500">
                {searchTerm || typeFilter !== 'all' || difficultyFilter !== 'all' || tagFilter !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'No questions available. Create questions first.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <ScrollArea className="h-64 border rounded-md">
            <div className="space-y-2 p-2">
              {filteredQuestions.map((question) => (
                <QuestionItem
                  key={question.id}
                  question={question}
                  onToggle={toggleQuestionSelection}
                  onPointsChange={(id, points) => {
                    setQuestions(prev => prev.map(q =>
                      q.id === id ? { ...q, points } : q
                    ));
                  }}
                />
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Selected Questions Preview */}
        {selectedCount > 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">
                    {selectedCount} question{selectedCount !== 1 ? 's' : ''} selected
                  </span>

                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Label htmlFor="points" className="text-sm">Points:</Label>
                      <Input
                        id="points"
                        type="number"
                        min="1"
                        value={defaultPoints}
                        onChange={(e) => updateSelectedPoints(Number(e.target.value))}
                        className="w-16 h-8"
                      />
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="auto-order"
                        checked={autoOrder}
                        onCheckedChange={setAutoOrder}
                      />
                      <Label htmlFor="auto-order" className="text-sm">
                        Auto-order
                      </Label>
                    </div>
                  </div>
                </div>

                {!autoOrder && (
                  <div className="space-y-2">
                    <Label>Manual Ordering:</Label>
                    <ScrollArea className="h-32 border rounded-md">
                      <div className="p-2 space-y-1">
                        {selectedQuestions.sort((a, b) => a.order - b.order).map((question, index) => (
                          <div key={question.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <span className="text-sm truncate">{question.text}</span>
                            <div className="flex items-center space-x-1">
                              <span className="text-xs text-gray-500">Order: {question.order}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => reorderSelected('up', index)}
                                disabled={index === 0}
                              >
                                <ChevronUp className="h-3 w-3" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => reorderSelected('down', index)}
                                disabled={index === selectedQuestions.length - 1}
                              >
                                <ChevronDown className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={selectedCount === 0 || submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Add {selectedCount > 0 ? `${selectedCount} Question${selectedCount !== 1 ? 's' : ''}` : 'Questions'}
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Results Dialog */}
      <Dialog open={resultsDialogOpen} onOpenChange={setResultsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Attachment Results</DialogTitle>
            <DialogDescription>
              {attachResults.success.length} questions added successfully, {attachResults.failures.length} failed.
            </DialogDescription>
          </DialogHeader>

          {attachResults.failures.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium text-destructive">Failed to attach:</h4>
              <ScrollArea className="h-32">
                {attachResults.failures.map((failure, index) => (
                  <div key={index} className="text-sm text-destructive p-2 bg-destructive/10 rounded">
                    Question {failure.dto.questionId}: {failure.error.message || 'Unknown error'}
                  </div>
                ))}
              </ScrollArea>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// Separate component for question items
function QuestionItem({ question, onToggle, onPointsChange }: {
  question: QuestionWithSelection;
  onToggle: (id: string) => void;
  onPointsChange: (id: string, points: number) => void;
}) {
  return (
    <div
      className={`p-3 border rounded-md cursor-pointer transition-colors ${question.selected
        ? 'bg-blue-50 border-blue-200'
        : 'hover:bg-gray-50'
        }`}
      onClick={() => onToggle(question.id)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            {question.selected ? (
              <Check className="h-4 w-4 text-blue-600" />
            ) : (
              <div className="h-4 w-4 border rounded" />
            )}
            <span className="font-medium">{question.text}</span>
            {question.selected && question.order > 0 && (
              <Badge variant="outline" className="text-xs">
                Order: {question.order}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mb-2">
            {question.selected ? (
              <Check className="h-4 w-4 text-blue-600" />
            ) : (
              <div className="h-4 w-4 border rounded" />
            )}
            <span className="font-medium">{question.text}</span>
          </div>

          <div className="flex flex-wrap gap-2 ml-6">
            <Badge variant="outline" className="text-xs">
              {question.type}
            </Badge>
            {question.difficulty && (
              <Badge variant={
                question.difficulty === 'easy' ? 'success' :
                  question.difficulty === 'medium' ? 'warning' : 'destructive'
              } className="text-xs">
                {question.difficulty}
              </Badge>
            )}
            {question.tags.slice(0, 3).map(tag => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
            {question.tags.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{question.tags.length - 3}
              </Badge>
            )}
          </div>
        </div>

        {question.selected && (
          <Input
            type="number"
            min="1"
            value={question.points}
            onChange={(e) => onPointsChange(question.id, Number(e.target.value))}
            className="w-16 h-8 text-sm"
            onClick={(e) => e.stopPropagation()}
          />
        )}
      </div>
    </div>
  );
}