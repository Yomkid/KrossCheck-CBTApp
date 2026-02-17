'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, AlertCircle, CheckSquare, Square } from 'lucide-react';
import { questionsService, type Question } from '@/lib/services/questions.service';
import { examQuestionsService, type AttachQuestionDto } from '@/lib/services/exam-questions.service';

interface AttachQuestionFormProps {
  orgId: string;
  examId: string;
  onSubmit: (results: { success: any[]; failures: any[] }) => void;
  onCancel: () => void;
}

// Try common pagination param names until we get all questions
async function fetchAllQuestions(orgId: string): Promise<Question[]> {
  const all: Question[] = [];
  let page = 1;
  const limit = 100;

  while (true) {
    // Send all common param variants so the server picks up whichever it uses
    const response = await questionsService.list(orgId, {
      page,
      limit,
      pageSize: limit,  // some APIs use pageSize
      take: limit,      // some APIs use take (TypeORM style)
      perPage: limit,   // some APIs use perPage
      offset: (page - 1) * limit, // some APIs use offset
    });

    const items: Question[] = response?.items ?? [];
    all.push(...items);

    // If we got fewer than requested, we're on the last page
    if (items.length < limit) break;
    page++;
  }

  return all;
}

export function AttachQuestionForm({ orgId, examId, onSubmit, onCancel }: AttachQuestionFormProps) {
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    fetchAllQuestions(orgId)
      .then((qs) => {
        console.log(`Loaded ${qs.length} total questions`); // verify in console
        setAllQuestions(qs);
      })
      .catch((err) => setError(err.response?.data?.message || err.message || 'Failed to load questions'))
      .finally(() => setLoading(false));
  }, [orgId]);

  const filteredQuestions = allQuestions.filter((q) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      q.text?.toLowerCase().includes(term) ||
      q.tags?.some((t) => t.toLowerCase().includes(term))
    );
  });

  const allFilteredSelected =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((q) => selectedIds.has(q.id));

  const toggleQuestion = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredQuestions.forEach((q) => next.delete(q.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredQuestions.forEach((q) => next.add(q.id));
        return next;
      });
    }
  };

  const handleAttach = async () => {
    if (selectedIds.size === 0) return;
    setAttaching(true);
    setError(null);

    const success: any[] = [];
    const failures: any[] = [];
    const ids = Array.from(selectedIds);

    for (let i = 0; i < ids.length; i++) {
      const questionId = ids[i];
      try {
        const dto: AttachQuestionDto = { questionId, points: 1, order: i + 1 };
        const result = await examQuestionsService.attach(orgId, examId, dto);
        success.push(result);
      } catch (err: any) {
        failures.push({
          questionId,
          error: err.response?.data?.message || err.message || 'Failed',
        });
      }
    }

    setAttaching(false);
    onSubmit({ success, failures });
  };

  const difficultyVariant = (d?: string): any =>
    d === 'easy' ? 'success' : d === 'medium' ? 'warning' : 'destructive';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Search & controls — fixed, never scrolls ── */}
      <div className="px-6 py-4 space-y-3 border-b bg-muted/20" style={{ flexShrink: 0 }}>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by question text or tag…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={toggleSelectAll}
            disabled={filteredQuestions.length === 0 || loading}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
          >
            {allFilteredSelected
              ? <CheckSquare className="h-4 w-4 text-primary" />
              : <Square className="h-4 w-4" />
            }
            {allFilteredSelected ? 'Deselect all' : 'Select all'}
          </button>

          <span className="text-xs text-muted-foreground">
            {loading ? 'Loading…' : (
              <>
                <span className="font-medium text-foreground">{filteredQuestions.length}</span>
                {allQuestions.length !== filteredQuestions.length && (
                  <span> of {allQuestions.length}</span>
                )}
                {' questions'}
                {selectedIds.size > 0 && (
                  <span className="ml-2 font-medium text-primary">{selectedIds.size} selected</span>
                )}
              </>
            )}
          </span>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-md px-3 py-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* ── Scrollable question list ── */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }} className="px-6 py-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-sm">Loading all questions…</span>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2 text-muted-foreground">
            <Search className="h-8 w-8 opacity-30" />
            <p className="text-sm font-medium">No questions found</p>
            <p className="text-xs opacity-70">
              {searchTerm ? 'Try a different search term' : 'No questions in the question bank yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5 pb-2">
            {filteredQuestions.map((question) => {
              const selected = selectedIds.has(question.id);
              return (
                <div
                  key={question.id}
                  onClick={() => toggleQuestion(question.id)}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all select-none
                    ${selected
                      ? 'bg-primary/5 border-primary/40 ring-1 ring-primary/20'
                      : 'border-border hover:bg-muted/40 hover:border-muted-foreground/25'
                    }`}
                >
                  {/* Custom checkbox */}
                  <div
                    className={`mt-0.5 h-4 w-4 rounded border-2 flex items-center justify-center transition-colors
                      ${selected ? 'bg-primary border-primary' : 'border-muted-foreground/30 bg-background'}`}
                    style={{ flexShrink: 0 }}
                  >
                    {selected && (
                      <svg viewBox="0 0 10 8" className="h-2.5 w-2.5">
                        <path
                          d="M1 4l3 3 5-6"
                          stroke="white"
                          strokeWidth="1.5"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>

                  {/* Question content */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-sm leading-snug line-clamp-2">
                      {question.text || 'Untitled Question'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {question.type && (
                        <Badge variant="outline" className="text-[10px] h-4 px-1.5 font-normal">
                          {question.type}
                        </Badge>
                      )}
                      {question.difficulty && (
                        <Badge variant={difficultyVariant(question.difficulty)} className="text-[10px] h-4 px-1.5 font-normal">
                          {question.difficulty}
                        </Badge>
                      )}
                      {question.tags?.slice(0, 3).map((tag, i) => (
                        <Badge key={i} variant="secondary" className="text-[10px] h-4 px-1.5 font-normal">
                          {tag}
                        </Badge>
                      ))}
                      {(question.tags?.length ?? 0) > 3 && (
                        <Badge variant="secondary" className="text-[10px] h-4 px-1.5 font-normal opacity-60">
                          +{question.tags!.length - 3}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Fixed footer ── */}
      <div className="px-6 py-4 border-t flex items-center justify-between" style={{ flexShrink: 0 }}>
        <span className="text-xs text-muted-foreground">
          {selectedIds.size > 0
            ? `${selectedIds.size} question${selectedIds.size !== 1 ? 's' : ''} ready to attach`
            : 'Select questions above to continue'}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel} disabled={attaching}>
            Cancel
          </Button>
          <Button onClick={handleAttach} disabled={selectedIds.size === 0 || attaching}>
            {attaching
              ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Attaching…</>
              : `Attach ${selectedIds.size > 0 ? `${selectedIds.size} ` : ''}Question${selectedIds.size !== 1 ? 's' : ''}`
            }
          </Button>
        </div>
      </div>
    </div>
  );
}