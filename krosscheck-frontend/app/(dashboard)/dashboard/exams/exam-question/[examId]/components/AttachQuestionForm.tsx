'use client';

import { useState, useEffect, useRef } from 'react';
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

export function AttachQuestionForm({ orgId, examId, onSubmit, onCancel }: AttachQuestionFormProps) {
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [loadedCount, setLoadedCount] = useState(0);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);

  useEffect(() => {
    console.log('AttachQuestionForm mounted with:', { orgId, examId });
    
    if (!orgId) {
      setError('Organization ID is missing');
      setLoading(false);
      return;
    }
    
    loadAllQuestions(orgId);
    
    return () => { 
      abortRef.current = true; 
    };
  }, [orgId, examId]);

  const loadAllQuestions = async (targetOrgId: string) => {
    abortRef.current = false;
    setLoading(true);
    setError(null);
    setAllQuestions([]);
    setLoadedCount(0);
    setTotalCount(null);

    const limit = 50; // Request 50 per page
    let page = 1;
    let hasMore = true;
    let firstPageTotal = 0;
    const accumulated: Question[] = [];
    const seenIds = new Set<string>();

    try {
      while (hasMore && !abortRef.current) {
        console.log(`Fetching page ${page} from question bank...`);
        
        // Use take/skip as expected by the backend
        const response = await questionsService.list(targetOrgId, { 
          take: limit,
          skip: (page - 1) * limit,
          sort: 'createdAt',
          order: 'ASC'
        });
        
        const items: Question[] = response?.items ?? [];
        const responseTotal = response?.total ?? 0;
        
        console.log(`Page ${page} received:`, { 
          itemCount: items.length, 
          responseTotal,
          firstPageTotal 
        });

        if (page === 1) {
          firstPageTotal = responseTotal || items.length;
          setTotalCount(firstPageTotal);
        }

        if (items.length === 0) {
          break;
        }

        // Filter out any potential duplicates (just in case)
        const newUniqueItems = items.filter(item => {
          if (seenIds.has(item.id)) {
            console.warn(`Duplicate question detected: ${item.id} on page ${page}`);
            return false;
          }
          seenIds.add(item.id);
          return true;
        });

        accumulated.push(...newUniqueItems);
        
        // Update UI after each page
        setAllQuestions([...accumulated]);
        setLoadedCount(accumulated.length);

        // Check if we should continue loading
        // Stop if we've loaded all items OR if we got fewer items than requested (last page)
        hasMore = accumulated.length < firstPageTotal && items.length === limit;
        
        if (hasMore) {
          page++;
          // Small delay to prevent overwhelming the API
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      console.log('Loading complete:', {
        totalLoaded: accumulated.length,
        expectedTotal: firstPageTotal,
        uniqueQuestions: seenIds.size,
        pagesLoaded: page
      });

    } catch (err: any) {
      console.error('Error loading questions:', err);
      
      if (err.response?.status === 401) {
        setError('Unauthorized access. Please check your permissions.');
      } else if (err.response?.status === 404) {
        setError('Questions service not found. Please check the API endpoint.');
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to load questions');
      }
      
      if (accumulated.length === 0) {
        setAllQuestions([]);
      }
    } finally {
      if (!abortRef.current) {
        setLoading(false);
      }
    }
  };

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
        console.error(`Failed to attach question ${questionId}:`, err);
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

  const isInitialLoad = loading && loadedCount === 0;
  const isFetchingMore = loading && loadedCount > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Search & controls ── */}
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
            {isInitialLoad ? (
              <span className="flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" />
                Loading questions from bank...
              </span>
            ) : isFetchingMore ? (
              <span className="flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" />
                {totalCount
                  ? `${loadedCount} of ${totalCount} loaded…`
                  : `Loaded ${loadedCount}, fetching more…`}
              </span>
            ) : (
              <>
                <span className="font-medium text-foreground">{filteredQuestions.length}</span>
                {allQuestions.length !== filteredQuestions.length && (
                  <span> of {allQuestions.length}</span>
                )}
                {' questions from bank'}
                {selectedIds.size > 0 && (
                  <span className="ml-2 font-medium text-primary">{selectedIds.size} selected</span>
                )}
                {totalCount && loadedCount < totalCount && (
                  <span className="ml-2 text-yellow-600">(Partial load: {loadedCount}/{totalCount})</span>
                )}
              </>
            )}
          </span>
        </div>

        {/* Progress bar while fetching pages 2+ */}
        {isFetchingMore && totalCount && (
          <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300 rounded-full"
              style={{ width: `${Math.min((loadedCount / totalCount) * 100, 100)}%` }}
            />
          </div>
        )}

        {error && (
          <div className="flex flex-col gap-2 text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-md px-3 py-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="flex-1">{error}</span>
            </div>
            <div className="flex gap-2 justify-end">
              <button 
                type="button" 
                onClick={() => loadAllQuestions(orgId)} 
                className="text-xs underline hover:no-underline px-2 py-1"
              >
                Retry
              </button>
              {process.env.NODE_ENV === 'development' && (
                <button
                  type="button"
                  onClick={() => {
                    console.log('Debug info:', { 
                      orgId, 
                      examId, 
                      allQuestionsLength: allQuestions.length,
                      loadedCount,
                      totalCount,
                      error,
                      selectedIds: Array.from(selectedIds)
                    });
                    alert('Check console for debug info');
                  }}
                  className="text-xs underline hover:no-underline px-2 py-1"
                >
                  Debug
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Scrollable question list ── */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }} className="px-6 py-3">
        {isInitialLoad ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-sm">Loading questions from bank…</span>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2 text-muted-foreground">
            <Search className="h-8 w-8 opacity-30" />
            <p className="text-sm font-medium">No questions found</p>
            <p className="text-xs opacity-70">
              {searchTerm ? 'Try a different search term' : 'No questions in the question bank yet'}
            </p>
            {error && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => loadAllQuestions(orgId)}
                className="mt-4"
              >
                Try Again
              </Button>
            )}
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
                  <div
                    className={`mt-0.5 h-4 w-4 rounded border-2 flex items-center justify-center transition-colors
                      ${selected ? 'bg-primary border-primary' : 'border-muted-foreground/30 bg-background'}`}
                    style={{ flexShrink: 0 }}
                  >
                    {selected && (
                      <svg viewBox="0 0 10 8" className="h-2.5 w-2.5">
                        <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>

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

            {/* Spinner at the bottom of the list while more pages load */}
            {isFetchingMore && (
              <div className="flex items-center justify-center py-4 gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-xs">Fetching more questions from bank…</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Fixed footer ── */}
      <div className="px-6 py-4 border-t flex items-center justify-between" style={{ flexShrink: 0 }}>
        <span className="text-xs text-muted-foreground">
          {selectedIds.size > 0
            ? `${selectedIds.size} question${selectedIds.size !== 1 ? 's' : ''} ready to attach`
            : 'Select questions from bank to attach'}
          {totalCount && loadedCount < totalCount && selectedIds.size > 0 && (
            <span className="ml-2 text-yellow-600 block sm:inline">
              (Note: Only {loadedCount} of {totalCount} questions loaded)
            </span>
          )}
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