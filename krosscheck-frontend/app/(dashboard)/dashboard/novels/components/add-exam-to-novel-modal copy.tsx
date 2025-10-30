// components/add-exam-to-novel-modal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { novelsService } from '@/lib/services/novels.service';
import { examsService } from '@/lib/services/exams.service'; // Your existing exam service
import { Search, X, FileText, Clock, BarChart3, Plus } from 'lucide-react';

interface AddExamToNovelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  novelId: string;
  novelTitle: string;
}

export function AddExamToNovelModal({ 
  isOpen, 
  onClose, 
  onSuccess, 
  novelId, 
  novelTitle 
}: AddExamToNovelModalProps) {
  const [loading, setLoading] = useState(false);
  const [exams, setExams] = useState<any[]>([]);
  const [filteredExams, setFilteredExams] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExams, setSelectedExams] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadExams();
    }
  }, [isOpen]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = exams.filter(exam =>
        exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exam.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredExams(filtered);
    } else {
      setFilteredExams(exams);
    }
  }, [searchTerm, exams]);

  const loadExams = async () => {
    try {
      // Load available exams from your existing service
      // This is a mock - replace with your actual exam service call
      const mockExams = [
        {
          id: 'exam1',
          title: 'Basic Literature Comprehension',
          description: 'Test your understanding of literary concepts and analysis',
          questionCount: 25,
          duration: 45,
          difficulty: 'medium',
          subject: 'Literature'
        },
        {
          id: 'exam2',
          title: 'Advanced Reading Analysis',
          description: 'Comprehensive analysis of reading passages and literary devices',
          questionCount: 40,
          duration: 60,
          difficulty: 'hard',
          subject: 'Literature'
        },
        {
          id: 'exam3',
          title: 'Creative Writing Assessment',
          description: 'Evaluate creative writing skills and storytelling techniques',
          questionCount: 20,
          duration: 30,
          difficulty: 'easy',
          subject: 'Writing'
        },
        {
          id: 'exam4',
          title: 'Literary Theory Exam',
          description: 'Test knowledge of literary theories and critical approaches',
          questionCount: 35,
          duration: 50,
          difficulty: 'hard',
          subject: 'Literature'
        }
      ];
      setExams(mockExams);
      setFilteredExams(mockExams);
    } catch (error) {
      console.error('Failed to load exams:', error);
    }
  };

  const handleSubmit = async () => {
    if (selectedExams.length === 0) return;

    setLoading(true);
    try {
      // Link each selected exam to the novel
      for (const examId of selectedExams) {
        await novelsService.linkExamToNovel(novelId, examId);
      }
      
      onSuccess();
      onClose();
      resetForm();
    } catch (error) {
      console.error('Failed to add exams to novel:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedExams([]);
    setSearchTerm('');
  };

  const toggleExamSelection = (examId: string) => {
    setSelectedExams(prev =>
      prev.includes(examId)
        ? prev.filter(id => id !== examId)
        : [...prev, examId]
    );
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-800 border-green-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'hard': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Add Practice Exams</DialogTitle>
          <DialogDescription>
            Link existing exams to "{novelTitle}" for practice questions.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Search */}
          <div className="space-y-2">
            <Label>Search Exams</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search exams by title or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Selected Exams Preview */}
          {selectedExams.length > 0 && (
            <div className="space-y-2">
              <Label>Selected Exams ({selectedExams.length})</Label>
              <div className="flex flex-wrap gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                {selectedExams.map(examId => {
                  const exam = exams.find(e => e.id === examId);
                  return exam ? (
                    <Badge key={examId} variant="secondary" className="flex items-center gap-1 bg-blue-100 text-blue-800">
                      {exam.title}
                      <button
                        type="button"
                        onClick={() => toggleExamSelection(examId)}
                        className="hover:text-red-500"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ) : null;
                })}
              </div>
            </div>
          )}

          {/* Exams List */}
          <div className="space-y-3">
            <Label>Available Exams ({filteredExams.length})</Label>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredExams.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p>No exams found</p>
                  <p className="text-sm">Try adjusting your search criteria</p>
                </div>
              ) : (
                filteredExams.map((exam) => (
                  <div
                    key={exam.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
                      selectedExams.includes(exam.id)
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                    onClick={() => toggleExamSelection(exam.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-gray-900">{exam.title}</h4>
                          <Badge className={getDifficultyColor(exam.difficulty)}>
                            {exam.difficulty}
                          </Badge>
                        </div>
                        
                        {exam.description && (
                          <p className="text-sm text-gray-600 mb-3">{exam.description}</p>
                        )}

                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <FileText className="h-4 w-4" />
                            <span>{exam.questionCount} questions</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>{exam.duration} minutes</span>
                          </div>
                          {exam.subject && (
                            <div className="flex items-center gap-1">
                              <BarChart3 className="h-4 w-4" />
                              <span>{exam.subject}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="ml-4">
                        {selectedExams.includes(exam.id) ? (
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 border-2 border-gray-300 rounded-full" />
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || selectedExams.length === 0}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? (
              <>Adding {selectedExams.length} Exam{selectedExams.length !== 1 ? 's' : ''}...</>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Add {selectedExams.length} Exam{selectedExams.length !== 1 ? 's' : ''} to Novel
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}