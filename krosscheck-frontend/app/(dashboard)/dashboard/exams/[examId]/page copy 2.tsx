// app/dashboard/exams/[examId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { examsService } from '@/lib/services/exams.service';
import { attemptsServiceFix as attemptsService } from '@/lib/services/attempts.service.fix';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
    Loader2, 
    Edit, 
    Play, 
    History, 
    Settings, 
    Users, 
    BarChart, 
    Clock, 
    Target,
    Repeat,
    FileText,
    Calendar,
    User,
    Award,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Eye,
    Download,
    Share2
} from 'lucide-react';

export default function ExamDetailPage() {
    const params = useParams();
    const examId = params.examId as string;
    const router = useRouter();
    const { user, org: activeOrg } = useAuth();
    const { toast } = useToast();

    const [exam, setExam] = useState<any>(null);
    const [recentAttempts, setRecentAttempts] = useState<any[]>([]);
    const [userAttempts, setUserAttempts] = useState<any[]>([]);
    const [analytics, setAnalytics] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);

    // ✅ REMOVED: Organization requirement check
    // if (!activeOrg?.id) {
    //     throw new Error('Organization not selected');
    // }

    useEffect(() => {
        loadExamData();
    }, [examId, user?.id]); // ✅ Changed dependency to user.id instead of activeOrg.id

    const loadExamData = async () => {
        try {
            setLoading(true);
            
            // ✅ FIXED: Use safe methods that work with or without organization
            const [examData, attemptsData] = await Promise.all([
                examsService.safeGetOne(examId, activeOrg?.id), // ✅ Use safeGetOne
                attemptsService.listAttempts(examId, activeOrg?.id, user?.roles?.some(r => r.permissions?.includes('ATTEMPT_READ_ALL')))
            ]);

            setExam(examData);
            setRecentAttempts(attemptsData.slice(0, 5));
            
            // Filter user's own attempts
            const userAttempts = attemptsData.filter((attempt: any) => attempt.userId === user?.id);
            setUserAttempts(userAttempts);

            // Calculate basic analytics
            if (attemptsData.length > 0) {
                const completedAttempts = attemptsData.filter((a: any) => a.status === 'COMPLETED');
                const averageScore = completedAttempts.length > 0 
                    ? completedAttempts.reduce((acc: number, attempt: any) => 
                        acc + (attempt.result?.percentage || 0), 0) / completedAttempts.length
                    : 0;
                const passRate = completedAttempts.length > 0
                    ? (completedAttempts.filter((a: any) => a.result?.passed).length / completedAttempts.length) * 100
                    : 0;

                setAnalytics({
                    totalAttempts: attemptsData.length,
                    completedAttempts: completedAttempts.length,
                    averageScore,
                    passRate
                });
            }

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

    const handleStartExam = async () => {
        if (!exam) return;

        // Check if user has reached max attempts
        if (exam.maxAttempts && userAttempts.length >= exam.maxAttempts) {
            toast({
                title: "Maximum attempts reached",
                description: `You have reached the maximum of ${exam.maxAttempts} attempts for this exam.`,
                variant: "destructive"
            });
            return;
        }

        // Check if there's an attempt in progress
        const inProgressAttempt = userAttempts.find((attempt: any) => attempt.status === 'IN_PROGRESS');
        if (inProgressAttempt) {
            if (confirm('You have an exam in progress. Would you like to continue?')) {
                router.push(`/dashboard/exams/${examId}/attempt/${inProgressAttempt.id}`);
            }
            return;
        }

        setStarting(true);
        try {
            // ✅ FIXED: Use fix service that ignores orgId
            const attempt = await attemptsService.startAttempt(examId, activeOrg?.id);
            router.push(`/dashboard/exams/${examId}/attempt/${attempt.id}`);
        } catch (error: any) {
            console.error('Error starting exam:', error);
            toast({
                title: "Error starting exam",
                description: error.response?.data?.message || 'Failed to start exam',
                variant: "destructive"
            });
        } finally {
            setStarting(false);
        }
    };

    const getExamStatusColor = (status: string) => {
        switch (status) {
            case 'PUBLISHED': return 'success';
            case 'DRAFT': return 'secondary';
            case 'ARCHIVED': return 'destructive';
            default: return 'outline';
        }
    };

    const getAttemptStatusIcon = (status: string, passed?: boolean) => {
        switch (status) {
            case 'COMPLETED':
                return passed ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-red-600" />;
            case 'IN_PROGRESS':
                return <Clock className="h-4 w-4 text-blue-600" />;
            case 'ABANDONED':
                return <AlertCircle className="h-4 w-4 text-orange-600" />;
            default:
                return <Clock className="h-4 w-4 text-gray-600" />;
        }
    };

    const canEditExam = user?.roles?.some((r: any) => r.permissions?.includes('EXAM_UPDATE'));
    const canViewAllAttempts = user?.roles?.some((r: any) => r.permissions?.includes('ATTEMPT_READ_ALL'));
    const canStartExam = user?.roles?.some((r: any) => r.permissions?.includes('ATTEMPT_CREATE'));

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
                    <p className="text-gray-600">Loading exam details...</p>
                </div>
            </div>
        );
    }

    if (!exam) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Exam not found</h1>
                    <p className="text-gray-600 mb-4">The exam you're looking for doesn't exist.</p>
                    <Button onClick={() => router.push('/dashboard/exams')}>
                        Back to Exams
                    </Button>
                </div>
            </div>
        );
    }

    const userBestAttempt = userAttempts
        .filter((a: any) => a.status === 'COMPLETED')
        .sort((a: any, b: any) => (b.result?.percentage || 0) - (a.result?.percentage || 0))[0];

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            <div className="container mx-auto p-6 space-y-6">
                {/* Header Section */}
                <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                        <div className="flex-1">
                            <div className="flex items-center gap-3 mb-4">
                                <Badge variant={getExamStatusColor(exam.status)} className="text-sm">
                                    {exam.status}
                                </Badge>
                                {exam.isPublic && (
                                    <Badge variant="default" className="text-sm bg-green-100 text-green-800">
                                        Public
                                    </Badge>
                                )}
                                <Badge variant="outline" className="text-sm">
                                    <FileText className="h-3 w-3 mr-1" />
                                    {exam.questions?.length || exam.questionCount || 0} questions
                                </Badge>
                                {exam.publishedAt && (
                                    <Badge variant="outline" className="text-sm">
                                        <Calendar className="h-3 w-3 mr-1" />
                                        Published {new Date(exam.publishedAt).toLocaleDateString()}
                                    </Badge>
                                )}
                            </div>
                            
                            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-3">
                                {exam.title}
                            </h1>
                            
                            {exam.description && (
                                <p className="text-lg text-gray-600 mb-4 leading-relaxed">
                                    {exam.description}
                                </p>
                            )}
                            
                            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                <div className="flex items-center gap-1">
                                    <User className="h-4 w-4" />
                                    <span>Created by: {exam.createdBy || 'System'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Calendar className="h-4 w-4" />
                                    <span>Created: {new Date(exam.createdAt).toLocaleDateString()}</span>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                            {canStartExam && (
                                <Button 
                                    onClick={handleStartExam}
                                    disabled={starting || exam.status !== 'PUBLISHED'}
                                    size="lg"
                                    className="bg-green-600 hover:bg-green-700 text-white shadow-lg"
                                >
                                    {starting ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    ) : (
                                        <Play className="h-4 w-4 mr-2" />
                                    )}
                                    {userAttempts.some((a: any) => a.status === 'IN_PROGRESS') ? 'Continue Exam' : 'Start Exam'}
                                </Button>
                            )}
                            
                            {canEditExam && (
                                <Button 
                                    variant="outline" 
                                    onClick={() => router.push(`/dashboard/exams/${examId}/edit`)}
                                    size="lg"
                                >
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Exam
                                </Button>
                            )}
                            
                            {canViewAllAttempts && (
                                <Button 
                                    variant="outline" 
                                    onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}
                                    size="lg"
                                >
                                    <History className="h-4 w-4 mr-2" />
                                    View Attempts
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Exam Details & User Progress */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Key Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardContent className="p-6 text-center">
                                    <Clock className="h-8 w-8 text-blue-600 mx-auto mb-3" />
                                    <p className="text-2xl font-bold text-gray-900">{exam.duration || 'Unlimited'} min</p>
                                    <p className="text-sm text-gray-600">Duration</p>
                                </CardContent>
                            </Card>

                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardContent className="p-6 text-center">
                                    <Target className="h-8 w-8 text-green-600 mx-auto mb-3" />
                                    <p className="text-2xl font-bold text-gray-900">{exam.passingScore}%</p>
                                    <p className="text-sm text-gray-600">Passing Score</p>
                                </CardContent>
                            </Card>

                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardContent className="p-6 text-center">
                                    <Repeat className="h-8 w-8 text-purple-600 mx-auto mb-3" />
                                    <p className="text-2xl font-bold text-gray-900">
                                        {exam.maxAttempts || '∞'}
                                    </p>
                                    <p className="text-sm text-gray-600">Max Attempts</p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* User Progress */}
                        {canStartExam && userAttempts.length > 0 && (
                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Award className="h-5 w-5 text-blue-600" />
                                        Your Progress
                                    </CardTitle>
                                    <CardDescription>
                                        Your performance and attempt history
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="text-center">
                                            <p className="text-2xl font-bold text-gray-900">{userAttempts.length}</p>
                                            <p className="text-sm text-gray-600">Total Attempts</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-2xl font-bold text-gray-900">
                                                {userBestAttempt ? `${userBestAttempt.result?.percentage.toFixed(1)}%` : 'N/A'}
                                            </p>
                                            <p className="text-sm text-gray-600">Best Score</p>
                                        </div>
                                    </div>
                                    
                                    {userBestAttempt && (
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-sm">
                                                <span>Best Attempt Performance</span>
                                                <span>{userBestAttempt.result?.percentage.toFixed(1)}%</span>
                                            </div>
                                            <Progress 
                                                value={userBestAttempt.result?.percentage} 
                                                className={`h-2 ${
                                                    userBestAttempt.result?.passed ? 'bg-green-200' : 'bg-red-200'
                                                }`}
                                            />
                                        </div>
                                    )}

                                    {exam.maxAttempts && (
                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                            <p className="text-sm text-blue-800 text-center">
                                                Attempts used: {userAttempts.length} of {exam.maxAttempts}
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent User Attempts */}
                        {canStartExam && userAttempts.length > 0 && (
                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle>Your Recent Attempts</CardTitle>
                                        <CardDescription>Your latest exam attempts</CardDescription>
                                    </div>
                                    <Button 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}
                                    >
                                        View All
                                    </Button>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {userAttempts.slice(0, 3).map((attempt: any) => (
                                            <div 
                                                key={attempt.id} 
                                                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                                                onClick={() => router.push(`/dashboard/exams/${examId}/attempts/${attempt.id}`)}
                                            >
                                                <div className="flex items-center gap-3">
                                                    {getAttemptStatusIcon(attempt.status, attempt.result?.passed)}
                                                    <div>
                                                        <p className="font-medium text-sm">
                                                            {new Date(attempt.startedAt).toLocaleDateString()}
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {attempt.status === 'COMPLETED' 
                                                                ? `Score: ${attempt.result?.percentage.toFixed(1)}%`
                                                                : attempt.status.replace('_', ' ')
                                                            }
                                                        </p>
                                                    </div>
                                                </div>
                                                <Eye className="h-4 w-4 text-gray-400" />
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Questions Preview */}
                        {canEditExam && exam.questions && exam.questions.length > 0 && (
                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle>Exam Questions</CardTitle>
                                        <CardDescription>Preview of questions in this exam</CardDescription>
                                    </div>
                                    <Button 
                                        variant="outline" 
                                        size="sm"
                                        onClick={() => router.push(`/dashboard/exams/${examId}/questions`)}
                                    >
                                        Manage Questions
                                    </Button>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {exam.questions.slice(0, 5).map((eq: any, index: number) => (
                                            <div key={eq.id} className="p-3 border rounded-lg bg-white">
                                                <div className="flex items-start justify-between mb-2">
                                                    <Badge variant="outline" className="text-xs">
                                                        Q{index + 1} • {eq.question?.type?.replace('_', ' ') || 'Question'}
                                                    </Badge>
                                                    <Badge variant="secondary" className="text-xs">
                                                        {eq.points || 1} pts
                                                    </Badge>
                                                </div>
                                                <p className="text-sm font-medium line-clamp-2">
                                                    {eq.question?.text || 'Question text not available'}
                                                </p>
                                                {eq.question?.difficulty && (
                                                    <Badge 
                                                        variant={
                                                            eq.question.difficulty === 'EASY' ? 'success' :
                                                            eq.question.difficulty === 'MEDIUM' ? 'warning' : 'destructive'
                                                        }
                                                        className="mt-2 text-xs"
                                                    >
                                                        {eq.question.difficulty.toLowerCase()}
                                                    </Badge>
                                                )}
                                            </div>
                                        ))}
                                        {exam.questions.length > 5 && (
                                            <p className="text-sm text-gray-500 text-center mt-4">
                                                +{exam.questions.length - 5} more questions
                                            </p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Right Column - Analytics & Admin Features */}
                    <div className="space-y-6">
                        {/* Quick Stats */}
                        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <BarChart className="h-5 w-5" />
                                    Quick Stats
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Total Questions</span>
                                        <span className="font-semibold">{exam.questions?.length || 0}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Total Points</span>
                                        <span className="font-semibold">
                                            {exam.questions?.reduce((sum: number, eq: any) => sum + (eq.points || 1), 0) || 0}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Your Attempts</span>
                                        <span className="font-semibold">{userAttempts.length}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Analytics Overview */}
                        {analytics && canViewAllAttempts && (
                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="h-5 w-5" />
                                        Overall Analytics
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Total Attempts</span>
                                            <span className="font-semibold">{analytics.totalAttempts}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Completed</span>
                                            <span className="font-semibold">{analytics.completedAttempts}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Average Score</span>
                                            <span className="font-semibold">{analytics.averageScore?.toFixed(1)}%</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Pass Rate</span>
                                            <span className="font-semibold">{analytics.passRate?.toFixed(1)}%</span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Activity */}
                        {canViewAllAttempts && recentAttempts.length > 0 && (
                            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                                <CardHeader>
                                    <CardTitle>Recent Activity</CardTitle>
                                    <CardDescription>Latest attempts from all users</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {recentAttempts.slice(0, 4).map((attempt: any) => (
                                            <div key={attempt.id} className="flex items-center justify-between p-2">
                                                <div className="flex items-center gap-2">
                                                    {getAttemptStatusIcon(attempt.status, attempt.result?.passed)}
                                                    <div>
                                                        <p className="text-sm font-medium">
                                                            User {attempt.userId?.substring(0, 8) || 'Unknown'}...
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {new Date(attempt.startedAt).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                </div>
                                                {attempt.result && (
                                                    <Badge variant={attempt.result.passed ? 'success' : 'destructive'} className="text-xs">
                                                        {attempt.result.percentage.toFixed(1)}%
                                                    </Badge>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Exam Actions */}
                        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                            <CardHeader>
                                <CardTitle>Exam Actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {canEditExam && (
                                    <Button 
                                        variant="outline" 
                                        className="w-full justify-start"
                                        onClick={() => router.push(`/dashboard/exams/${examId}/questions`)}
                                    >
                                        <FileText className="h-4 w-4 mr-2" />
                                        Manage Questions
                                    </Button>
                                )}
                                
                                {canViewAllAttempts && (
                                    <Button 
                                        variant="outline" 
                                        className="w-full justify-start"
                                        onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}
                                    >
                                        <History className="h-4 w-4 mr-2" />
                                        View All Attempts
                                    </Button>
                                )}
                                
                                {canViewAllAttempts && (
                                    <Button 
                                        variant="outline" 
                                        className="w-full justify-start"
                                        onClick={() => router.push(`/dashboard/exams/${examId}/analytics`)}
                                    >
                                        <BarChart className="h-4 w-4 mr-2" />
                                        Detailed Analytics
                                    </Button>
                                )}
                                
                                {canEditExam && (
                                    <Button 
                                        variant="outline" 
                                        className="w-full justify-start"
                                        onClick={() => router.push(`/dashboard/exams/${examId}/settings`)}
                                    >
                                        <Settings className="h-4 w-4 mr-2" />
                                        Exam Settings
                                    </Button>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}