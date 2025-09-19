// components/AttachQuestionForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { questionsService } from '@/lib/services/questions.service';
import { AttachQuestionDto } from '@/lib/services/exam-questions.service';
import { Loader2, AlertCircle, Search, Filter, X, Check, Plus, Minus } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/system/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/system/switch';

interface AttachQuestionFormProps {
  orgId: string;
  examId: string;
  onSubmit: (data: AttachQuestionDto[]) => void;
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
  const [selectedQuestions, setSelectedQuestions] = useState<QuestionWithSelection[]>([]);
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
        if (Array.isArray(response.items)) questionsArray = response.items;
        else if (Array.isArray(response.data)) questionsArray = response.data;
        else if (Array.isArray(response.questions)) questionsArray = response.questions;
        else questionsArray = Object.values(response).find(val => Array.isArray(val)) || [];
      }

      const formattedQuestions: QuestionWithSelection[] = questionsArray.map((q: any) => ({
        id: q.id,
        text: q.text || q.title || `Question ${q.id}`,
        type: q.type || 'unknown',
        difficulty: q.difficulty,
        tags: q.tags || [],
        points: defaultPoints,
        order: 0,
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

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(q =>
        q.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(q => q.type === typeFilter);
    }

    // Apply difficulty filter
    if (difficultyFilter !== 'all') {
      filtered = filtered.filter(q => q.difficulty === difficultyFilter);
    }

    // Apply tag filter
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selected = questions.filter(q => q.selected);

    if (selected.length === 0) {
      setError('Please select at least one question');
      return;
    }

    // Assign orders if auto-order is enabled
    const questionsWithOrder = autoOrder
      ? selected.map((q, index) => ({ ...q, order: index + 1 }))
      : selected;

    const submitData: AttachQuestionDto[] = questionsWithOrder.map(q => ({
      questionId: q.id,
      order: q.order,
      points: q.points
    }));

    onSubmit(submitData);
  };

  const updateSelectedPoints = (points: number) => {
    setQuestions(prev => prev.map(q =>
      q.selected ? { ...q, points } : q
    ));
    setDefaultPoints(points);
  };

  const selectedCount = questions.filter(q => q.selected).length;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Add Questions to Exam</Label>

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
              <div
                key={question.id}
                className={`p-3 border rounded-md cursor-pointer transition-colors ${question.selected
                    ? 'bg-blue-50 border-blue-200'
                    : 'hover:bg-gray-50'
                  }`}
                onClick={() => toggleQuestionSelection(question.id)}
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
                      onChange={(e) => {
                        const newPoints = Number(e.target.value);
                        setQuestions(prev => prev.map(q =>
                          q.id === question.id ? { ...q, points: newPoints } : q
                        ));
                      }}
                      className="w-16 h-8 text-sm"
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}

      {/* Selection Options */}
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
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={selectedCount === 0}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add {selectedCount > 0 ? `${selectedCount} Question${selectedCount !== 1 ? 's' : ''}` : 'Questions'}
        </Button>
      </div>
    </form>
  );
}