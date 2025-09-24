// app/(dashboard)/dashboard/orgs/[orgId]/exams/[examId]/attempts/[attemptId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { attemptsService, type ExamAttempt } from '@/lib/services/attempts.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, Clock, User, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export default function AttemptDetailPage() {
    const params = useParams();
    // const orgId = params.orgId as string;
    const examId = params.examId as string;
    const attemptId = params.attemptId as string;
    const { org: activeOrg } = useAuth();
    const { toast } = useToast();

    const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
    const [loading, setLoading] = useState(true);

    // ✅ Check if activeOrg is available FIRST
    if (!activeOrg?.id) {
      throw new Error('Organization not selected');
    }

    useEffect(() => {
        if (activeOrg?.id) {
            loadAttempt();
        }
    }, [activeOrg?.id, examId, attemptId]);

    const loadAttempt = async () => {
        try {
            setLoading(true);
            const attemptData = await attemptsService.getAttempt(activeOrg?.id, examId, attemptId);
            setAttempt(attemptData);
        } catch (error: any) {
            console.error('Error loading attempt:', error);
            toast({
                title: "Error loading attempt",
                description: error.response?.data?.message || 'Failed to load attempt details',
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div>Loading...</div>;
    }

    if (!attempt) {
        return <div>Attempt not found</div>;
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
                    <h1 className="text-3xl font-bold">Attempt Details</h1>
                    <p className="text-gray-600">Detailed view of exam attempt</p>
                </div>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Attempt Summary */}
                <Card>
                    <CardHeader>
                        <CardTitle>Attempt Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">Status</span>
                            <Badge variant={
                                attempt.status === 'COMPLETED' ? 'secondary' :
                                    attempt.status === 'IN_PROGRESS' ? 'warning' : 'destructive'
                            }>
                                {attempt.status}
                            </Badge>
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">Started</span>
                            <span className="text-sm font-medium">
                                {new Date(attempt.startedAt).toLocaleString()}
                            </span>
                        </div>

                        {attempt.completedAt && (
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-500">Completed</span>
                                <span className="text-sm font-medium">
                                    {new Date(attempt.completedAt).toLocaleString()}
                                </span>
                            </div>
                        )}

                        {attempt.result && (
                            <>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-500">Score</span>
                                    <span className="text-sm font-medium">
                                        {attempt.result.percentage.toFixed(1)}%
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-500">Result</span>
                                    <Badge variant={attempt.result.passed ? 'success' : 'destructive'}>
                                        {attempt.result.passed ? 'PASSED' : 'FAILED'}
                                    </Badge>
                                </div>

                                <Progress value={attempt.result.percentage} className="h-2" />
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Exam Information */}
                <Card>
                    <CardHeader>
                        <CardTitle>Exam Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center gap-3">
                            <User className="h-5 w-5 text-gray-400" />
                            <div>
                                <p className="text-sm text-gray-500">User ID</p>
                                <p className="font-medium">{attempt.userId}</p>
                            </div>
                        </div>

                        {attempt.exam && (
                            <>
                                <div className="flex items-center gap-3">
                                    <Calendar className="h-5 w-5 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">Exam</p>
                                        <p className="font-medium">{attempt.exam.title}</p>
                                    </div>
                                </div>

                                {attempt.exam.duration && (
                                    <div className="flex items-center gap-3">
                                        <Clock className="h-5 w-5 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">Duration</p>
                                            <p className="font-medium">{attempt.exam.duration} minutes</p>
                                        </div>
                                    </div>
                                )}

                                {attempt.exam.passingScore && (
                                    <div className="flex items-center gap-3">
                                        {attempt.result?.passed ? (
                                            <CheckCircle className="h-5 w-5 text-green-500" />
                                        ) : (
                                            <XCircle className="h-5 w-5 text-red-500" />
                                        )}
                                        <div>
                                            <p className="text-sm text-gray-500">Passing Score</p>
                                            <p className="font-medium">{attempt.exam.passingScore}%</p>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Answers Section */}
            <Card>
                <CardHeader>
                    <CardTitle>Answers</CardTitle>
                    <CardDescription>
                        {attempt.answers?.length || 0} question{attempt.answers?.length !== 1 ? 's' : ''} answered
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {attempt.answers && attempt.answers.length > 0 ? (
                        <div className="space-y-4">
                            {attempt.answers.map((answer, index) => (
                                <Card key={answer.id} className="bg-gray-50">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm">Question {index + 1}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-2">
                                            <div className="text-sm">
                                                <strong>Response:</strong>{' '}
                                                {typeof answer.response === 'object'
                                                    ? JSON.stringify(answer.response)
                                                    : answer.response
                                                }
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                Answered: {new Date(answer.createdAt).toLocaleString()}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center text-gray-500 py-8">
                            <p>No answers recorded for this attempt</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Actions */}
            {attempt.status === 'IN_PROGRESS' && (
                <Card>
                    <CardHeader>
                        <CardTitle>Continue Attempt</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Button asChild>
                            <Link href={`/dashboard/exams/${examId}/attempt/${attempt.id}`}>
                                Continue Exam
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}