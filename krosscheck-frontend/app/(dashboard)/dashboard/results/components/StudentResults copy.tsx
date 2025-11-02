'use client';

import React, { useEffect, useState } from 'react';
import { resultsService, UserResult, UserResultsSummary } from '@/lib/services/results.service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, TrendingUp, Trophy, Activity, Clock, Target, Award, BarChart3, Download } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

// Define proper types for Recharts
interface PieChartData {
  name: string;
  value: number;
}

interface PerformanceData {
  name: string;
  score: number;
  exam: string;
  date: string;
}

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
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `certificate-${resultId}.pdf`;
      
      document.body.appendChild(a);
      a.click();
      
      // Clean up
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
        <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">No Results Yet</h3>
        <p className="text-muted-foreground">Complete your first exam to see your results here.</p>
      </div>
    );

  // Prepare chart data with proper typing
  const performanceData: PerformanceData[] = results
    .slice(-10)
    .map((r, index) => ({
      name: `Exam ${index + 1}`,
      score: r.percentage,
      exam: r.examTitle,
      date: new Date(r.completedAt).toLocaleDateString()
    }));

  const statusData: PieChartData[] = [
    { name: 'Passed', value: summary?.totalPassed || 0 },
    { name: 'Failed', value: summary?.totalFailed || 0 }
  ];

  // Simple PieChart without custom labels to avoid type issues
  const PieChartComponent = () => (
    <PieChart>
      <Pie
        data={statusData}
        cx="50%"
        cy="50%"
        labelLine={false}
        label={({ name, value }) => `${name}: ${value}`}
        outerRadius={80}
        fill="#8884d8"
        dataKey="value"
      >
        {statusData.map((entry, index) => (
          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
        ))}
      </Pie>
      <Tooltip formatter={(value: number) => [value, 'Exams']} />
    </PieChart>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Results & Analytics</h1>
          <p className="text-muted-foreground">Track your learning progress and performance</p>
        </div>
        <div className="flex space-x-2 mt-4 sm:mt-0">
          <button
            onClick={() => setActiveTab('overview')}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              activeTab === 'overview'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('detailed')}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              activeTab === 'detailed'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            Detailed View
          </button>
        </div>
      </div>

      {activeTab === 'overview' ? (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="flex flex-col items-center py-6">
                <Activity className="text-blue-500 mb-2 h-6 w-6" />
                <p className="text-sm text-muted-foreground">Exams Taken</p>
                <p className="text-2xl font-semibold">{summary?.totalExamsTaken || 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center py-6">
                <Trophy className="text-green-500 mb-2 h-6 w-6" />
                <p className="text-sm text-muted-foreground">Pass Rate</p>
                <p className="text-2xl font-semibold">{summary?.overallPassRate?.toFixed(1) || 0}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center py-6">
                <TrendingUp className="text-yellow-500 mb-2 h-6 w-6" />
                <p className="text-sm text-muted-foreground">Average Score</p>
                <p className="text-2xl font-semibold">{summary?.averageScore?.toFixed(1) || 0}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center py-6">
                <Clock className="text-purple-500 mb-2 h-6 w-6" />
                <p className="text-sm text-muted-foreground">Total Study Time</p>
                <p className="text-2xl font-semibold">{Math.round((summary?.totalTimeSpent || 0) / 60)}h</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Performance Trend */}
            <Card>
              <CardHeader>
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
                      <XAxis dataKey="name" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip 
                        formatter={(value: number) => [`${value}%`, 'Score']}
                        labelFormatter={(label, payload) => {
                          if (payload?.[0]?.payload) {
                            const data = payload[0].payload as PerformanceData;
                            return `${data.exam}\n${data.date}`;
                          }
                          return label;
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="score" 
                        stroke="#2563eb" 
                        strokeWidth={3} 
                        dot={{ r: 5 }} 
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Pass/Fail Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Exam Results Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChartComponent />
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Strengths & Weaknesses */}
          {(summary?.strengths && summary.strengths.length > 0) || (summary?.weaknesses && summary.weaknesses.length > 0) ? (
            <div className="grid gap-6 md:grid-cols-2">
              {summary.strengths && summary.strengths.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-green-600">
                      <Award className="h-5 w-5" />
                      Your Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {summary.strengths.map((strength, index) => (
                        <Badge key={index} variant="secondary" className="bg-green-100 text-green-800">
                          {strength}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
              {summary.weaknesses && summary.weaknesses.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-amber-600">
                      <Target className="h-5 w-5" />
                      Areas for Improvement
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {summary.weaknesses.map((weakness, index) => (
                        <Badge key={index} variant="secondary" className="bg-amber-100 text-amber-800">
                          {weakness}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : null}

          {/* Recent Results */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Exam Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {summary?.recentResults?.slice(0, 5).map((result) => (
                  <div key={result.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{result.examTitle}</h4>
                      <p className="text-sm text-muted-foreground">
                        Completed {new Date(result.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={cn(
                        'text-lg font-semibold',
                        result.passed ? 'text-green-600' : 'text-red-600'
                      )}>
                        {result.percentage.toFixed(1)}%
                      </p>
                      <Badge variant={result.passed ? 'default' : 'destructive'}>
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
                    <TableHead>Passing Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Time Spent</TableHead>
                    <TableHead>Date Completed</TableHead>
                    <TableHead>Rank</TableHead>
                    <TableHead>Certificate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((result) => (
                    <TableRow key={result.id}>
                      <TableCell className="font-medium">{result.examTitle}</TableCell>
                      <TableCell>{result.score}</TableCell>
                      <TableCell>
                        <span className={cn(
                          'font-semibold',
                          result.passed ? 'text-green-600' : 'text-red-600'
                        )}>
                          {result.percentage.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell>{result.passingScore}%</TableCell>
                      <TableCell>
                        <Badge variant={result.passed ? 'default' : 'destructive'}>
                          {result.passed ? 'Passed' : 'Failed'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {result.timeSpent ? `${Math.round(result.timeSpent)} min` : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {new Date(result.completedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {result.rank ? `#${result.rank}` : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {result.passed && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadCertificate(result.id, result.examId)}
                            disabled={downloadingCertificates.has(result.id)}
                          >
                            {downloadingCertificates.has(result.id) ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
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