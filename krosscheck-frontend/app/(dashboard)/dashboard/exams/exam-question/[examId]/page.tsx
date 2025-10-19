'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { examQuestionsService, type ExamQuestion } from '@/lib/services/exam-questions.service';
import { ExamQuestionsHeader } from './components/ExamQuestionsHeader';
import { ExamQuestionsList } from './components/ExamQuestionsList';
import { SearchCard } from './components/SearchCard';
import { ErrorAlert } from './components/ErrorAlert';
import { LoadingState } from './components/LoadingState';
import { EmptyState } from './components/EmptyState';
import { AttachQuestionDialog } from './components/AttachQuestionDialog';
import { UpdateQuestionDialog } from './components/UpdateQuestionDialog';

export default function ExamQuestionsPage() {
  const params = useParams();
  const examId = params.examId as string;
  const { org: activeOrg } = useAuth();
  const { toast } = useToast();

  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [attachDialogOpen, setAttachDialogOpen] = useState(false);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<ExamQuestion | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadQuestions = async () => {
    if (!activeOrg?.id) return;

    setLoading(true);
    setError(null);
    try {
      const data = await examQuestionsService.list(activeOrg.id, examId);
      setQuestions(data);
    } catch (err: any) {
      console.error('Error loading exam questions:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load exam questions';
      setError(errorMessage);
      toast({
        title: "Error loading questions",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [activeOrg?.id, examId, retryCount]);

  const handleAttachQuestion = async (results: { success: any[], failures: any[] }) => {
    if (results.success.length > 0) {
      setQuestions((prev) => [...prev, ...results.success]);
      toast({
        title: "Questions added successfully",
        description: `Successfully added ${results.success.length} question(s) to the exam.`,
        className: "bg-green-50 text-green-800 border-green-200"
      });
    }

    if (results.failures.length > 0) {
      toast({
        title: "Some questions could not be added",
        description: `${results.failures.length} question(s) failed to attach.`,
        variant: "destructive"
      });
    }

    setAttachDialogOpen(false);
  };

  const handleUpdateQuestion = async (examQuestionId: string, dto: any) => {
    if (!activeOrg?.id) return;

    try {
      const updated = await examQuestionsService.update(activeOrg.id, examId, examQuestionId, dto);
      setQuestions((prev) => prev.map((q) => (q.id === examQuestionId ? updated : q)));
      setUpdateDialogOpen(false);
      setSelectedQuestion(null);
      toast({
        title: "Question updated",
        description: "Question has been successfully updated."
      });
    } catch (err: any) {
      console.error('Error updating question:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to update question';
      toast({
        title: "Error updating question",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const handleRemoveQuestion = async (examQuestionId: string) => {
    if (!activeOrg?.id) return;
    if (!confirm('Are you sure you want to remove this question from the exam?')) return;

    setDeletingId(examQuestionId);
    try {
      await examQuestionsService.remove(activeOrg.id, examId, examQuestionId);
      setQuestions((prev) => prev.filter((q) => q.id !== examQuestionId));
      toast({
        title: "Question removed",
        description: "Question has been successfully removed from the exam."
      });
    } catch (err: any) {
      console.error('Error removing question:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to remove question';
      toast({
        title: "Error removing question",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    toast({
      title: "Refreshing questions",
      description: "Fetching the latest exam questions..."
    });
  };

  const handleReorder = async (examQuestionId: string, direction: 'up' | 'down') => {
    const question = questions.find((q) => q.id === examQuestionId);
    if (!question) return;

    const currentIndex = questions.findIndex((q) => q.id === examQuestionId);
    let newOrder = question.order;

    if (direction === 'up' && currentIndex > 0) {
      newOrder = questions[currentIndex - 1].order - 1;
    } else if (direction === 'down' && currentIndex < questions.length - 1) {
      newOrder = questions[currentIndex + 1].order + 1;
    } else {
      return;
    }

    try {
      await handleUpdateQuestion(examQuestionId, { order: newOrder });
    } catch (err) {
      console.error('Error reordering question:', err);
    }
  };

  const filteredQuestions = questions.filter((examQuestion) =>
    examQuestion.question?.text?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <LoadingState />;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <ExamQuestionsHeader 
        onAddQuestion={() => setAttachDialogOpen(true)}
        onRefresh={handleRetry}
        loading={loading}
      />

      {error && <ErrorAlert error={error} />}

      <SearchCard 
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
      />

      <ExamQuestionsList
        questions={filteredQuestions}
        deletingId={deletingId}
        onEditQuestion={(question) => {
          setSelectedQuestion(question);
          setUpdateDialogOpen(true);
        }}
        onRemoveQuestion={handleRemoveQuestion}
        onReorder={handleReorder}
      />

      {filteredQuestions.length === 0 && !loading && (
        <EmptyState 
          hasQuestions={questions.length > 0}
          searchTerm={searchTerm}
        />
      )}

      <AttachQuestionDialog
        open={attachDialogOpen}
        onOpenChange={setAttachDialogOpen}
        orgId={activeOrg?.id || ''}
        examId={examId}
        onSubmit={handleAttachQuestion}
      />

      <UpdateQuestionDialog
        open={updateDialogOpen}
        onOpenChange={setUpdateDialogOpen}
        question={selectedQuestion}
        onSubmit={handleUpdateQuestion}
      />
    </div>
  );
}