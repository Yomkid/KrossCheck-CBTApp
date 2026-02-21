// components/sectors/analytics-dashboard.tsx
'use client';

import React from 'react';
import { Users, FileText, Clock, TrendingUp, Target, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AnalyticsData } from '@/types/analytics';

interface AnalyticsDashboardProps {
  data: AnalyticsData;
}

export function AnalyticsDashboard({ data }: AnalyticsDashboardProps) {
  const stats = [
    {
      title: 'Total Subscribers',
      value: data.totalSubscribers.toLocaleString(),
      icon: Users,
      description: 'Active subscribers',
      change: data.recentGrowth,
    },
    {
      title: 'Total Exams',
      value: data.totalExams.toLocaleString(),
      icon: FileText,
      description: 'Available exams',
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
                {stat.change !== undefined && (
                  <span className={`ml-1 ${stat.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stat.change > 0 ? '+' : ''}{stat.change}%
                  </span>
                )}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Completion Rate & Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Completion Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Overall completion rate</span>
                  <span className="font-medium">{data.completionRate}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-blue-600 h-3 rounded-full transition-all duration-500" 
                    style={{ width: `${data.completionRate}%` }}
                  />
                </div>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm text-gray-600">
                  {data.completionRate >= 80 ? 'Excellent' : 
                   data.completionRate >= 60 ? 'Good' : 
                   data.completionRate >= 40 ? 'Average' : 'Needs improvement'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Performance Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Average Score</span>
                <span className="font-semibold">{data.averageScore}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total Attempts</span>
                <span className="font-semibold">{data.totalAttempts}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Subscriber Growth</span>
                <span className={`font-semibold ${data.recentGrowth > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {data.recentGrowth > 0 ? '+' : ''}{data.recentGrowth}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Exam Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.performanceData?.slice(0, 5).map((exam, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm font-medium truncate flex-1 mr-4">{exam.examTitle}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-600">{exam.averageScore}%</span>
                    <span className="text-sm text-gray-600">{exam.completionRate}% completion</span>
                  </div>
                </div>
              ))}
              {(!data.performanceData || data.performanceData.length === 0) && (
                <div className="text-center py-8 text-gray-500">
                  No performance data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Subscriber Growth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.growthData?.slice(0, 5).map((dataPoint, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm font-medium">{dataPoint.date}</span>
                  <span className="text-sm text-gray-600">{dataPoint.subscribers} subscribers</span>
                </div>
              ))}
              {(!data.growthData || data.growthData.length === 0) && (
                <div className="text-center py-8 text-gray-500">
                  No growth data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}