'use client';

import React, { useEffect, useState } from 'react';
import { resultsService, OrgResultsSummary } from '@/lib/services/results.service';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Loader2, BarChart3, Users, Target, Award, TrendingUp, Clock, BookOpen } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function OrgResults() {
  const { org: activeOrg } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<OrgResultsSummary | null>(null);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'all'>('month');

  useEffect(() => {
    const fetchOrgSummary = async () => {
      if (!activeOrg?.id) return;
      try {
        const res = await resultsService.getOrgResultsSummary(activeOrg.id);
        setSummary(res);
      } catch (err) {
        console.error('Failed to load org results summary', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrgSummary();
  }, [activeOrg?.id]);

  if (loading)
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );

  if (!summary)
    return (
      <div className="p-8 text-center text-muted-foreground">
        <BarChart3 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-lg font-semibold mb-2">No Analytics Available</h3>
        <p>Organization analytics will appear after members start taking exams.</p>
      </div>
    );

  // Prepare chart data
  const examPerformanceData = summary.examBreakdown.slice(0, 8).map(exam => ({
    name: exam.examTitle.length > 20 ? exam.examTitle.substring(0, 20) + '...' : exam.examTitle,
    averageScore: exam.averageScore,
    passRate: exam.passRate,
    totalAttempts: exam.totalAttempts
  }));

  const participantDistribution = [
    { name: 'Active', value: summary.totalParticipants },
    { name: 'Inactive', value: Math.max(0, (summary.totalParticipants * 2) - summary.totalParticipants) } // Example data
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{activeOrg?.name} Analytics</h1>
          <p className="text-muted-foreground">
            Organization-wide performance overview and insights
          </p>
        </div>
        <div className="flex space-x-2 mt-4 sm:mt-0">
          {['week', 'month', 'all'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range as any)}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                timeRange === range
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {range.charAt(0).toUpperCase() + range.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <BookOpen className="text-blue-500 mb-2 h-6 w-6" />
            <p className="text-sm text-muted-foreground">Total Exams</p>
            <p className="text-2xl font-semibold">{summary.totalExams}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <Users className="text-green-500 mb-2 h-6 w-6" />
            <p className="text-sm text-muted-foreground">Total Participants</p>
            <p className="text-2xl font-semibold">{summary.totalParticipants}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <Target className="text-yellow-500 mb-2 h-6 w-6" />
            <p className="text-sm text-muted-foreground">Avg Score</p>
            <p className="text-2xl font-semibold">{summary.averageScore.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <Award className="text-purple-500 mb-2 h-6 w-6" />
            <p className="text-sm text-muted-foreground">Pass Rate</p>
            <p className="text-2xl font-semibold">{summary.passRate.toFixed(1)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Exam Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Exam Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={examPerformanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip 
                    formatter={(value, name) => {
                      if (name === 'averageScore') return [`${value}%`, 'Average Score'];
                      if (name === 'passRate') return [`${value}%`, 'Pass Rate'];
                      return [value, 'Attempts'];
                    }}
                  />
                  <Bar dataKey="averageScore" fill="#2563eb" name="Average Score" />
                  <Bar dataKey="passRate" fill="#16a34a" name="Pass Rate" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Participant Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Participant Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={participantDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {participantDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [value, 'Participants']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Metrics Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Top Performers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Top Performers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary.topPerformers.slice(0, 5).map((performer, index) => (
                <div key={performer.userId} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{performer.fullName}</p>
                      <p className="text-sm text-muted-foreground">{performer.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">{performer.averageScore.toFixed(1)}%</p>
                    <p className="text-sm text-muted-foreground">{performer.totalPassed} passed</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.recentActivity?.slice(0, 5).map((activity, index) => (
                <div key={index} className="flex items-center justify-between py-2 border-b last:border-b-0">
                  <div>
                    <p className="font-medium text-sm">{activity.userName}</p>
                    <p className="text-xs text-muted-foreground">{activity.examTitle}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant={activity.passed ? 'default' : 'destructive'} className="text-xs">
                      {activity.score}%
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(activity.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Exam Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Exam Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 font-medium">Exam</th>
                  <th className="text-right py-3 font-medium">Avg Score</th>
                  <th className="text-right py-3 font-medium">Pass Rate</th>
                  <th className="text-right py-3 font-medium">Attempts</th>
                  <th className="text-right py-3 font-medium">Participants</th>
                </tr>
              </thead>
              <tbody>
                {summary.examBreakdown.map((exam) => (
                  <tr key={exam.examId} className="border-b last:border-b-0">
                    <td className="py-3 font-medium">{exam.examTitle}</td>
                    <td className="py-3 text-right">
                      <span className={cn(
                        'font-semibold',
                        exam.averageScore >= 70 ? 'text-green-600' : 
                        exam.averageScore >= 50 ? 'text-yellow-600' : 'text-red-600'
                      )}>
                        {exam.averageScore.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 text-right">{exam.passRate.toFixed(1)}%</td>
                    <td className="py-3 text-right">{exam.totalAttempts}</td>
                    <td className="py-3 text-right">{exam.totalParticipants}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}