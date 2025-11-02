'use client';

import React, { useEffect, useState } from 'react';
import { resultsService, UserResult, UserResultsSummary } from '@/lib/services/results.service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, TrendingUp, Trophy, Activity, Download, Clock, Award, Target } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const COLORS = ['#10b981', '#ef4444'];

export default function StudentResults() {
  const [results, setResults] = useState<UserResult[]>([]);
  const [summary, setSummary] = useState<UserResultsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'detailed'>('overview');
  const [downloadingCertificates, setDownloadingCertificates] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resultsData, summaryData] = await Promise.all([
          resultsService.getMyResults(),
          resultsService.getMyResultsSummary()
        ]);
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

  const handleDownloadCertificate = async (resultId: string, examId: string) => {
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
    } catch (error) {
      console.error('Failed to download certificate:', error);
      alert('Failed to download certificate. Please try again.');
    } finally {
      setDownloadingCertificates(prev => {
        const newSet = new Set(prev);
        newSet.delete(resultId);
        return newSet;
      });
    }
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
    total: results.length,
    passed: results.filter(r => r.passed).length,
    failed: results.filter(r => !r.passed).length,
    averageScore: results.length ? results.reduce((sum, r) => sum + r.percentage, 0) / results.length : 0,
    passRate: results.length ? (results.filter(r => r.passed).length / results.length) * 100 : 0,
    totalTimeSpent: results.reduce((sum, r) => sum + (r.timeSpent || 0), 0)
  };

  // Safe display summary with fallbacks
  const displaySummary = {
    totalExamsTaken: summary?.totalExamsTaken ?? calculatedSummary.total,
    totalPassed: summary?.totalPassed ?? calculatedSummary.passed,
    totalFailed: summary?.totalFailed ?? calculatedSummary.failed,
    averageScore: summary?.averageScore ?? calculatedSummary.averageScore,
    overallPassRate: summary?.overallPassRate ?? calculatedSummary.passRate,
    totalTimeSpent: summary?.totalTimeSpent ?? calculatedSummary.totalTimeSpent,
    recentResults: summary?.recentResults ?? results.slice(0, 5),
    strengths: summary?.strengths ?? [],
    weaknesses: summary?.weaknesses ?? []
  };

  // Prepare data for charts
  const performanceData = results.map((r, index) => ({
    name: `Exam ${index + 1}`,
    score: r.percentage,
    exam: r.examTitle,
    date: new Date(r.completedAt).toLocaleDateString()
  }));

  const statusData = [
    { name: 'Passed', value: displaySummary.totalPassed },
    { name: 'Failed', value: displaySummary.totalFailed }
  ];

  return (
    <div className="space-y-8 p-4 sm:p-6">
      {/* Header */}
      <div className="text-center sm:text-left">
        <h1 className="text-2xl sm:text-3xl font-bold">My Results</h1>
        <p className="text-muted-foreground mt-2">Track your exam performance and progress</p>
      </div>

      {/* Tab Navigation - Mobile Friendly */}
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
          Detailed Results
        </button>
      </div>

      {activeTab === 'overview' ? (
        <>
          {/* Summary Cards - Responsive Grid */}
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
                      {(displaySummary.overallPassRate || 0).toFixed(1)}%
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
                      {(displaySummary.averageScore || 0).toFixed(1)}%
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

          {/* Charts Grid - Stack on mobile */}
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
                        formatter={(value: number) => [`${value}%`, 'Score']}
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

          {/* Recent Results */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Recent Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {displaySummary.recentResults?.map((result) => (
                  <div key={result.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">{result.examTitle}</h4>
                      <p className="text-sm text-muted-foreground">
                        {new Date(result.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0 ml-4">
                      <p className={cn(
                        'text-lg font-semibold',
                        result.passed ? 'text-green-600' : 'text-red-600'
                      )}>
                        {(result.percentage || 0).toFixed(1)}%
                      </p>
                      <Badge 
                        variant={result.passed ? "default" : "destructive"}
                        className="mt-1"
                      >
                        {result.passed ? 'Passed' : 'Failed'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        /* Detailed View */
        <Card>
          <CardHeader>
            <CardTitle>All Exam Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Exam</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead className="hidden sm:table-cell">Passing Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Time Spent</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="hidden lg:table-cell">Rank</TableHead>
                    <TableHead>Certificate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((result) => (
                    <TableRow key={result.id}>
                      <TableCell className="font-medium max-w-[200px] truncate">
                        {result.examTitle}
                      </TableCell>
                      <TableCell>{result.score || 0}</TableCell>
                      <TableCell>
                        <span className={cn(
                          'font-semibold',
                          result.passed ? 'text-green-600' : 'text-red-600'
                        )}>
                          {(result.percentage || 0).toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {result.passingScore || 0}%
                      </TableCell>
                      <TableCell>
                        <Badge variant={result.passed ? "default" : "destructive"}>
                          {result.passed ? 'Passed' : 'Failed'}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {result.timeSpent ? `${Math.round(result.timeSpent)} min` : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {new Date(result.completedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {result.rank ? `#${result.rank}` : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {result.passed && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadCertificate(result.id, result.examId)}
                            disabled={downloadingCertificates.has(result.id)}
                            className="gap-1"
                          >
                            {downloadingCertificates.has(result.id) ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Download className="h-3 w-3" />
                            )}
                            <span className="hidden sm:inline">Download</span>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}