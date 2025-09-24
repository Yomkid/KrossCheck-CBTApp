// app/dashboard/orgs/[orgId]/exams/[examId]/results/[resultId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { resultsService, type ExamResult } from '@/lib/services/results.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, Download, FileText, User, Calendar, Clock } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export default function ResultDetailPage() {
    const params = useParams();
    const orgId = params.orgId as string;
    const examId = params.examId as string;
    const resultId = params.resultId as string;
    const { org: activeOrg } = useAuth();
    const { toast } = useToast();

    const [result, setResult] = useState<ExamResult | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (activeOrg?.id) {
            loadResult();
        }
    }, [activeOrg?.id, orgId, examId, resultId]);

    const loadResult = async () => {
        try {
            setLoading(true);
            const resultData = await resultsService.getResult(orgId, examId, resultId);
            setResult(resultData);
        } catch (error: any) {
            console.error('Error loading result:', error);
            toast({
                title: "Error loading result",
                description: error.response?.data?.message || 'Failed to load result details',
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div>Loading...</div>;
    }

    if (!result) {
        return <div>Result not found</div>;
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" asChild>
                    <Link href={`/dashboard/orgs/${orgId}/exams/${examId}/results`}>
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Back to Results
                    </Link>
                </Button>
                <div>
                    <h1 className="text-3xl font-bold">Result Details</h1>
                    <p className="text-gray-600">Detailed view of exam performance</p>
                </div>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Score Summary */}
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Performance Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="text-center">
                            <div className="text-4xl font-bold text-primary">
                                {result.percentage.toFixed(1)}%
                            </div>
                            <Badge variant={result.passed ? 'success' : 'destructive'} className="mt-2">
                                {result.passed ? 'PASSED' : 'FAILED'}
                            </Badge>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span>Score:</span>
                                <span className="font-medium">{result.score} points</span>
                            </div>
                            <Progress value={result.percentage} className="h-2" />
                        </div>
                    </CardContent>
                </Card>

                {/* Student Information */}
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Student Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex items-center gap-3">
                                <User className="h-5 w-5 text-gray-400" />
                                <div>
                                    <p className="text-sm text-gray-500">Student</p>
                                    <p className="font-medium">
                                        {result.attempt?.user?.firstName} {result.attempt?.user?.lastName}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <FileText className="h-5 w-5 text-gray-400" />
                                <div>
                                    <p className="text-sm text-gray-500">Email</p>
                                    <p className="font-medium">{result.attempt?.user?.email}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Calendar className="h-5 w-5 text-gray-400" />
                                <div>
                                    <p className="text-sm text-gray-500">Completed</p>
                                    <p className="font-medium">
                                        {result.attempt?.completedAt
                                            ? new Date(result.attempt.completedAt).toLocaleDateString()
                                            : 'Not completed'
                                        }
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Clock className="h-5 w-5 text-gray-400" />
                                <div>
                                    <p className="text-sm text-gray-500">Duration</p>
                                    <p className="font-medium">--:--</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Answer Review Section */}
            <Card>
                <CardHeader>
                    <CardTitle>Answer Review</CardTitle>
                    <CardDescription>
                        Detailed breakdown of questions and answers
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center text-gray-500 py-8">
                        <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>Answer review functionality coming soon</p>
                        <p className="text-sm">This section will show detailed question-by-question analysis</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}