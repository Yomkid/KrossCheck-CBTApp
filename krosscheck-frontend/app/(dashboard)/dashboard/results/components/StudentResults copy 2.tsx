'use client';

import React, { useEffect, useState } from 'react';
import { resultsService, ExamResult } from '@/lib/services/results.service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, TrendingUp, Trophy, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { cn } from '@/lib/utils';

export default function StudentResults() {
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    total: 0,
    passed: 0,
    failed: 0,
    averageScore: 0,
    passRate: 0
  });

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const res = await resultsService.getMyResults();
        setResults(res);

        const total = res.length;
        const passed = res.filter((r) => r.passed).length;
        const failed = total - passed;
        const averageScore = total ? res.reduce((s, r) => s + r.percentage, 0) / total : 0;
        const passRate = total ? (passed / total) * 100 : 0;

        setSummary({ total, passed, failed, averageScore, passRate });
      } catch (error) {
        console.error('Failed to fetch results', error);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, []);

  if (loading)
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">My Results</h1>
        <p className="text-muted-foreground">See your personal exam performance</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <Activity className="text-blue-500 mb-2" />
            <p className="text-sm text-muted-foreground">Exams Taken</p>
            <p className="text-2xl font-semibold">{summary.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <Trophy className="text-green-500 mb-2" />
            <p className="text-sm text-muted-foreground">Pass Rate</p>
            <p className="text-2xl font-semibold">{summary.passRate.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <TrendingUp className="text-yellow-500 mb-2" />
            <p className="text-sm text-muted-foreground">Average Score</p>
            <p className="text-2xl font-semibold">{summary.averageScore.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <Loader2 className="text-red-500 mb-2" />
            <p className="text-sm text-muted-foreground">Failed</p>
            <p className="text-2xl font-semibold">{summary.failed}</p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={results.map((r) => ({
                  exam: r.attempt?.exam?.title || 'Untitled',
                  score: r.percentage,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="exam" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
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
                  <TableHead>Score (%)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.attempt?.exam?.title || 'N/A'}</TableCell>
                    <TableCell>{r.percentage?.toFixed(1)}</TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'px-2 py-1 rounded text-xs font-medium',
                          r.passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        )}
                      >
                        {r.passed ? 'Passed' : 'Failed'}
                      </span>
                    </TableCell>
                    <TableCell>{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
