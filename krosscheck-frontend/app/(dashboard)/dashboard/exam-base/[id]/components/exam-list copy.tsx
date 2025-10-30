// components/sectors/exams-list.tsx
'use client';

import React from 'react';
import { FileText, Clock, Play, MoreVertical, Eye } from 'lucide-react';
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
  onStartExam?: (examId: string) => void;
  onPreviewExam?: (examId: string) => void;
}

export function ExamsList({ 
  exams, 
  onRemoveExam, 
  canManage = false,
  onStartExam,
  onPreviewExam 
}: ExamsListProps) {
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours > 0) {
      return `${hours}h ${mins > 0 ? `${mins}m` : ''}`;
    }
    return `${mins}m`;
  };

  if (exams.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Exams Yet</h3>
        <p className="text-gray-600">
          There are no exams available in this sector yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {exams.map((sectorExam) => (
        <Card key={sectorExam.id} className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {sectorExam.exam?.title}
                    </h3>
                    {sectorExam.exam?.description && (
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {sectorExam.exam.description}
                      </p>
                    )}
                  </div>
                  
                  {canManage && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => onRemoveExam?.(sectorExam.id)}
                        >
                          Remove from Sector
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{formatDuration(sectorExam.exam?.duration || 0)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <FileText className="h-4 w-4" />
                    <span>{sectorExam.exam?.totalQuestions || 0} questions</span>
                  </div>
                  <Badge variant={sectorExam.exam?.isPublic ? "default" : "secondary"}>
                    {sectorExam.exam?.isPublic ? 'Public' : 'Private'}
                  </Badge>
                  {sectorExam.exam?.isPremium && (
                    <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                      Premium
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <Button 
                    size="sm"
                    onClick={() => onStartExam?.(sectorExam.examId)}
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Start Exam
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => onPreviewExam?.(sectorExam.examId)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}