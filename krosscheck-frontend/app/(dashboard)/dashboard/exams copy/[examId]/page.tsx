// app/dashboard/exams/[examId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { examsService } from '@/lib/services/exams.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Edit, Play, History, Settings, Users, BarChart } from 'lucide-react';

export default function ExamDetailPage() {
    const params = useParams();
    const examId = params.examId as string;
    const router = useRouter();
    const { user, org: activeOrg } = useAuth();
    const { toast } = useToast();

    const [exam, setExam] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    // ✅ Check if activeOrg is available FIRST
    if (!activeOrg?.id) {
        throw new Error('Organization not selected');
    }

    useEffect(() => {
        loadExam();
    }, [examId]);

    const loadExam = async () => {
        try {
            const examData = await examsService.getOne(activeOrg?.id, examId);
            setExam(examData);
        } catch (error: any) {
            console.error('Error loading exam:', error);
            toast({
                title: "Error loading exam",
                description: error.response?.data?.message || 'Failed to load exam',
                variant: "destructive"
            });
            router.push('/dashboard/exams');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
            </div>
        );
    }

    if (!exam) {
        return (
            <div className="text-center">
                <h1 className="text-2xl font-bold text-gray-900">Exam not found</h1>
                <p className="text-gray-600">The exam you're looking for doesn't exist.</p>
            </div>
        );
    }

    // Get user permissions from roles
    const userPermissions = user?.roles?.flatMap(role => role.permissions || []) || [];

    return (
        <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">{exam.title}</h1>
                    <p className="text-gray-600 mt-2">{exam.description}</p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant={exam.status === 'PUBLISHED' ? 'success' : 'secondary'}>
                        {exam.status}
                    </Badge>
                    <Badge variant="outline">
                        {exam.questionCount || exam.questions?.length} questions
                    </Badge>
                </div>
            </div>

            {/* Action Buttons - Dynamically shown based on permissions */}
            <div className="flex flex-wrap gap-4">
                {/* Start Exam - Available to students */}
                {userPermissions.includes('ATTEMPT_CREATE') && (
                    <Button onClick={() => router.push(`/dashboard/exams/${examId}/attempt`)}>
                        <Play className="h-4 w-4 mr-2" />
                        Start Exam
                    </Button>
                )}

                {/* Edit Exam - Available to teachers/admins */}
                {userPermissions.includes('EXAM_UPDATE') && (
                    <Button variant="outline" onClick={() => router.push(`/dashboard/exams/${examId}/edit`)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Exam
                    </Button>
                )}

                {/* View Attempts - Available to teachers/admins */}
                {userPermissions.includes('ATTEMPT_READ_ALL') && (
                    <Button variant="outline" onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}>
                        <History className="h-4 w-4 mr-2" />
                        View Attempts
                    </Button>
                )}

                {/* Exam Settings - Available to admins */}
                {userPermissions.includes('EXAM_MANAGE') && (
                    <Button variant="outline" onClick={() => router.push(`/dashboard/exams/${examId}/settings`)}>
                        <Settings className="h-4 w-4 mr-2" />
                        Settings
                    </Button>
                )}
            </div>

            {/* Exam Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Duration</CardTitle>
                        <CardDescription>Time limit for this exam</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">{exam.duration} minutes</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Passing Score</CardTitle>
                        <CardDescription>Minimum score to pass</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">{exam.passingScore}%</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Max Attempts</CardTitle>
                        <CardDescription>Maximum attempts allowed</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">{exam.maxAttempts || 'Unlimited'}</p>
                    </CardContent>
                </Card>
            </div>

            {/* Admin/Teacher Sections - Only show if user has appropriate permissions */}
            {userPermissions.includes('ATTEMPT_READ_ALL') && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Recent Attempts</CardTitle>
                            <CardDescription>Latest exam attempts by students</CardDescription>
                        </div>
                        <Button variant="ghost" onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}>
                            View All
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="text-center text-gray-500 py-8">
                            <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>No attempts yet</p>
                        </div>
                    </CardContent>
                </Card>
            )}

            {userPermissions.includes('EXAM_ANALYTICS') && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <BarChart className="h-5 w-5" />
                            Analytics
                        </CardTitle>
                        <CardDescription>Exam performance statistics</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-center text-gray-500 py-8">
                            <BarChart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>Analytics will be available after students take the exam</p>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Question Bank Section - For teachers/admins to manage questions */}
            {userPermissions.includes('EXAM_UPDATE') && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Questions</CardTitle>
                            <CardDescription>Questions in this exam</CardDescription>
                        </div>
                        <Button variant="outline" onClick={() => router.push(`/dashboard/exams/${examId}/questions`)}>
                            Manage Questions
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {exam.questions?.slice(0, 5).map((q: any, index: number) => (
                                <div key={q.id} className="p-3 border rounded-lg">
                                    <p className="font-medium">Q{index + 1}: {q.question.text}</p>
                                    <Badge variant="outline" className="mt-2">{q.question.type}</Badge>
                                </div>
                            ))}
                            {exam.questions?.length > 5 && (
                                <p className="text-sm text-gray-500 text-center mt-4">
                                    +{exam.questions.length - 5} more questions
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}