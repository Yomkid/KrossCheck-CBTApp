// components/sectors/analytics-dashboard.tsx
'use client';

import React from 'react';
import { Users, FileText, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AnalyticsData {
  totalSubscribers: number;
  totalExams: number;
  totalAttempts: number;
  averageScore: number;
  completionRate: number;
  recentGrowth: number;
}

interface AnalyticsDashboardProps {
  data: AnalyticsData;
}

export function AnalyticsDashboard({ data }: AnalyticsDashboardProps) {
  const stats = [
    {
      title: 'Total Subscribers',
      value: data.totalSubscribers,
      icon: Users,
      description: 'Active subscribers',
      change: data.recentGrowth,
    },
    {
      title: 'Total Exams',
      value: data.totalExams,
      icon: FileText,
      description: 'Available exams',
    },
    {
      title: 'Exam Attempts',
      value: data.totalAttempts,
      icon: Clock,
      description: 'Total attempts',
    },
    {
      title: 'Average Score',
      value: `${data.averageScore}%`,
      icon: TrendingUp,
      description: 'Across all exams',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
                {stat.change && (
                  <span className={`ml-1 ${stat.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stat.change > 0 ? '+' : ''}{stat.change}%
                  </span>
                )}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Completion Rate */}
      <Card>
        <CardHeader>
          <CardTitle>Completion Rate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Overall completion rate</span>
              <span className="font-medium">{data.completionRate}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full" 
                style={{ width: `${data.completionRate}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Placeholder for charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Exam Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              Performance chart will be displayed here
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Subscriber Growth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              Growth chart will be displayed here
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}