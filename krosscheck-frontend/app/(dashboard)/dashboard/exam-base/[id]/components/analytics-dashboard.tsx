'use client';

import React from 'react';
import { FileText, Clock, TrendingUp, Target, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SectorAnalytics } from '@/types/analytics';

interface AnalyticsDashboardProps {
  data: SectorAnalytics;
}

export function AnalyticsDashboard({ data }: AnalyticsDashboardProps) {
  const stats = [
    {
      title: 'Total Exams',
      value: data.totalExams.toLocaleString(),
      icon: FileText,
      description: 'Exams in this sector',
    },
    {
      title: 'Exam Attempts',
      value: data.totalAttempts.toLocaleString(),
      icon: Clock,
      description: 'Total attempts',
    },
    {
      title: 'Average Score',
      value: `${data.averageScore}%`,
      icon: TrendingUp,
      description: 'Across all exams',
    },
    {
      title: 'Pass Rate',
      value: `${data.passRate}%`,
      icon: Target,
      description: `${data.totalPassed.toLocaleString()} successful attempts`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Exam Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.examStats.length > 0 ? (
            <div className="space-y-4">
              {data.examStats.map((exam) => (
                <div
                  key={exam.examId}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <span className="text-sm font-medium">{exam.examTitle}</span>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{exam.attempts.toLocaleString()} attempts</span>
                    <span>{exam.passed.toLocaleString()} passed</span>
                    <span>{exam.passRate}% pass rate</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No exam performance data available
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground">
        Last updated: {new Date(data.lastUpdated).toLocaleString()}
      </div>
    </div>
  );
}
