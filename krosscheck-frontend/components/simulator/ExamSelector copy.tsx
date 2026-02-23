// components/simulator/ExamSelector.tsx
'use client';

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Search, 
  Check, 
  X, 
  Info, 
  BookOpen, 
  Star,
  TrendingUp,
  BarChart3
} from 'lucide-react';
import { SectorExam } from '@/types/simulator';

interface ExamSelectorProps {
  exams: SectorExam[];
  selectedExamIds: string[];
  onSelectExam: (examId: string) => void;
  sectorCode?: string;
  minSelection?: number;
  maxSelection?: number;
  requiredExamId?: string;
}

export function ExamSelector({
  exams,
  selectedExamIds,
  onSelectExam,
  sectorCode,
  minSelection = 2,
  maxSelection = 8,
  requiredExamId
}: ExamSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Filter exams based on search
  const filteredExams = useMemo(() => {
    if (!searchQuery) return exams;
    
    const query = searchQuery.toLowerCase();
    return exams.filter(exam => 
      exam.title.toLowerCase().includes(query) ||
      exam.code?.toLowerCase().includes(query) ||
      exam.description?.toLowerCase().includes(query)
    );
  }, [exams, searchQuery]);

  // Categorize exams
  const categorizedExams = useMemo(() => {
    const required = filteredExams.filter(e => e.id === requiredExamId);
    const selected = filteredExams.filter(e => 
      selectedExamIds.includes(e.id) && e.id !== requiredExamId
    );
    const available = filteredExams.filter(e => 
      !selectedExamIds.includes(e.id) && e.id !== requiredExamId
    );

    return { required, selected, available };
  }, [filteredExams, selectedExamIds, requiredExamId]);

  const isMaxSelected = selectedExamIds.length >= maxSelection;

  const getDifficultyStats = (exam: SectorExam) => {
    const breakdown = exam.difficultyBreakdown;
    if (!breakdown) return null;

    return {
      easy: breakdown.EASY || 0,
      medium: breakdown.MEDIUM || 0,
      hard: breakdown.HARD || 0
    };
  };

  const ExamCard = ({ exam, isRequired = false }: { exam: SectorExam; isRequired?: boolean }) => {
    const isSelected = selectedExamIds.includes(exam.id);
    const canToggle = isSelected || !isMaxSelected;
    const stats = getDifficultyStats(exam);

    return (
      <Card
        className={`
          group relative overflow-hidden transition-all duration-200 cursor-pointer
          ${isSelected 
            ? 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-300 shadow-md' 
            : 'hover:shadow-lg hover:border-gray-300 bg-white'
          }
          ${!canToggle && !isSelected ? 'opacity-50 cursor-not-allowed' : ''}
          ${isRequired ? 'border-l-4 border-l-amber-500' : ''}
        `}
        onClick={() => canToggle && onSelectExam(exam.id)}
      >
        {/* Selection Indicator */}
        {isSelected && (
          <div className="absolute top-3 right-3 z-10">
            <div className="bg-blue-600 rounded-full p-1">
              <Check className="h-4 w-4 text-white" />
            </div>
          </div>
        )}

        <div className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className={`h-4 w-4 flex-shrink-0 ${isSelected ? 'text-blue-600' : 'text-gray-400'}`} />
                <h3 className={`font-semibold truncate ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                  {exam.title}
                </h3>
              </div>
              
              {exam.code && (
                <Badge variant="outline" className="text-xs">
                  {exam.code}
                </Badge>
              )}
            </div>
          </div>

          {/* Description */}
          {/* {exam.description && (
            <p className="text-sm text-gray-600 line-clamp-2">
              {exam.description}
            </p>
          )} */}

          {/* Stats */}
          <div className="flex items-center gap-3 pt-2 border-t">
            <div className="flex items-center gap-1.5 text-sm">
              <BarChart3 className="h-3.5 w-3.5 text-gray-400" />
              <span className="text-gray-600">{exam.totalQuestions} Qs</span>
            </div>

            {stats && (
              <div className="flex items-center gap-1">
                <div className="flex gap-0.5">
                  {[...Array(3)].map((_, i) => {
                    const total = stats.easy + stats.medium + stats.hard;
                    const hardPercent = (stats.hard / total) * 100;
                    const isHard = i < Math.round(hardPercent / 33.33);
                    
                    return (
                      <div 
                        key={i} 
                        className={`h-2 w-2 rounded-full ${
                          isHard ? 'bg-red-500' : 'bg-green-500'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-xs text-gray-500">Difficulty</span>
              </div>
            )}

            {isRequired && (
              <Badge className="ml-auto bg-amber-100 text-amber-800 text-xs">
                <Star className="h-3 w-3 mr-1" />
                Required
              </Badge>
            )}
          </div>

          {/* Hover Effect */}
          {!isSelected && canToggle && (
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Search and Counter */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search exams by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg">
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 bg-blue-600 rounded-full" />
            <span className="font-semibold text-gray-900">{selectedExamIds.length}</span>
            <span className="text-gray-600 text-sm">/ {maxSelection}</span>
          </div>
        </div>
      </div>

      {/* JAMB Info */}
      {sectorCode === 'JAMB' && (
        <Alert className="bg-amber-50 border-amber-200">
          <Info className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-900">
            <p className="font-medium mb-1">JAMB Requirements:</p>
            <ul className="text-sm space-y-1 ml-4 list-disc">
              <li>English Language is compulsory and must be selected first</li>
              <li>Select 3 additional subjects from your field</li>
              <li>Total of 4 subjects required</li>
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Required Exam */}
      {categorizedExams.required.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-600" />
            <h3 className="font-semibold text-gray-900">Required Subject</h3>
          </div>
          <div className="grid gap-3">
            {categorizedExams.required.map(exam => (
              <ExamCard key={exam.id} exam={exam} isRequired />
            ))}
          </div>
        </div>
      )}

      {/* Selected Exams */}
      {categorizedExams.selected.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-blue-600" />
              <h3 className="font-semibold text-gray-900">Selected Subjects</h3>
            </div>
            {categorizedExams.selected.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => categorizedExams.selected.forEach(e => onSelectExam(e.id))}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <X className="h-4 w-4 mr-1" />
                Clear All
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {categorizedExams.selected.map(exam => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </div>
      )}

      {/* Available Exams */}
      {categorizedExams.available.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-gray-600" />
            <h3 className="font-semibold text-gray-900">Available Subjects</h3>
            <span className="text-sm text-gray-500">
              ({categorizedExams.available.length})
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {categorizedExams.available.map(exam => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredExams.length === 0 && (
        <div className="text-center py-12">
          <Search className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-medium text-gray-900 mb-1">No exams found</h3>
          <p className="text-sm text-gray-500">
            Try adjusting your search query
          </p>
        </div>
      )}

      {/* Selection Warning */}
      {isMaxSelected && (
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-900">
            Maximum of {maxSelection} exams selected. Deselect an exam to choose a different one.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}