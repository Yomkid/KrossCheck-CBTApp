'use client';

import React from 'react';
import { Calendar, FileText, Play, CheckCircle2, BookOpen } from 'lucide-react';
import type { Activity } from '@/types/activity';

interface ActivitiesLogProps {
  activities: Activity[];
}

export function ActivitiesLog({ activities }: ActivitiesLogProps) {
  const getActivityDetails = (activity: Activity) => {
    switch (activity.type) {
      case 'EXAM_STARTED':
        return {
          icon: <Play className="h-4 w-4 text-blue-500" />,
          description: `started exam "${activity.exam.title}"`,
        };
      case 'EXAM_COMPLETED':
        return {
          icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
          description: `completed exam "${activity.exam.title}"`,
        };
      case 'COURSE_ENROLLMENT':
        return {
          icon: <BookOpen className="h-4 w-4 text-purple-500" />,
          description: 'enrolled in a course',
        };
    }
  };

  const formatDate = (date: Date) => {
    const parsedDate = new Date(date);
    const now = new Date();
    const diffInMinutes = Math.floor(
      (now.getTime() - parsedDate.getTime()) / (1000 * 60)
    );

    if (diffInMinutes < 60) {
      return `${Math.max(0, diffInMinutes)} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
    }

    return parsedDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: parsedDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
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
      {activities.map((activity, index) => {
        const details = getActivityDetails(activity);
        const fullName = [activity.user.firstName, activity.user.lastName]
          .filter(Boolean)
          .join(' ') || activity.user.email;

        return (
          <div key={activity.id} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                {details.icon}
              </div>
              {index < activities.length - 1 && (
                <div className="w-0.5 h-4 bg-gray-200 mt-1" />
              )}
            </div>

            <div className="flex-1 pb-4">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="font-medium text-gray-900">{fullName}</span>
                <span className="text-gray-600">{details.description}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Calendar className="h-3 w-3" />
                <span>{formatDate(activity.timestamp)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
