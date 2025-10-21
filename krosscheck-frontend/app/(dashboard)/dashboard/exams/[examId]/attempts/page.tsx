// app/dashboard/orgs/[orgId]/exams/[examId]/attempts/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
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
    Play,
    Clock,
    CheckCircle,
    XCircle,
    AlertTriangle,
    User,
    Calendar,
    BarChart3,
    AlertCircle
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import apiClient from '@/lib/api/client';

// Simple interface for the component
interface SimpleExamAttempt {
    id: string;
    examId: string;
    userId: string;
    status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
    startedAt: string;
    completedAt?: string;
    result?: {
        id: string;
        score: number;
        percentage: number;
        passed: boolean;
    };
    exam?: {
        id: string;
        title: string;
        duration?: number;
        passingScore?: number;
        maxAttempts?: number;
    };
}

export default function ExamAttemptsPage() {
    const params = useParams();
    const examId = params.examId as string;
    const orgId = params.orgId as string;
    const { org: activeOrg, user } = useAuth();
    const { toast } = useToast();

    const [attempts, setAttempts] = useState<SimpleExamAttempt[]>([]);
    const [exam, setExam] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [startingAttempt, setStartingAttempt] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [viewAsAdmin, setViewAsAdmin] = useState(false);
    const [examLoadError, setExamLoadError] = useState(false);

    if (!user?.id) {
        throw new Error('User not found');
    }

    useEffect(() => {
        if (user?.id) {
            loadData();
        }
    }, [user?.id, examId, viewAsAdmin]);

    const loadData = async () => {
        try {
            setLoading(true);
            setExamLoadError(false);

            // First, try to load attempts (this works with public route)
            let attemptsData = [];
            try {
                const attemptsRes = await apiClient.get(`/exams/${examId}/attempts`, {
                    params: { admin: viewAsAdmin }
                });
                attemptsData = attemptsRes.data;
            } catch (error: any) {
                // If public route fails, try org route as fallback
                if (orgId) {
                    try {
                        const attemptsRes = await apiClient.get(`/orgs/${orgId}/exams/${examId}/attempts`, {
                            params: { admin: viewAsAdmin }
                        });
                        attemptsData = attemptsRes.data;
                    } catch (orgError) {
                        console.error('Both routes failed for attempts:', orgError);
                        throw error; // Throw the original error
                    }
                } else {
                    throw error;
                }
            }

            setAttempts(attemptsData);

            // Try to load exam details - this might fail for public exams
            try {
                // First try org route if we have orgId
                if (orgId) {
                    const examRes = await apiClient.get(`/orgs/${orgId}/exams/${examId}`);
                    setExam(examRes.data);
                } else {
                    // If no orgId, try public route (even though it might fail)
                    try {
                        const examRes = await apiClient.get(`/exams/${examId}`);
                        setExam(examRes.data);
                    } catch (publicError) {
                        setExamLoadError(true);
                        // Create a minimal exam object from the attempts data
                        if (attemptsData.length > 0 && attemptsData[0].exam) {
                            setExam(attemptsData[0].exam);
                        } else {
                            setExam({
                                id: examId,
                                title: 'Exam',
                                description: 'Exam details not available'
                            });
                        }
                    }
                }
            } catch (examError: any) {
                setExamLoadError(true);
                // Create a minimal exam object from the attempts data
                if (attemptsData.length > 0 && attemptsData[0].exam) {
                    setExam(attemptsData[0].exam);
                } else {
                    setExam({
                        id: examId,
                        title: 'Exam',
                        description: 'Exam details not available'
                    });
                }
            }

        } catch (error: any) {
            console.error('Error loading data:', error);
            toast({
                title: "Error loading attempts",
                description: error.response?.data?.message || 'Failed to load exam attempts',
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const handleStartAttempt = async () => {
        try {
            setStartingAttempt(true);

            // Try public route first (since we know it works)
            let newAttempt;
            try {
                const res = await apiClient.post(`/exams/${examId}/attempts`);
                newAttempt = res.data;
            } catch (error: any) {
                // If public route fails, try org route as fallback
                if (orgId) {
                    const res = await apiClient.post(`/orgs/${orgId}/exams/${examId}/attempts`);
                    newAttempt = res.data;
                } else {
                    throw error;
                }
            }

            toast({
                title: "Attempt started",
                description: "Good luck with your exam!",
                className: "bg-green-50 text-green-800 border-green-200"
            });

            window.location.href = `/dashboard/exams/${examId}/attempt/${newAttempt.id}`;
        } catch (error: any) {
            console.error('Error starting attempt:', error);
            toast({
                title: "Error starting attempt",
                description: error.response?.data?.message || 'Failed to start exam attempt',
                variant: "destructive"
            });
        } finally {
            setStartingAttempt(false);
        }
    };

    // Rest of your component remains mostly the same...
    const getStatusBadge = (status: string, result?: any) => {
        if (result) {
            return (
                <Badge variant={result.passed ? 'success' : 'destructive'}>
                    {result.passed ? 'PASSED' : 'FAILED'}
                </Badge>
            );
        }

        switch (status) {
            case 'IN_PROGRESS':
                return <Badge variant="warning">In Progress</Badge>;
            case 'COMPLETED':
                return <Badge variant="secondary">Completed</Badge>;
            case 'ABANDONED':
                return <Badge variant="destructive">Abandoned</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const getTimeRemaining = (attempt: SimpleExamAttempt) => {
        const examDuration = attempt.exam?.duration || exam?.duration;
        if (!examDuration || !attempt.startedAt) return null;

        const startedAt = new Date(attempt.startedAt);
        const endTime = new Date(startedAt.getTime() + examDuration * 60000);
        const now = new Date();

        if (now > endTime) return 'Time expired';

        const remainingMs = endTime.getTime() - now.getTime();
        const remainingMinutes = Math.floor(remainingMs / 60000);
        return `${remainingMinutes}m remaining`;
    };

    const filteredAttempts = attempts.filter(attempt => {
        const matchesSearch =
            attempt.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
            attempt.status.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || attempt.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    if (loading) {
        return (
            <div className="container mx-auto p-6 space-y-6">
                <div className="flex items-center justify-between">
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="h-4 w-48" />
                    </div>
                    <Skeleton className="h-10 w-40" />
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
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold text-gray-900">Exam Attempts</h1>
                    <p className="text-gray-600">
                        Attempts for: <span className="font-semibold">{exam?.title || 'Exam'}</span>
                        {examLoadError && (
                            <Badge variant="outline" className="ml-2 text-orange-600 bg-orange-50">
                                Limited Information
                            </Badge>
                        )}
                    </p>
                    {exam?.maxAttempts && (
                        <p className="text-sm text-gray-500">
                            Maximum attempts: {exam.maxAttempts}
                        </p>
                    )}
                    {examLoadError && (
                        <p className="text-sm text-orange-600">
                            Some exam details are not available for public access
                        </p>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                    {!viewAsAdmin && (
                        <Button
                            onClick={handleStartAttempt}
                            disabled={startingAttempt}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Play className="h-4 w-4 mr-2" />
                            {startingAttempt ? 'Starting...' : 'Start New Attempt'}
                        </Button>
                    )}

                    <Button variant="outline" onClick={loadData}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Admin View Toggle */}
            {user?.roles && (
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="font-medium">Admin View</h3>
                                <p className="text-sm text-gray-500">
                                    {viewAsAdmin ? 'Viewing all attempts' : 'Viewing your attempts only'}
                                </p>
                            </div>
                            <Button
                                variant={viewAsAdmin ? "default" : "outline"}
                                onClick={() => setViewAsAdmin(!viewAsAdmin)}
                            >
                                {viewAsAdmin ? 'Exit Admin View' : 'View All Attempts'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-blue-50 border-blue-200">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-blue-800 flex items-center">
                            <BarChart3 className="h-4 w-4 mr-2" />
                            Total Attempts
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-900">{attempts.length}</div>
                        <p className="text-xs text-blue-700 mt-1">All attempts</p>
                    </CardContent>
                </Card>

                <Card className="bg-green-50 border-green-200">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-green-800 flex items-center">
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Completed
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-900">
                            {attempts.filter(a => a.status === 'COMPLETED').length}
                        </div>
                        <p className="text-xs text-green-700 mt-1">Finished attempts</p>
                    </CardContent>
                </Card>

                <Card className="bg-amber-50 border-amber-200">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-amber-800 flex items-center">
                            <AlertTriangle className="h-4 w-4 mr-2" />
                            In Progress
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-900">
                            {attempts.filter(a => a.status === 'IN_PROGRESS').length}
                        </div>
                        <p className="text-xs text-amber-700 mt-1">Active attempts</p>
                    </CardContent>
                </Card>

                <Card className="bg-purple-50 border-purple-200">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-purple-800 flex items-center">
                            <User className="h-4 w-4 mr-2" />
                            Pass Rate
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-purple-900">
                            {attempts.filter(a => a.result?.passed).length}
                        </div>
                        <p className="text-xs text-purple-700 mt-1">Successful attempts</p>
                    </CardContent>
                </Card>
            </div>

            {/* Search and Filters */}
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                            <Input
                                placeholder="Search attempts..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline">
                                    <Filter className="h-4 w-4 mr-2" />
                                    Status: {statusFilter === 'all' ? 'All' : statusFilter}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setStatusFilter('all')}>
                                    All Statuses
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setStatusFilter('IN_PROGRESS')}>
                                    In Progress
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setStatusFilter('COMPLETED')}>
                                    Completed
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setStatusFilter('ABANDONED')}>
                                    Abandoned
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardContent>
            </Card>

            {/* Attempts Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Exam Attempts</CardTitle>
                    <CardDescription>
                        {filteredAttempts.length} attempt{filteredAttempts.length !== 1 ? 's' : ''} found
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {viewAsAdmin && <TableHead>User</TableHead>}
                                <TableHead>Status</TableHead>
                                <TableHead>Score</TableHead>
                                <TableHead>Started</TableHead>
                                <TableHead>Duration</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredAttempts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={viewAsAdmin ? 6 : 5} className="text-center py-8 text-gray-500">
                                        <div className="flex flex-col items-center">
                                            <BarChart3 className="h-12 w-12 text-gray-300 mb-2" />
                                            <p>No attempts found</p>
                                            <p className="text-sm">Try adjusting your search or filters</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredAttempts.map((attempt) => (
                                    <TableRow key={attempt.id}>
                                        {viewAsAdmin && (
                                            <TableCell>
                                                <div className="text-sm text-gray-600">
                                                    User ID: {attempt.userId}
                                                </div>
                                            </TableCell>
                                        )}
                                        <TableCell>
                                            {getStatusBadge(attempt.status, attempt.result)}
                                        </TableCell>
                                        <TableCell>
                                            {attempt.result ? (
                                                <div className="flex items-center gap-2">
                                                    <Badge variant={attempt.result.passed ? 'success' : 'destructive'}>
                                                        {attempt.result.percentage.toFixed(1)}%
                                                    </Badge>
                                                    {attempt.result.passed ? (
                                                        <CheckCircle className="h-4 w-4 text-green-500" />
                                                    ) : (
                                                        <XCircle className="h-4 w-4 text-red-500" />
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm">
                                                {new Date(attempt.startedAt).toLocaleDateString()}
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                {new Date(attempt.startedAt).toLocaleTimeString()}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {attempt.status === 'IN_PROGRESS' ? (
                                                <div className="flex items-center gap-2 text-amber-600">
                                                    <Clock className="h-4 w-4" />
                                                    <span className="text-sm">{getTimeRemaining(attempt)}</span>
                                                </div>
                                            ) : attempt.completedAt ? (
                                                <div className="text-sm text-gray-600">
                                                    {Math.round(
                                                        (new Date(attempt.completedAt).getTime() -
                                                            new Date(attempt.startedAt).getTime()) / 60000
                                                    )} minutes
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    asChild
                                                >
                                                    <Link href={`/dashboard/exams/${examId}/attempts/${attempt.id}`}>
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                </Button>

                                                {attempt.status === 'IN_PROGRESS' && !viewAsAdmin && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                    >
                                                        <Link href={`/dashboard/exams/${examId}/attempt/${attempt.id}`}>
                                                            <Play className="h-4 w-4" />
                                                        </Link>
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}