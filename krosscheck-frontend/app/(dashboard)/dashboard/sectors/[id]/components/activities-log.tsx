// components/sectors/activities-log.tsx
'use client';

import React from 'react';
import { Calendar, User, FileText, Plus, Trash2, UserPlus, CreditCard } from 'lucide-react';

interface Activity {
  id: string;
  type: 'exam_added' | 'exam_removed' | 'subscription' | 'user_joined';
  description: string;
  user: {
    name: string;
    email: string;
  };
  createdAt: string;
  metadata?: Record<string, any>;
}

interface ActivitiesLogProps {
  activities: Activity[];
}

export function ActivitiesLog({ activities }: ActivitiesLogProps) {
  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'exam_added':
        return <Plus className="h-4 w-4 text-green-500" />;
      case 'exam_removed':
        return <Trash2 className="h-4 w-4 text-red-500" />;
      case 'subscription':
        return <CreditCard className="h-4 w-4 text-blue-500" />;
      case 'user_joined':
        return <UserPlus className="h-4 w-4 text-purple-500" />;
      default:
        return <FileText className="h-4 w-4 text-gray-500" />;
    }
  };

  const getActivityDescription = (activity: Activity) => {
    switch (activity.type) {
      case 'exam_added':
        return `added exam "${activity.metadata?.examTitle || 'an exam'}"`;
      case 'exam_removed':
        return `removed exam "${activity.metadata?.examTitle || 'an exam'}"`;
      case 'subscription':
        return 'subscribed to the sector';
      case 'user_joined':
        return 'joined the sector';
      default:
        return activity.description;
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      if (diffInHours < 1) {
        const minutes = Math.floor(diffInHours * 60);
        return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
      }
      return `${Math.floor(diffInHours)} hour${Math.floor(diffInHours) !== 1 ? 's' : ''} ago`;
    }
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  if (activities.length === 0) {
    return (
      <div className="text-center py-8">
        <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500">No recent activity to display.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((activity, index) => (
        <div key={activity.id} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
              {getActivityIcon(activity.type)}
            </div>
            {index < activities.length - 1 && (
              <div className="w-0.5 h-4 bg-gray-200 mt-1" />
            )}
          </div>
          
          <div className="flex-1 pb-4">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="font-medium text-gray-900">{activity.user.name}</span>
              <span className="text-gray-600">{getActivityDescription(activity)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(activity.createdAt)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}