// src/app/dashboard/orgs/[orgId]/exams/[examId]/questions/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  examQuestionsService, 
  type ExamQuestion, 
  type AttachQuestionDto, 
  type UpdateExamQuestionDto 
} from '@/lib/services/exam-questions.service';
import { questionsService } from '@/lib/services/questions.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Plus,
  Edit,
  Trash2,
  Search,
  MoreVertical,
  FileText,
  Loader2,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { AttachQuestionForm } from '../components/AttachQuestionForm';
import { UpdateQuestionForm } from '../components/UpdateQuestionForm';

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

  

  const handleAttachQuestion = async (dto: AttachQuestionDto) => {
    if (!activeOrg?.id) return;
    
    try {
      const attached = await examQuestionsService.attach(activeOrg.id, examId, dto);
      setQuestions((prev) => [...prev, attached]);
      setAttachDialogOpen(false);
      toast({
        title: "Question added",
        description: "Question has been successfully added to the exam."
      });
    } catch (err: any) {
      console.error('Error attaching question:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to attach question';
      toast({
        title: "Error adding question",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const handleAttachQuestion = async (results: {success: any[], failures: any[]}) => {
  if (results.success.length > 0) {
    // Add successful attachments to the UI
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

  const handleUpdateQuestion = async (examQuestionId: string, dto: UpdateExamQuestionDto) => {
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
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-gray-900">Exam Questions</h1>
          <p className="text-gray-600">Manage questions for this exam</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleRetry} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          
          <Dialog open={attachDialogOpen} onOpenChange={setAttachDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Question
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Question to Exam</DialogTitle>
                <DialogDescription>
                  Attach an existing question to this exam.
                </DialogDescription>
              </DialogHeader>
              <AttachQuestionForm
                orgId={activeOrg?.id || ''}
                onSubmit={handleAttachQuestion}
                onCancel={() => setAttachDialogOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Search questions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Questions List */}
      <div className="space-y-4">
        {filteredQuestions.map((examQuestion, index) => (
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
                    <Button variant="ghost" size="icon" disabled={deletingId === examQuestion.id}>
                      {deletingId === examQuestion.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <MoreVertical className="h-4 w-4" />
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => {
                        setSelectedQuestion(examQuestion);
                        setUpdateDialogOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleReorder(examQuestion.id, 'up')}
                      disabled={index === 0}
                    >
                      <ArrowUp className="h-4 w-4 mr-2" />
                      Move Up
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleReorder(examQuestion.id, 'down')}
                      disabled={index === questions.length - 1}
                    >
                      <ArrowDown className="h-4 w-4 mr-2" />
                      Move Down
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleRemoveQuestion(examQuestion.id)}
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
              <div className="space-y-2">
                {examQuestion.question?.options && Object.keys(examQuestion.question.options).length > 0 && (
                  <div className="text-sm text-gray-600">
                    <strong>Options:</strong>
                    <ul className="list-disc list-inside mt-1">
                      {Object.entries(examQuestion.question.options).map(([key, value]) => (
                        <li key={key}>{key}: {String(value)}</li>
                      ))}
                    </ul>
                  </div>
                )}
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
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredQuestions.length === 0 && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {questions.length === 0 ? 'No questions found' : 'No questions match your search'}
            </h3>
            <p className="text-gray-500">
              {searchTerm
                ? 'Try adjusting your search term'
                : 'Add questions to this exam to get started'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Update Dialog */}
      <Dialog open={updateDialogOpen} onOpenChange={setUpdateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Update Exam Question</DialogTitle>
            <DialogDescription>
              Modify the order and points for this question.
            </DialogDescription>
          </DialogHeader>
          {selectedQuestion && (
            <UpdateQuestionForm
              examQuestion={selectedQuestion}
              onSubmit={(data) => handleUpdateQuestion(selectedQuestion.id, data)}
              onCancel={() => {
                setUpdateDialogOpen(false);
                setSelectedQuestion(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}