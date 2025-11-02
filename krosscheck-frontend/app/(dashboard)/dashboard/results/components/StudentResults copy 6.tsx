'use client';

import React, { useEffect, useState } from 'react';
import { resultsService, UserResult, UserResultsSummary, ExamResult } from '@/lib/services/results.service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, TrendingUp, Trophy, Activity, Download, Clock, Award, Target, BarChart3, FileText, Eye } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const COLORS = ['#10b981', '#ef4444'];

// Type guard functions
const isUserResult = (result: any): result is UserResult => {
    return result && typeof result === 'object' && 'examTitle' in result;
};

const isExamResult = (result: any): result is ExamResult => {
    return result && typeof result === 'object' && 'attempt' in result;
};

// Safe number formatting function
const safeToFixed = (value: number | undefined | null, decimals: number = 1): string => {
    if (value === undefined || value === null || isNaN(value)) {
        return '0.0';
    }
    return value.toFixed(decimals);
};

export default function StudentResults() {
    const [results, setResults] = useState<(UserResult | ExamResult)[]>([]);
    const [summary, setSummary] = useState<UserResultsSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'detailed'>('overview');
    const [downloadingCertificates, setDownloadingCertificates] = useState<Set<string>>(new Set());
    const [downloadingReports, setDownloadingReports] = useState<Set<string>>(new Set());
    const [viewingAnalysis, setViewingAnalysis] = useState<Set<string>>(new Set());

    useEffect(() => {
        const fetchData = async () => {
            try {
                let resultsData: (UserResult | ExamResult)[] = [];
                let summaryData: UserResultsSummary | null = null;

                try {
                    const data = await resultsService.getMyResults();
                    resultsData = Array.isArray(data) ? data : [];
                    console.log('Results data:', resultsData);
                } catch (error) {
                    console.log('User results endpoint not available');
                }

                try {
                    summaryData = await resultsService.getMyResultsSummary();
                    console.log('Summary data:', summaryData);
                } catch (error) {
                    console.log('Summary endpoint not available');
                }

                setResults(resultsData);
                setSummary(summaryData);
            } catch (error) {
                console.error('Failed to fetch results', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Helper functions (keep all your existing helper functions here)
    const getExamTitle = (result: UserResult | ExamResult): string => {
        if (isUserResult(result)) {
            return result.examTitle || 'Unknown Exam';
        } else if (isExamResult(result)) {
            return result.attempt?.exam?.title || 'Unknown Exam';
        }
        return 'Unknown Exam';
    };

    const getPercentage = (result: UserResult | ExamResult): number => {
        if (isUserResult(result)) {
            return result.percentage || 0;
        } else if (isExamResult(result)) {
            return result.score || 0;
        }
        return 0;
    };

    const getCompletedDate = (result: UserResult | ExamResult): string => {
        if (isUserResult(result)) {
            return result.completedAt || result.createdAt || new Date().toISOString();
        } else if (isExamResult(result)) {
            return result.createdAt || new Date().toISOString();
        }
        return new Date().toISOString();
    };

    const isPassed = (result: UserResult | ExamResult): boolean => {
        if (isUserResult(result)) {
            return result.passed || false;
        } else if (isExamResult(result)) {
            return (result.score || 0) >= (result.attempt?.exam?.passingScore || 70);
        }
        return false;
    };

    const getExamId = (result: UserResult | ExamResult): string => {
        if (isUserResult(result)) {
            return result.examId || 'unknown';
        } else if (isExamResult(result)) {
            return result.examId || 'unknown';
        }
        return 'unknown';
    };

    const getResultId = (result: UserResult | ExamResult): string => {
        if (isUserResult(result)) {
            return result.id || 'unknown';
        } else if (isExamResult(result)) {
            return result.attemptId || result.id || 'unknown';
        }
        return 'unknown';
    };

    const getScore = (result: UserResult | ExamResult): number | string => {
        if (isUserResult(result)) {
            return result.score || 'N/A';
        } else if (isExamResult(result)) {
            return result.score || 'N/A';
        }
        return 'N/A';
    };

    const getTimeSpent = (result: UserResult | ExamResult): string => {
        if (isUserResult(result) && result.timeSpent) {
            return `${Math.round(result.timeSpent)} min`;
        }
        return 'N/A';
    };

    const getRank = (result: UserResult | ExamResult): string => {
        if (isUserResult(result) && result.rank) {
            return `#${result.rank}`;
        }
        return 'N/A';
    };

    const handleDownloadCertificate = async (resultId: string, examId: string) => {
        if (resultId === 'unknown' || examId === 'unknown') {
            alert('Cannot download certificate: Missing exam information');
            return;
        }

        setDownloadingCertificates(prev => new Set(prev).add(resultId));
        try {
            const blob = await resultsService.downloadCertificate(resultId, examId);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `certificate-${resultId}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error: any) {
            console.error('Failed to download certificate:', error);
            if (error.message?.includes('not implemented') || error.response?.status === 404) {
                alert('Certificate download is not available yet. This feature will be implemented soon.');
            } else {
                alert('Failed to download certificate. Please try again.');
            }
        } finally {
            setDownloadingCertificates(prev => {
                const newSet = new Set(prev);
                newSet.delete(resultId);
                return newSet;
            });
        }
    };

    const handleDownloadReport = async (resultId: string, examId: string) => {
        if (resultId === 'unknown' || examId === 'unknown') {
            alert('Cannot download report: Missing exam information');
            return;
        }

        setDownloadingReports(prev => new Set(prev).add(resultId));
        try {
            // Try to download detailed report first
            const blob = await resultsService.exportResults(examId, 'pdf');
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `exam-report-${resultId}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error: any) {
            console.error('Failed to download detailed report:', error);

            // Fallback: Create a simple text report
            try {
                const result = results.find(r => getResultId(r) === resultId);
                if (result) {
                    const examTitle = getExamTitle(result);
                    const percentage = getPercentage(result);
                    const passed = isPassed(result);
                    const date = new Date(getCompletedDate(result)).toLocaleDateString();

                    const reportContent = `
EXAM RESULT REPORT
==================

Exam: ${examTitle}
Score: ${percentage}%
Status: ${passed ? 'PASSED' : 'FAILED'}
Date Completed: ${date}
Student: Your Name

Performance Summary:
- Score: ${percentage}%
- Result: ${passed ? 'Passed' : 'Failed'}
- Completion Date: ${date}

This is an automated report generated from your exam results.
For official documentation, please contact your institution.
          `.trim();

                    const blob = new Blob([reportContent], { type: 'text/plain' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.style.display = 'none';
                    a.href = url;
                    a.download = `exam-report-${resultId}.txt`;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                }
            } catch (fallbackError) {
                console.error('Failed to create fallback report:', fallbackError);
                alert('Report download is not available yet. This feature will be implemented soon.');
            }
        } finally {
            setDownloadingReports(prev => {
                const newSet = new Set(prev);
                newSet.delete(resultId);
                return newSet;
            });
        }
    };

    const handleViewAnalysis = async (resultId: string, examId: string) => {
        if (resultId === 'unknown' || examId === 'unknown') {
            alert('Cannot view analysis: Missing exam information');
            return;
        }

        setViewingAnalysis(prev => new Set(prev).add(resultId));
        try {
            const analysis = await resultsService.getResultAnalysis(resultId, examId);
            // You can display this analysis in a modal or new page
            console.log('Result analysis:', analysis);
            alert(`Detailed analysis available for this exam!\n\nScore: ${analysis.result.score}\nTopics: ${analysis.topicBreakdown.length}\nRank: ${analysis.comparison.rank}`);
        } catch (error: any) {
            console.error('Failed to fetch analysis:', error);
            alert('Detailed analysis is not available yet. This feature will be implemented soon.');
        } finally {
            setViewingAnalysis(prev => {
                const newSet = new Set(prev);
                newSet.delete(resultId);
                return newSet;
            });
        }
    };

    // Generate a simple PDF report (client-side fallback)
    const generateSimplePDF = (result: UserResult | ExamResult) => {
        const examTitle = getExamTitle(result);
        const percentage = getPercentage(result);
        const passed = isPassed(result);
        const date = new Date(getCompletedDate(result)).toLocaleDateString();
        const score = getScore(result);
        const timeSpent = getTimeSpent(result);
        const rank = getRank(result);

        const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Exam Report - ${examTitle}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
          .section { margin-bottom: 20px; }
          .badge { padding: 4px 12px; border-radius: 12px; color: white; font-weight: bold; }
          .passed { background-color: #10b981; }
          .failed { background-color: #ef4444; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>EXAM RESULT REPORT</h1>
          <h2>${examTitle}</h2>
        </div>
        
        <div class="section">
          <h3>Exam Details</h3>
          <p><strong>Exam:</strong> ${examTitle}</p>
          <p><strong>Date Completed:</strong> ${date}</p>
          <p><strong>Status:</strong> 
            <span class="badge ${passed ? 'passed' : 'failed'}">
              ${passed ? 'PASSED' : 'FAILED'}
            </span>
          </p>
        </div>

        <div class="section">
          <h3>Performance Metrics</h3>
          <p><strong>Score:</strong> ${score}</p>
          <p><strong>Percentage:</strong> ${percentage}%</p>
          <p><strong>Time Spent:</strong> ${timeSpent}</p>
          <p><strong>Rank:</strong> ${rank}</p>
        </div>

        <div class="section">
          <h3>Remarks</h3>
          <p>${passed ?
                'Congratulations! You have successfully passed this exam. Keep up the good work!' :
                'You did not meet the passing criteria for this exam. We recommend reviewing the material and trying again.'
            }</p>
        </div>

        <div class="section">
          <p><em>This is an automated report generated from your exam results. For official documentation, please contact your institution.</em></p>
        </div>
      </body>
      </html>
    `;

        return content;
    };

    const handleDownloadSimplePDF = (result: UserResult | ExamResult) => {
        const resultId = getResultId(result);
        const htmlContent = generateSimplePDF(result);

        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `exam-report-${resultId}.html`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    };

    if (loading)
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );

    if (!results.length)
        return (
            <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                    <Activity className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No Results Yet</h3>
                <p className="text-muted-foreground">Complete your first exam to see your results here.</p>
            </div>
        );

    // Calculate summary from results with safe defaults
    const calculatedSummary = {
        totalExamsTaken: results.length,
        totalPassed: results.filter(r => isPassed(r)).length,
        totalFailed: results.filter(r => !isPassed(r)).length,
        averageScore: results.length ? results.reduce((sum, r) => sum + getPercentage(r), 0) / results.length : 0,
        overallPassRate: results.length ? (results.filter(r => isPassed(r)).length / results.length) * 100 : 0,
        totalTimeSpent: results.reduce((sum, r) => {
            if (isUserResult(r) && r.timeSpent) {
                return sum + r.timeSpent;
            }
            return sum;
        }, 0),
        recentResults: results.slice(0, 5),
        strengths: [],
        weaknesses: []
    };

    // Safe display summary with nullish coalescing
    const displaySummary = {
        totalExamsTaken: summary?.totalExamsTaken ?? calculatedSummary.totalExamsTaken,
        totalPassed: summary?.totalPassed ?? calculatedSummary.totalPassed,
        totalFailed: summary?.totalFailed ?? calculatedSummary.totalFailed,
        averageScore: summary?.averageScore ?? calculatedSummary.averageScore,
        overallPassRate: summary?.overallPassRate ?? calculatedSummary.overallPassRate,
        totalTimeSpent: summary?.totalTimeSpent ?? calculatedSummary.totalTimeSpent,
        recentResults: summary?.recentResults ?? calculatedSummary.recentResults,
        strengths: summary?.strengths ?? calculatedSummary.strengths,
        weaknesses: summary?.weaknesses ?? calculatedSummary.weaknesses
    };

    // Prepare data for charts
    const performanceData = results.map((r, index) => ({
        name: `Exam ${index + 1}`,
        score: getPercentage(r),
        exam: getExamTitle(r),
        date: new Date(getCompletedDate(r)).toLocaleDateString()
    }));

    const statusData = [
        { name: 'Passed', value: displaySummary.totalPassed },
        { name: 'Failed', value: displaySummary.totalFailed }
    ];

    // Calculate additional stats with safe defaults
    const scores = results.map(r => getPercentage(r));
    const bestScore = scores.length > 0 ? Math.max(...scores) : 0;
    const worstScore = scores.length > 0 ? Math.min(...scores) : 0;
    const improvement = results.length > 1 ?
        getPercentage(results[results.length - 1]) - getPercentage(results[0]) : 0;

    return (
        <div className="space-y-8 p-4 sm:p-6">
            {/* Header */}
            <div className="text-center sm:text-left">
                <h1 className="text-2xl sm:text-3xl font-bold">My Exam Results</h1>
                <p className="text-muted-foreground mt-2">Track your performance and download certificates</p>
            </div>

            {/* Tab Navigation */}
            <div className="flex border-b">
                <button
                    onClick={() => setActiveTab('overview')}
                    className={cn(
                        'flex-1 sm:flex-none sm:px-6 py-3 text-sm font-medium border-b-2 transition-colors',
                        activeTab === 'overview'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    )}
                >
                    <BarChart3 className="h-4 w-4 inline mr-2" />
                    Overview
                </button>
                <button
                    onClick={() => setActiveTab('detailed')}
                    className={cn(
                        'flex-1 sm:flex-none sm:px-6 py-3 text-sm font-medium border-b-2 transition-colors',
                        activeTab === 'detailed'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    )}
                >
                    <FileText className="h-4 w-4 inline mr-2" />
                    Detailed Results
                </button>
            </div>

            {activeTab === 'overview' ? (
                <>
                    {/* Summary Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Card>
                            <CardContent className="p-4 sm:p-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                                        <Activity className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Exams Taken</p>
                                        <p className="text-xl sm:text-2xl font-semibold">{displaySummary.totalExamsTaken}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-4 sm:p-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center">
                                        <Trophy className="h-5 w-5 text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Pass Rate</p>
                                        <p className="text-xl sm:text-2xl font-semibold">
                                            {safeToFixed(displaySummary.overallPassRate)}%
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-4 sm:p-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-yellow-50 flex items-center justify-center">
                                        <TrendingUp className="h-5 w-5 text-yellow-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Avg Score</p>
                                        <p className="text-xl sm:text-2xl font-semibold">
                                            {safeToFixed(displaySummary.averageScore)}%
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-4 sm:p-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center">
                                        <Clock className="h-5 w-5 text-purple-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Study Time</p>
                                        <p className="text-xl sm:text-2xl font-semibold">
                                            {Math.round((displaySummary.totalTimeSpent || 0) / 60)}h
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Charts Grid */}
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Performance Trend */}
                        <Card>
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5" />
                                    Performance Trend
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={performanceData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis
                                                dataKey="name"
                                                fontSize={12}
                                                tick={{ fill: '#64748b' }}
                                            />
                                            <YAxis
                                                domain={[0, 100]}
                                                fontSize={12}
                                                tick={{ fill: '#64748b' }}
                                            />
                                            <Tooltip
                                                formatter={(value: number) => [`${safeToFixed(value)}%`, 'Score']}
                                                labelFormatter={(label, payload) => {
                                                    if (payload?.[0]?.payload) {
                                                        return `${payload[0].payload.exam}`;
                                                    }
                                                    return label;
                                                }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="score"
                                                stroke="#2563eb"
                                                strokeWidth={2}
                                                dot={{ r: 4 }}
                                                activeDot={{ r: 6 }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Results Distribution */}
                        <Card>
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center gap-2">
                                    <Target className="h-5 w-5" />
                                    Results Distribution
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="h-64 flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={statusData}
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={80}
                                                dataKey="value"
                                                label={({ name, value }) => `${name}: ${value}`}
                                            >
                                                {statusData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index]} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Additional Stats */}
                    <div className="grid gap-6 md:grid-cols-3">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-medium">Best Score</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-2xl font-bold text-green-600">{safeToFixed(bestScore)}%</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-medium">Improvement</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className={cn(
                                    "text-2xl font-bold",
                                    improvement > 0 ? "text-green-600" : improvement < 0 ? "text-red-600" : "text-gray-600"
                                )}>
                                    {improvement > 0 ? '+' : ''}{safeToFixed(improvement)}%
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-2xl font-bold text-blue-600">100%</p>
                            </CardContent>
                        </Card>
                    </div>
                </>
            ) : (
                /* Detailed Results Table */
                <Card>
                    <CardHeader>
                        <CardTitle>All Exam Results</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Exam Title</TableHead>
                                        <TableHead>Score</TableHead>
                                        <TableHead>Percentage</TableHead>
                                        <TableHead className="hidden sm:table-cell">Status</TableHead>
                                        <TableHead className="hidden md:table-cell">Date Completed</TableHead>
                                        <TableHead className="hidden lg:table-cell">Time Spent</TableHead>
                                        <TableHead className="hidden xl:table-cell">Rank</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {results.map((result) => {
                                        const passed = isPassed(result);
                                        const percentage = getPercentage(result);
                                        const examTitle = getExamTitle(result);
                                        const completedDate = getCompletedDate(result);
                                        const examId = getExamId(result);
                                        const resultId = getResultId(result);
                                        const score = getScore(result);
                                        const timeSpent = getTimeSpent(result);
                                        const rank = getRank(result);

                                        return (
                                            <TableRow key={resultId}>
                                                <TableCell className="font-medium">
                                                    <div className="max-w-[200px] sm:max-w-none truncate sm:whitespace-normal">
                                                        {examTitle}
                                                    </div>
                                                </TableCell>
                                                <TableCell>{score}</TableCell>
                                                <TableCell>
                                                    <span className={cn(
                                                        'font-semibold',
                                                        passed ? 'text-green-600' : 'text-red-600'
                                                    )}>
                                                        {safeToFixed(percentage)}%
                                                    </span>
                                                </TableCell>
                                                <TableCell className="hidden sm:table-cell">
                                                    <Badge variant={passed ? "default" : "destructive"}>
                                                        {passed ? 'Passed' : 'Failed'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="hidden md:table-cell">
                                                    {new Date(completedDate).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell className="hidden lg:table-cell">
                                                    {timeSpent}
                                                </TableCell>
                                                <TableCell className="hidden xl:table-cell">
                                                    {rank}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex gap-2 flex-wrap">
                                                        {/* View Analysis Button */}
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleViewAnalysis(resultId, examId)}
                                                            disabled={viewingAnalysis.has(resultId)}
                                                            className="gap-1"
                                                        >
                                                            {viewingAnalysis.has(resultId) ? (
                                                                <Loader2 className="h-3 w-3 animate-spin" />
                                                            ) : (
                                                                <Eye className="h-3 w-3" />
                                                            )}
                                                            <span className="hidden sm:inline">Analysis</span>
                                                        </Button>

                                                        {/* Download Certificate - Only for passed exams */}
                                                        {passed && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleDownloadCertificate(resultId, examId)}
                                                                disabled={downloadingCertificates.has(resultId)}
                                                                className="gap-1"
                                                            >
                                                                {downloadingCertificates.has(resultId) ? (
                                                                    <Loader2 className="h-3 w-3 animate-spin" />
                                                                ) : (
                                                                    <Download className="h-3 w-3" />
                                                                )}
                                                                <span className="hidden sm:inline">Certificate</span>
                                                            </Button>
                                                        )}

                                                        {/* Download Simple Report - Client-side fallback */}
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleDownloadSimplePDF(result)}
                                                            className="gap-1"
                                                        >
                                                            <FileText className="h-3 w-3" />
                                                            <span className="hidden sm:inline">Report</span>
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Information Box */}
                        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <FileText className="h-3 w-3 text-blue-600" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-blue-900">Download Options</h4>
                                    <p className="text-sm text-blue-700 mt-1">
                                        • <strong>Analysis:</strong> View detailed performance breakdown (if available)<br />
                                        • <strong>Certificate:</strong> Download official certificate for passed exams<br />
                                        • <strong>Report:</strong> Generate instant PDF report with exam details
                                    </p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}