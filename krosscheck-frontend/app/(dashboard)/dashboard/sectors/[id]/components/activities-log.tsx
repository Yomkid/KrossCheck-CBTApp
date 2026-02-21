// components/sectors/activities-log.tsx
'use client';

import React from 'react';
import { 
  Calendar, 
  FileText, 
  Play, 
  CheckCircle, 
  UserPlus,
  Award,
  Clock,
  TrendingUp
} from 'lucide-react';
import { Activity } from '@/types/activity';

interface ActivitiesLogProps {
  activities: Activity[];
  currentUserId?: string;
  isAdmin?: boolean;
}

export function ActivitiesLog({ activities, currentUserId, isAdmin }: ActivitiesLogProps) {
  const getActivityIcon = (activity: Activity) => {
    switch (activity.type) {
      case 'EXAM_STARTED':
        return <Play className="h-4 w-4 text-blue-500" />;
      case 'EXAM_COMPLETED':
        return activity.metadata?.passed 
          ? <CheckCircle className="h-4 w-4 text-green-500" />
          : <Award className="h-4 w-4 text-amber-500" />;
      case 'COURSE_ENROLLMENT':
        return <UserPlus className="h-4 w-4 text-purple-500" />;
      default:
        return <FileText className="h-4 w-4 text-gray-500" />;
    }
  };

  const getActivityBackground = (activity: Activity) => {
    switch (activity.type) {
      case 'EXAM_STARTED':
        return 'bg-blue-50';
      case 'EXAM_COMPLETED':
        return activity.metadata?.passed ? 'bg-green-50' : 'bg-amber-50';
      case 'COURSE_ENROLLMENT':
        return 'bg-purple-50';
      default:
        return 'bg-gray-50';
    }
  };

  const getActivityDescription = (activity: Activity): string => {
    switch (activity.type) {
      case 'EXAM_STARTED':
        return `started exam "${activity.exam?.title || 'an exam'}"`;
      case 'EXAM_COMPLETED': {
        const percentage = activity.metadata?.percentage;
        const passed = activity.metadata?.passed;
        const baseText = `completed exam "${activity.exam?.title || 'an exam'}"`;
        
        if (percentage !== undefined && percentage !== null) {
          const roundedPercentage = Math.round(percentage);
          return `${baseText} with ${roundedPercentage}% ${passed ? '✓' : '✗'}`;
        }
        return baseText;
      }
      case 'COURSE_ENROLLMENT':
        return 'enrolled in a course';
      default:
        return 'performed an action';
    }
  };

  const formatTime = (date: Date): string => {
    if (!date) return '';
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date: Date): string => {
    if (!date) return '';
    
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      if (diffInHours < 1) {
        const minutes = Math.floor(diffInHours * 60);
        return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
      }
      return `${Math.floor(diffInHours)} hour${Math.floor(diffInHours) !== 1 ? 's' : ''} ago`;
    }
    
    if (diffInHours < 48) {
      return 'Yesterday';
    }
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  const getUserName = (activity: Activity): string => {
    if (activity.user) {
      const firstName = activity.user.firstName || '';
      const lastName = activity.user.lastName || '';
      const fullName = `${firstName} ${lastName}`.trim();
      return fullName || activity.user.email;
    }
    return 'Unknown User';
  };

  const isCurrentUser = (activity: Activity): boolean => {
    return currentUserId ? activity.user.id === currentUserId : false;
  };

  const getScoreColor = (percentage: number | null | undefined): string => {
    if (percentage === null || percentage === undefined) return 'bg-gray-100 text-gray-800';
    if (percentage >= 70) return 'bg-green-100 text-green-800';
    if (percentage >= 50) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const formatPercentage = (percentage: number | null | undefined): string => {
    if (percentage === null || percentage === undefined) return 'N/A';
    return `${Math.round(percentage)}%`;
  };

  const getDuration = (activity: Activity): number | null => {
    if (activity.type === 'EXAM_COMPLETED' && activity.metadata?.duration) {
      return activity.metadata.duration;
    }
    return null;
  };

  if (activities.length === 0) {
    return (
      <div className="text-center py-12 px-4">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Clock className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-sm font-medium text-gray-900 mb-1">No activities yet</h3>
        <p className="text-sm text-gray-500">
          Activities will appear here when users start taking exams
        </p>
      </div>
    );
  }

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {activities.map((activity, index) => {
          const duration = getDuration(activity);
          const percentage = activity.type === 'EXAM_COMPLETED' ? activity.metadata?.percentage : null;
          
          return (
            <li key={activity.id}>
              <div className="relative pb-8">
                {index < activities.length - 1 && (
                  <span
                    className="absolute left-5 top-5 -ml-px h-full w-0.5 bg-gray-200"
                    aria-hidden="true"
                  />
                )}
                <div className="relative flex items-start space-x-3">
                  {/* Activity Icon */}
                  <div className={`relative px-1 py-1 ${getActivityBackground(activity)} rounded-full`}>
                    <div className="h-8 w-8 rounded-full flex items-center justify-center">
                      {getActivityIcon(activity)}
                    </div>
                  </div>

                  {/* Activity Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-sm text-gray-900">
                        <span className="font-medium">
                          {getUserName(activity)}
                          {isCurrentUser(activity) && (
                            <span className="ml-2 text-xs text-gray-500 font-normal">(you)</span>
                          )}
                        </span>
                        {' '}
                        <span className="text-gray-600">
                          {getActivityDescription(activity)}
                        </span>
                      </p>
                      
                      {/* Score Badge for Completed Exams */}
                      {percentage !== null && percentage !== undefined && (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getScoreColor(percentage)}`}>
                          <TrendingUp className="h-3 w-3 mr-1" />
                          {formatPercentage(percentage)}
                        </span>
                      )}
                    </div>

                    {/* Activity Metadata */}
                    <div className="mt-1 flex items-center gap-3 text-xs text-gray-500 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <time dateTime={activity.timestamp.toISOString()}>
                          {formatDate(activity.timestamp)}
                        </time>
                      </div>
                      
                      {duration && (
                        <>
                          <span className="w-px h-3 bg-gray-200" />
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{duration} min</span>
                          </div>
                        </>
                      )}

                      {activity.type === 'EXAM_STARTED' && activity.metadata?.startedAt && (
                        <>
                          <span className="w-px h-3 bg-gray-200" />
                          <div className="flex items-center gap-1">
                            <Play className="h-3 w-3" />
                            <span>Started at {formatTime(activity.metadata.startedAt)}</span>
                          </div>
                        </>
                      )}

                      {/* Show admin-only info */}
                      {isAdmin && (
                        <>
                          <span className="w-px h-3 bg-gray-200" />
                          <span className="text-xs text-gray-400">
                            ID: {activity.user.id.slice(0, 8)}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Additional Exam Details */}
                    {activity.type !== 'COURSE_ENROLLMENT' && activity.exam && (
                      <div className="mt-2 text-xs text-gray-500 flex items-center gap-2 flex-wrap">
                        <FileText className="h-3 w-3" />
                        <span>Exam: {activity.exam.title}</span>
                        {activity.exam.duration && (
                          <>
                            <span className="w-px h-3 bg-gray-200" />
                            <span>Duration: {activity.exam.duration} min</span>
                          </>
                        )}
                        {activity.exam.passingScore && (
                          <>
                            <span className="w-px h-3 bg-gray-200" />
                            <span>Passing Score: {activity.exam.passingScore}%</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}