// components/sectors/exams-list.tsx
'use client';

import React from 'react';
import { 
  FileText, 
  Clock, 
  Play, 
  MoreVertical, 
  Eye, 
  Users, 
  Star,
  BarChart3,
  Calendar,
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { SectorExam } from '@/types/sector-exam';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ExamsListProps {
  exams: SectorExam[];
  onRemoveExam?: (sectorExamId: string) => void;
  canManage?: boolean;
  onStartExam?: (examId: string, attemptId?: string) => void;
  onPreviewExam?: (examId: string) => void;
  isSubscribed?: boolean; // ✅ Add this line
}

export function ExamsList({ 
  exams, 
  onRemoveExam, 
  canManage = false,
  onStartExam,
  onPreviewExam, 
  isSubscribed
}: ExamsListProps) {
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours > 0) {
      return `${hours}h ${mins > 0 ? `${mins}m` : ''}`;
    }
    return `${mins}m`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDifficultyColor = (difficulty?: string) => {
    const colors = {
      'beginner': 'bg-green-100 text-green-800 border-green-200',
      'intermediate': 'bg-blue-100 text-blue-800 border-blue-200',
      'advanced': 'bg-purple-100 text-purple-800 border-purple-200',
      'expert': 'bg-red-100 text-red-800 border-red-200',
      'default': 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[difficulty as keyof typeof colors] || colors.default;
  };

  if (exams.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-6 max-w-sm mx-auto">
          <BookOpen className="h-12 w-12 text-blue-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Exams Available</h3>
          <p className="text-gray-600 text-sm mb-4">
            There are no exams in this sector yet. Check back later or contact the sector administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {exams.map((sectorExam) => (
        <Card 
          key={sectorExam.id} 
          className="border-0 shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br from-white to-gray-50/50 group cursor-pointer"
        >
          <CardContent className="p-4">
            {/* Header Section */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <h3 className="font-semibold text-gray-900 text-base leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors">
                    {sectorExam.exam?.title}
                  </h3>
                  
                  {/* Premium Badge */}
                  {sectorExam.exam?.isPremium && (
                    <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-xs px-2 py-1">
                      <Star className="w-3 h-3 mr-1 fill-white" />
                      Pro
                    </Badge>
                  )}
                </div>

                {/* Description */}
                {sectorExam.exam?.description && (
                  <p className="text-gray-600 text-sm leading-relaxed line-clamp-2 mb-3">
                    {sectorExam.exam.description}
                  </p>
                )}
              </div>

              {/* Actions Dropdown */}
              {canManage && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 hover:bg-white shadow-sm"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem className="text-xs">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-xs">
                      <BarChart3 className="h-4 w-4 mr-2" />
                      View Analytics
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      className="text-red-600 text-xs"
                      onClick={() => onRemoveExam?.(sectorExam.id)}
                    >
                      Remove from Sector
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="flex items-center gap-2 text-xs text-gray-600 bg-white rounded-lg p-2">
                <Clock className="h-3.5 w-3.5 text-blue-500" />
                <span className="font-medium">{formatDuration(sectorExam.exam?.duration || 0)}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-600 bg-white rounded-lg p-2">
                <FileText className="h-3.5 w-3.5 text-green-500" />
                <span className="font-medium">{sectorExam.exam?.totalQuestions || 0} Qs</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-600 bg-white rounded-lg p-2">
                <Users className="h-3.5 w-3.5 text-purple-500" />
                <span className="font-medium">{sectorExam.exam?.attemptCount || 0} attempts</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-600 bg-white rounded-lg p-2">
                <Calendar className="h-3.5 w-3.5 text-orange-500" />
                <span className="font-medium">
                  {sectorExam.exam?.createdAt ? formatDate(sectorExam.exam.createdAt) : 'N/A'}
                </span>
              </div>
            </div>

            {/* Footer Section */}
            <div className="flex items-center justify-between gap-3">
              {/* Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <Badge 
                  variant="secondary" 
                  className={`text-xs border ${getDifficultyColor(sectorExam.exam?.difficulty)}`}
                >
                  {sectorExam.exam?.difficulty || 'Not Set'}
                </Badge>
                <Badge 
                  variant="secondary" 
                  className={`text-xs ${
                    sectorExam.exam?.isPublic 
                      ? 'bg-green-100 text-green-800 border-green-200' 
                      : 'bg-blue-100 text-blue-800 border-blue-200'
                  }`}
                >
                  {sectorExam.exam?.isPublic ? 'Public' : 'Private'}
                </Badge>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <Button 
                  size="sm"
                  onClick={() => onPreviewExam?.(sectorExam.examId)}
                  variant="outline"
                  className="h-9 px-3 text-xs font-medium border-gray-300 hover:bg-gray-50"
                >
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                  Preview
                </Button>
                <Button 
                  size="sm"
                  onClick={() => onStartExam?.(sectorExam.examId)}
                  className="h-9 px-3 text-xs font-medium bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
                >
                  <Play className="h-3.5 w-3.5 mr-1.5" />
                  Start
                </Button>
              </div>
            </div>

            {/* Progress Bar (Optional - if you have completion data) */}
            {sectorExam.exam?.completionRate && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                  <span>Completion Rate</span>
                  <span>{sectorExam.exam.completionRate}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div 
                    className="bg-green-500 h-1.5 rounded-full transition-all duration-500" 
                    style={{ width: `${sectorExam.exam.completionRate}%` }}
                  ></div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}