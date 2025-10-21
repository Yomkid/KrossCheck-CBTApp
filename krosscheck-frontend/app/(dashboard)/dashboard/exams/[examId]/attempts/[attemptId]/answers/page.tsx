// app/dashboard/orgs/[orgId]/exams/[examId]/attempts/[attemptId]/answers/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { answersService, type Answer } from '@/lib/services/answers.service';
import { attemptsService } from '@/lib/services/attempts.service';
import { questionsService } from '@/lib/services/questions.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Search,
  Filter,
  RefreshCw,
  Eye,
  Edit,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  ChevronLeft,
  Save,
  Plus
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function AttemptAnswersPage() {
  const params = useParams();
  // const orgId = params.orgId as string;
  const examId = params.examId as string;
  const attemptId = params.attemptId as string;
  const { org: activeOrg } = useAuth();
  const { toast } = useToast();

  const [answers, setAnswers] = useState<Answer[]>([]);
  const [attempt, setAttempt] = useState<any>(null);
  // const [questions, setQuestions] = useState<any[]>([]);
  // Change the state type to match the service response
  const [questions, setQuestions] = useState<{
    items: any[];
    total: number;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState<Answer | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // ✅ Check if activeOrg is available FIRST
  if (!activeOrg?.id) {
    throw new Error('Organization not selected');
  }

  useEffect(() => {
    if (activeOrg?.id) {
      loadData();
    }
  }, [activeOrg?.id, examId, attemptId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [answersData, attemptData] = await Promise.all([
        answersService.listAttemptAnswers(activeOrg?.id, examId, attemptId),
        attemptsService.getAttempt(activeOrg?.id, examId, attemptId)
      ]);

      setAnswers(answersData);
      setAttempt(attemptData);

      // Load questions for context
      // if (attemptData.examId) {
      //   const questionsData = await questionsService.list(activeOrg?.id, {});
      //   setQuestions(questionsData);
      // }
      if (attemptData.examId) {
        const questionsData = await questionsService.list(activeOrg?.id, {});
        setQuestions(questionsData); // ✅ Now this matches the type
      }
    } catch (error: any) {
      console.error('Error loading data:', error);
      toast({
        title: "Error loading answers",
        description: error.response?.data?.message || 'Failed to load answers',
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async (answerData: Partial<Answer>) => {
    if (!selectedAnswer) return;

    try {
      setSubmitting(true);
      const updatedAnswer = await answersService.submitAnswer(
        activeOrg?.id,
        examId,
        attemptId,
        {
          questionId: selectedAnswer.questionId,
          response: answerData.response || selectedAnswer.response,
          note: answerData.note || selectedAnswer.note
        }
      );

      setAnswers(prev => prev.map(a => a.id === updatedAnswer.id ? updatedAnswer : a));
      setEditDialogOpen(false);
      setSelectedAnswer(null);

      toast({
        title: "Answer updated",
        description: "Your answer has been successfully updated",
        className: "bg-green-50 text-green-800 border-green-200"
      });
    } catch (error: any) {
      console.error('Error updating answer:', error);
      toast({
        title: "Error updating answer",
        description: error.response?.data?.message || 'Failed to update answer',
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  // const getQuestionText = (questionId: string) => {
  //   const question = questions.find(q => q.id === questionId);
  //   return question?.text || question?.title || `Question ${questionId}`;
  // };

  // Update the getQuestionText function:
  const getQuestionText = (questionId: string) => {
    const question = questions?.items.find(q => q.id === questionId);
    return question?.text || question?.title || `Question ${questionId}`;
  };


  const getResponsePreview = (response: any) => {
    if (typeof response === 'string') {
      return response.length > 50 ? response.substring(0, 50) + '...' : response;
    }
    if (Array.isArray(response)) {
      return `[${response.length} items]`;
    }
    if (typeof response === 'object') {
      return '[Object]';
    }
    return String(response);
  };

  const filteredAnswers = answers.filter(answer =>
    getQuestionText(answer.questionId).toLowerCase().includes(searchTerm.toLowerCase()) ||
    getResponsePreview(answer.response).toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-32" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" asChild>
          <Link href={`/dashboard/exams/${examId}/attempts`}>
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Attempts
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Attempt Answers</h1>
          <p className="text-gray-600">
            Answers for attempt: <span className="font-semibold">{attemptId}</span>
          </p>
          {attempt && (
            <p className="text-sm text-gray-500">
              Status: <Badge variant={
                attempt.status === 'COMPLETED' ? 'secondary' :
                  attempt.status === 'IN_PROGRESS' ? 'warning' : 'destructive'
              }>
                {attempt.status}
              </Badge>
            </p>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">
              Total Answers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">{answers.length}</div>
            <p className="text-xs text-blue-700 mt-1">Submitted answers</p>
          </CardContent>
        </Card>

        // Update the statistics card:
        <Card className="bg-green-50 border-green-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-800">
              Questions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900">{questions?.total || 0}</div>
            <p className="text-xs text-green-700 mt-1">Total questions</p>
          </CardContent>
        </Card>

        <Card className="bg-amber-50 border-amber-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-amber-800">
              Completion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-900">
              {/* {questions.length > 0 ? Math.round((answers.length / questions.length) * 100) : 0}% */}
              {questions?.total ? Math.round((answers.length / questions.total) * 100) : 0}%
            </div>
            <p className="text-xs text-amber-700 mt-1">Answered</p>
          </CardContent>
        </Card>

        <Card className="bg-purple-50 border-purple-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-purple-800">
              Last Updated
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-purple-900">
              {answers.length > 0 ?
                new Date(answers[0].updatedAt).toLocaleDateString() :
                'Never'
              }
            </div>
            <p className="text-xs text-purple-700 mt-1">Most recent answer</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Search answers by question or response..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Answers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Submitted Answers</CardTitle>
          <CardDescription>
            {filteredAnswers.length} answer{filteredAnswers.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead>Response</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAnswers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                    <div className="flex flex-col items-center">
                      <FileText className="h-12 w-12 text-gray-300 mb-2" />
                      <p>No answers found</p>
                      <p className="text-sm">Try adjusting your search or submit some answers</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredAnswers.map((answer) => (
                  <TableRow key={answer.id}>
                    <TableCell>
                      <div className="font-medium">
                        {getQuestionText(answer.questionId)}
                      </div>
                      <div className="text-sm text-gray-500">
                        ID: {answer.questionId}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs truncate">
                        {getResponsePreview(answer.response)}
                      </div>
                      {answer.note && (
                        <div className="text-xs text-gray-500 mt-1">
                          Note: {answer.note}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {new Date(answer.updatedAt).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(answer.updatedAt).toLocaleTimeString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedAnswer(answer);
                            setEditDialogOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedAnswer(answer);
                            // View mode could be implemented
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Answer Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Answer</DialogTitle>
            <DialogDescription>
              Update your response for this question
            </DialogDescription>
          </DialogHeader>

          {selectedAnswer && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Question</h4>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                  {getQuestionText(selectedAnswer.questionId)}
                </p>
              </div>

              <div>
                <h4 className="font-medium mb-2">Response</h4>
                <Textarea
                  value={typeof selectedAnswer.response === 'string'
                    ? selectedAnswer.response
                    : JSON.stringify(selectedAnswer.response, null, 2)
                  }
                  onChange={(e) => setSelectedAnswer({
                    ...selectedAnswer,
                    response: e.target.value
                  })}
                  rows={4}
                  className="font-mono text-sm"
                />
              </div>

              <div>
                <h4 className="font-medium mb-2">Note (Optional)</h4>
                <Input
                  value={selectedAnswer.note || ''}
                  onChange={(e) => setSelectedAnswer({
                    ...selectedAnswer,
                    note: e.target.value
                  })}
                  placeholder="Add a note about your answer..."
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => handleSubmitAnswer(selectedAnswer)}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Quick Actions */}
      {attempt?.status === 'IN_PROGRESS' && (
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Button asChild>
                <Link href={`/dashboard/exams/${examId}/attempt/${attemptId}`}>
                  <Plus className="h-4 w-4 mr-2" />
                  Continue Exam
                </Link>
              </Button>
              <Button variant="outline" onClick={loadData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Answers
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}