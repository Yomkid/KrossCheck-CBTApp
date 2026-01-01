// components/dashboard/FeedbackStats.tsx
'use client';

import { useState, useEffect } from 'react';
import {
  Star,
  MessageSquare,
  Bug,
  Zap,
  Lightbulb,
  Clock,
  CheckCircle,
  TrendingUp,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { feedbackService } from '@/lib/services/feedback.service';

export default function FeedbackStats() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const data = await feedbackService.getFeedbackStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded animate-pulse mt-2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Feedback',
      value: stats?.total || 0,
      icon: <MessageSquare className="h-6 w-6 text-blue-600" />,
      color: 'bg-blue-50',
      trend: '+12%',
    },
    {
      title: 'Average Rating',
      value: stats?.avgRating || '0.0',
      icon: <Star className="h-6 w-6 text-yellow-600" />,
      color: 'bg-yellow-50',
      trend: '+0.3',
    },
    {
      title: 'New Feedback',
      value: stats?.new || 0,
      icon: <Clock className="h-6 w-6 text-purple-600" />,
      color: 'bg-purple-50',
      trend: stats?.new > 0 ? 'Needs attention' : 'All caught up',
    },
    {
      title: 'Resolved',
      value: stats?.categories?.resolved || 0,
      icon: <CheckCircle className="h-6 w-6 text-green-600" />,
      color: 'bg-green-50',
      trend: `${Math.round(((stats?.categories?.resolved || 0) / (stats?.total || 1)) * 100)}% resolved`,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat, index) => (
        <Card key={index}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className={`p-2 rounded-lg ${stat.color}`}>
                {stat.icon}
              </div>
              <div className="text-sm text-gray-500">{stat.trend}</div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold">{stat.value}</div>
              <div className="text-sm text-gray-500 mt-1">{stat.title}</div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}