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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
    Share2,
    ChevronLeft,
    MoreVertical,
    Copy,
    Archive,
    Pencil,
    Trash2,
    EyeOff,
    BarChart3,
    Grid3x3,
    List,
    Timer,
    Trophy,
    Percent,
    Zap,
    Shield,
    Lock,
    Globe,
    Sparkles,
    BookOpen,
    Brain,
    Target as TargetIcon,
    TrendingUp,
    UsersRound,
    Clock4,
    CalendarDays,
    FileCheck,
    GraduationCap
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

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
    const [activeTab, setActiveTab] = useState('overview');

    useEffect(() => {
        loadExamData();
    }, [examId, user?.id]);

    const loadExamData = async () => {
        try {
            setLoading(true);
            
            const [examData, attemptsData] = await Promise.all([
                examsService.safeGetOne(examId, activeOrg?.id),
                attemptsService.listAttempts(examId, activeOrg?.id, user?.roles?.some(r => r.permissions?.includes('ATTEMPT_READ_ALL')))
            ]);

            setExam(examData);
            setRecentAttempts(attemptsData.slice(0, 5));
            
            const userAttempts = attemptsData.filter((attempt: any) => attempt.userId === user?.id);
            setUserAttempts(userAttempts);

            // Enhanced analytics
            if (attemptsData.length > 0) {
                const completedAttempts = attemptsData.filter((a: any) => a.status === 'COMPLETED');
                const averageScore = completedAttempts.length > 0 
                    ? completedAttempts.reduce((acc: number, attempt: any) => 
                        acc + (attempt.result?.percentage || 0), 0) / completedAttempts.length
                    : 0;
                const passRate = completedAttempts.length > 0
                    ? (completedAttempts.filter((a: any) => a.result?.passed).length / completedAttempts.length) * 100
                    : 0;
                
                // Calculate difficulty distribution
                const scores = completedAttempts.map((a: any) => a.result?.percentage || 0);
                const avgTime = completedAttempts.reduce((acc, a) => acc + (a.duration || 0), 0) / completedAttempts.length;

                setAnalytics({
                    totalAttempts: attemptsData.length,
                    completedAttempts: completedAttempts.length,
                    averageScore,
                    passRate,
                    minScore: Math.min(...scores),
                    maxScore: Math.max(...scores),
                    avgTimeMinutes: Math.round(avgTime / 60000),
                    completionRate: (completedAttempts.length / attemptsData.length) * 100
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

    const handleCopyExam = () => {
        navigator.clipboard.writeText(`${window.location.origin}/dashboard/exams/${examId}`);
        toast({
            title: "Link copied",
            description: "Exam link copied to clipboard",
        });
    };

    const handleArchiveExam = async () => {
        if (!confirm('Are you sure you want to archive this exam? It will no longer be available for new attempts.')) return;
        
        try {
            if (!activeOrg?.id) throw new Error('Organization ID is required');
            await examsService.update(examId, activeOrg.id, { status: 'ARCHIVED' });
            toast({
                title: "Exam archived",
                description: "The exam has been successfully archived.",
            });
            loadExamData();
        } catch (error: any) {
            toast({
                title: "Error archiving exam",
                description: error.response?.data?.message || 'Failed to archive exam',
                variant: "destructive"
            });
        }
    };

    const getExamStatusColor = (status: string) => {
        switch (status) {
            case 'PUBLISHED': return 'bg-green-100 text-green-800 border-green-200';
            case 'DRAFT': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'ARCHIVED': return 'bg-gray-100 text-gray-800 border-gray-200';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'PUBLISHED': return <Globe className="h-4 w-4" />;
            case 'DRAFT': return <Pencil className="h-4 w-4" />;
            case 'ARCHIVED': return <Archive className="h-4 w-4" />;
            default: return null;
        }
    };

    const getAttemptStatusIcon = (status: string, passed?: boolean) => {
        switch (status) {
            case 'COMPLETED':
                return passed ? 
                    <CheckCircle2 className="h-5 w-5 text-green-600" /> : 
                    <XCircle className="h-5 w-5 text-red-600" />;
            case 'IN_PROGRESS':
                return <Timer className="h-5 w-5 text-blue-600 animate-pulse" />;
            case 'ABANDONED':
                return <AlertCircle className="h-5 w-5 text-orange-600" />;
            default:
                return <Clock className="h-5 w-5 text-gray-600" />;
        }
    };

    const canEditExam = user?.roles?.some((r: any) => r.permissions?.includes('EXAM_UPDATE'));
    const canViewAllAttempts = user?.roles?.some((r: any) => r.permissions?.includes('ATTEMPT_READ_ALL'));
    const canStartExam = user?.roles?.some((r: any) => r.permissions?.includes('ATTEMPT_CREATE'));

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
                <div className="container mx-auto p-6">
                    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                        <div className="relative">
                            <div className="h-16 w-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 animate-pulse"></div>
                            <Loader2 className="h-12 w-12 animate-spin text-white absolute top-2 left-2" />
                        </div>
                        <div className="text-center space-y-2">
                            <h3 className="text-lg font-semibold text-gray-900">Loading Exam</h3>
                            <p className="text-sm text-gray-500">Fetching exam details and analytics...</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!exam) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
                <div className="container mx-auto p-6">
                    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
                        <div className="bg-gradient-to-br from-red-100 to-pink-100 p-6 rounded-2xl">
                            <AlertCircle className="h-20 w-20 text-red-500" />
                        </div>
                        <div className="text-center space-y-3">
                            <h1 className="text-3xl font-bold text-gray-900">Exam Not Found</h1>
                            <p className="text-lg text-gray-600 max-w-md">
                                The exam you're looking for doesn't exist or you don't have permission to access it.
                            </p>
                        </div>
                        <Button 
                            onClick={() => router.push('/dashboard/exams')}
                            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                        >
                            <ChevronLeft className="h-4 w-4 mr-2" />
                            Back to Exams
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    const userBestAttempt = userAttempts
        .filter((a: any) => a.status === 'COMPLETED')
        .sort((a: any, b: any) => (b.result?.percentage || 0) - (a.result?.percentage || 0))[0];

    const remainingAttempts = exam.maxAttempts ? exam.maxAttempts - userAttempts.length : Infinity;
    const hasAttemptsLeft = remainingAttempts > 0;

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
            {/* Header Section */}
            <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
                        <div className="flex items-center gap-3">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => router.push('/dashboard/exams')}
                                className="rounded-full hover:bg-gray-100"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </Button>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 line-clamp-1">
                                    {exam.title}
                                </h1>
                                <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className={`text-xs font-medium ${getExamStatusColor(exam.status)}`}>
                                        {getStatusIcon(exam.status)}
                                        {exam.status}
                                    </Badge>
                                    {exam.isPublic && (
                                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                            <Globe className="h-3 w-3 mr-1" />
                                            Public
                                        </Badge>
                                    )}
                                    <span className="text-xs text-gray-500">
                                        ID: {exam.id.substring(0, 8)}...
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {canEditExam && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="sm" className="rounded-full">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48">
                                        <DropdownMenuItem onClick={() => router.push(`/dashboard/exams/${examId}/edit`)}>
                                            <Edit className="h-4 w-4 mr-2" />
                                            Edit Exam
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => router.push(`/dashboard/exams/${examId}/questions`)}>
                                            <FileText className="h-4 w-4 mr-2" />
                                            Manage Questions
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={handleCopyExam}>
                                            <Copy className="h-4 w-4 mr-2" />
                                            Copy Link
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        {exam.status !== 'ARCHIVED' && (
                                            <DropdownMenuItem onClick={handleArchiveExam} className="text-orange-600">
                                                <Archive className="h-4 w-4 mr-2" />
                                                Archive Exam
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem className="text-red-600">
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Delete Exam
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}

                            {canStartExam && exam.status === 'PUBLISHED' && hasAttemptsLeft && (
                                <Button
                                    onClick={handleStartExam}
                                    disabled={starting}
                                    size="lg"
                                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg shadow-green-200 rounded-full px-6"
                                >
                                    {starting ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    ) : (
                                        <Play className="h-4 w-4 mr-2" />
                                    )}
                                    {userAttempts.some((a: any) => a.status === 'IN_PROGRESS') ? 'Continue' : 'Start Exam'}
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Tabs Navigation */}
                    <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <TabsList className="h-12 bg-transparent p-0">
                            <TabsTrigger 
                                value="overview" 
                                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
                            >
                                <Sparkles className="h-4 w-4 mr-2" />
                                Overview
                            </TabsTrigger>
                            <TabsTrigger 
                                value="questions" 
                                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
                            >
                                <BookOpen className="h-4 w-4 mr-2" />
                                Questions ({exam.questions?.length || 0})
                            </TabsTrigger>
                            <TabsTrigger 
                                value="attempts" 
                                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
                            >
                                <History className="h-4 w-4 mr-2" />
                                Attempts ({recentAttempts.length})
                            </TabsTrigger>
                            <TabsTrigger 
                                value="analytics" 
                                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
                            >
                                <BarChart3 className="h-4 w-4 mr-2" />
                                Analytics
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>
                </div>
            </div>

            {/* Main Content */}
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Key Metrics Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-100 shadow-sm">
                                <CardContent className="p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-blue-600">Duration</p>
                                            <p className="text-2xl font-bold text-gray-900 mt-1">{exam.duration || '∞'}</p>
                                            <p className="text-xs text-gray-500">minutes</p>
                                        </div>
                                        <div className="p-2 bg-blue-100 rounded-lg">
                                            <Clock className="h-6 w-6 text-blue-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-gradient-to-br from-green-50 to-white border-green-100 shadow-sm">
                                <CardContent className="p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-green-600">Passing Score</p>
                                            <p className="text-2xl font-bold text-gray-900 mt-1">{exam.passingScore}%</p>
                                            <p className="text-xs text-gray-500">required</p>
                                        </div>
                                        <div className="p-2 bg-green-100 rounded-lg">
                                            <TargetIcon className="h-6 w-6 text-green-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-100 shadow-sm">
                                <CardContent className="p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-purple-600">Max Attempts</p>
                                            <p className="text-2xl font-bold text-gray-900 mt-1">
                                                {exam.maxAttempts || '∞'}
                                            </p>
                                            <p className="text-xs text-gray-500">allowed</p>
                                        </div>
                                        <div className="p-2 bg-purple-100 rounded-lg">
                                            <Repeat className="h-6 w-6 text-purple-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-gradient-to-br from-amber-50 to-white border-amber-100 shadow-sm">
                                <CardContent className="p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-amber-600">Your Attempts</p>
                                            <p className="text-2xl font-bold text-gray-900 mt-1">{userAttempts.length}</p>
                                            <p className="text-xs text-gray-500">
                                                {hasAttemptsLeft ? `${remainingAttempts} left` : 'No attempts left'}
                                            </p>
                                        </div>
                                        <div className="p-2 bg-amber-100 rounded-lg">
                                            <GraduationCap className="h-6 w-6 text-amber-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Description Card */}
                        {exam.description && (
                            <Card className="border-0 shadow-sm bg-white">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Brain className="h-5 w-5 text-gray-600" />
                                        Exam Description
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="prose prose-sm max-w-none text-gray-700">
                                        <div dangerouslySetInnerHTML={{ __html: exam.description }} />
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Your Progress Card */}
                        {canStartExam && userAttempts.length > 0 && (
                            <Card className="border-0 shadow-sm bg-white">
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-lg flex items-center gap-2">
                                                <Trophy className="h-5 w-5 text-amber-600" />
                                                Your Progress
                                            </CardTitle>
                                            <CardDescription>
                                                Track your performance and improvement
                                            </CardDescription>
                                        </div>
                                        <Badge variant="outline" className="text-xs">
                                            {userAttempts.length} attempt{userAttempts.length !== 1 ? 's' : ''}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* Best Score */}
                                    {userBestAttempt && (
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <div className="space-y-1">
                                                    <p className="text-sm font-medium text-gray-700">Best Score</p>
                                                    <p className="text-2xl font-bold text-gray-900">
                                                        {userBestAttempt.result?.percentage.toFixed(1)}%
                                                    </p>
                                                    <div className="flex items-center gap-2">
                                                        <Badge variant={userBestAttempt.result?.passed ? 'success' : 'destructive'} className="text-xs">
                                                            {userBestAttempt.result?.passed ? 'PASSED' : 'FAILED'}
                                                        </Badge>
                                                        <span className="text-xs text-gray-500">
                                                            {new Date(userBestAttempt.completedAt).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-3xl font-bold text-amber-600">
                                                        {userBestAttempt.result?.percentage >= exam.passingScore ? '🏆' : '📈'}
                                                    </div>
                                                </div>
                                            </div>
                                            <Progress 
                                                value={userBestAttempt.result?.percentage} 
                                                className={`h-2 ${
                                                    userBestAttempt.result?.passed 
                                                        ? 'bg-gradient-to-r from-green-400 to-emerald-500' 
                                                        : 'bg-gradient-to-r from-red-400 to-orange-500'
                                                }`}
                                            />
                                        </div>
                                    )}

                                    {/* Attempts History */}
                                    <div className="space-y-3">
                                        <h4 className="text-sm font-medium text-gray-700">Recent Attempts</h4>
                                        <div className="space-y-2">
                                            {userAttempts.slice(0, 3).map((attempt: any) => (
                                                <div 
                                                    key={attempt.id} 
                                                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                                                    onClick={() => router.push(`/dashboard/exams/${examId}/attempts/${attempt.id}`)}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        {getAttemptStatusIcon(attempt.status, attempt.result?.passed)}
                                                        <div>
                                                            <p className="font-medium text-sm text-gray-900">
                                                                {new Date(attempt.startedAt).toLocaleDateString('en-US', {
                                                                    month: 'short',
                                                                    day: 'numeric',
                                                                    hour: '2-digit',
                                                                    minute: '2-digit'
                                                                })}
                                                            </p>
                                                            <p className="text-xs text-gray-500">
                                                                {attempt.status === 'COMPLETED' 
                                                                    ? `Score: ${attempt.result?.percentage.toFixed(1)}%`
                                                                    : attempt.status.replace('_', ' ').toLowerCase()
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Questions Preview */}
                        {exam.questions && exam.questions.length > 0 && (
                            <Card className="border-0 shadow-sm bg-white">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <FileCheck className="h-5 w-5 text-blue-600" />
                                            Questions Preview
                                        </CardTitle>
                                        <CardDescription>
                                            Overview of questions included in this exam
                                        </CardDescription>
                                    </div>
                                    {canEditExam && (
                                        <Button 
                                            variant="outline" 
                                            size="sm"
                                            onClick={() => router.push(`/dashboard/exams/${examId}/questions`)}
                                            className="rounded-full"
                                        >
                                            <Pencil className="h-4 w-4 mr-2" />
                                            Edit All
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {exam.questions.slice(0, 6).map((eq: any, index: number) => (
                                            <div key={eq.id} className="group border rounded-lg p-4 hover:border-blue-300 hover:shadow-sm transition-all">
                                                <div className="flex items-start justify-between mb-3">
                                                    <div className="flex items-center gap-2">
                                                        <div className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                                                            {index + 1}
                                                        </div>
                                                        <Badge variant="outline" className="text-xs">
                                                            {eq.question?.type?.replace('_', ' ') || 'Question'}
                                                        </Badge>
                                                    </div>
                                                    <Badge variant="secondary" className="text-xs bg-amber-50 text-amber-700">
                                                        <Zap className="h-3 w-3 mr-1" />
                                                        {eq.points || 1} pt{eq.points !== 1 ? 's' : ''}
                                                    </Badge>
                                                </div>
                                                <p className="text-sm font-medium text-gray-900 line-clamp-2 mb-2">
                                                    {eq.question?.text || 'Question text not available'}
                                                </p>
                                                {eq.question?.difficulty && (
                                                    <Badge 
                                                        variant="outline"
                                                        className={`text-xs ${
                                                            eq.question.difficulty === 'EASY' 
                                                                ? 'bg-green-50 text-green-700 border-green-200' 
                                                                : eq.question.difficulty === 'MEDIUM' 
                                                                ? 'bg-yellow-50 text-yellow-700 border-yellow-200' 
                                                                : 'bg-red-50 text-red-700 border-red-200'
                                                        }`}
                                                    >
                                                        {eq.question.difficulty.toLowerCase()}
                                                    </Badge>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    {exam.questions.length > 6 && (
                                        <div className="mt-4 pt-4 border-t">
                                            <Button 
                                                variant="ghost" 
                                                className="w-full text-sm"
                                                onClick={() => setActiveTab('questions')}
                                            >
                                                View all {exam.questions.length} questions
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Right Column - Sidebar */}
                    <div className="space-y-6">
                        {/* Quick Actions Card */}
                        <Card className="border-0 shadow-sm bg-gradient-to-br from-white to-gray-50">
                            <CardHeader>
                                <CardTitle className="text-lg">Quick Actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {canStartExam && exam.status === 'PUBLISHED' && hasAttemptsLeft && (
                                    <Button 
                                        onClick={handleStartExam}
                                        disabled={starting}
                                        className="w-full justify-start h-12 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                                    >
                                        {starting ? (
                                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                        ) : (
                                            <Play className="h-4 w-4 mr-2" />
                                        )}
                                        {userAttempts.some((a: any) => a.status === 'IN_PROGRESS') ? 'Continue Exam' : 'Start New Attempt'}
                                    </Button>
                                )}

                                <Button 
                                    variant="outline" 
                                    className="w-full justify-start h-12"
                                    onClick={() => router.push(`/dashboard/exams/${examId}/attempt`)}
                                >
                                    <Play className="h-4 w-4 mr-2" />
                                    Start Exam
                                </Button>

                                {canViewAllAttempts && (
                                    <Button 
                                        variant="outline" 
                                        className="w-full justify-start h-12"
                                        onClick={() => router.push(`/dashboard/exams/${examId}/attempts`)}
                                    >
                                        <UsersRound className="h-4 w-4 mr-2" />
                                        View All Attempts ({recentAttempts.length})
                                    </Button>
                                )}

                                {canEditExam && (
                                    <>
                                        <Button 
                                            variant="outline" 
                                            className="w-full justify-start h-12"
                                            onClick={() => router.push(`/dashboard/exams/${examId}/questions`)}
                                        >
                                            <BookOpen className="h-4 w-4 mr-2" />
                                            Manage Questions
                                        </Button>
                                        <Button 
                                            variant="outline" 
                                            className="w-full justify-start h-12"
                                            onClick={() => router.push(`/dashboard/exams/${examId}/settings`)}
                                        >
                                            <Settings className="h-4 w-4 mr-2" />
                                            Exam Settings
                                        </Button>
                                    </>
                                )}
                            </CardContent>
                        </Card>

                        {/* Exam Information */}
                        <Card className="border-0 shadow-sm bg-white">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <CalendarDays className="h-5 w-5 text-gray-600" />
                                    Exam Information
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Created On</span>
                                        <span className="text-sm font-medium">{new Date(exam.createdAt).toLocaleDateString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Last Updated</span>
                                        <span className="text-sm font-medium">{new Date(exam.updatedAt).toLocaleDateString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Question Count</span>
                                        <span className="text-sm font-medium">{exam.questions?.length || 0}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Total Points</span>
                                        <span className="text-sm font-medium">
                                            {exam.questions?.reduce((sum: number, eq: any) => sum + (eq.points || 1), 0) || 0}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Visibility</span>
                                        <Badge variant="outline" className="text-xs">
                                            {exam.isPublic ? 'Public' : 'Private'}
                                        </Badge>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Analytics Overview */}
                        {analytics && (canViewAllAttempts || canEditExam) && (
                            <Card className="border-0 shadow-sm bg-gradient-to-br from-white to-blue-50">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <TrendingUp className="h-5 w-5 text-blue-600" />
                                        Performance Overview
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Total Attempts</span>
                                            <span className="text-sm font-bold text-gray-900">{analytics.totalAttempts}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Completion Rate</span>
                                            <span className="text-sm font-bold text-gray-900">{analytics.completionRate.toFixed(1)}%</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Average Score</span>
                                            <span className="text-sm font-bold text-gray-900">{analytics.averageScore.toFixed(1)}%</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Pass Rate</span>
                                            <span className="text-sm font-bold text-gray-900">{analytics.passRate.toFixed(1)}%</span>
                                        </div>
                                        {analytics.avgTimeMinutes > 0 && (
                                            <div className="flex justify-between items-center">
                                                <span className="text-sm text-gray-600">Avg. Time</span>
                                                <span className="text-sm font-bold text-gray-900">{analytics.avgTimeMinutes}m</span>
                                            </div>
                                        )}
                                    </div>
                                    {analytics.totalAttempts > 0 && (
                                        <Button 
                                            variant="ghost" 
                                            className="w-full text-sm text-blue-600"
                                            onClick={() => setActiveTab('analytics')}
                                        >
                                            View detailed analytics
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Activity */}
                        {recentAttempts.length > 0 && (
                            <Card className="border-0 shadow-sm bg-white">
                                <CardHeader>
                                    <CardTitle className="text-lg">Recent Activity</CardTitle>
                                    <CardDescription>Latest attempts from users</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {recentAttempts.slice(0, 4).map((attempt: any) => (
                                            <div key={attempt.id} className="flex items-center gap-3 p-2">
                                                <div className="flex-shrink-0">
                                                    {getAttemptStatusIcon(attempt.status, attempt.result?.passed)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 truncate">
                                                        {attempt.user?.name || `User ${attempt.userId?.substring(0, 6)}...`}
                                                    </p>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs text-gray-500">
                                                            {new Date(attempt.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                        {attempt.result && (
                                                            <Badge 
                                                                variant="outline" 
                                                                className={`text-xs ${
                                                                    attempt.result.passed 
                                                                        ? 'bg-green-50 text-green-700 border-green-200' 
                                                                        : 'bg-red-50 text-red-700 border-red-200'
                                                                }`}
                                                            >
                                                                {attempt.result.percentage.toFixed(1)}%
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}