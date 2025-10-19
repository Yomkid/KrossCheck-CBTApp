// sectors/sector-exam/components/add-exam-modal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { X, Search, FileText, Clock, Globe, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { Exam } from '@/types/sector-exam';
import { sectorExamsService } from '@/lib/services/sector-exam.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/system/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface AddExamModalProps {
    sectorId: string;
    sectorName: string;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function AddExamModal({ sectorId, sectorName, isOpen, onClose, onSuccess }: AddExamModalProps) {
    const [exams, setExams] = useState<Exam[]>([]);
    const [filteredExams, setFilteredExams] = useState<Exam[]>([]);
    const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            fetchAvailableExams();
        }
    }, [isOpen, sectorId]);

    useEffect(() => {
        const filtered = exams.filter(exam =>
            exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            exam.description?.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredExams(filtered);
    }, [searchTerm, exams]);

    const fetchAvailableExams = async () => {
        try {
            setLoading(true);
            setError(null);
            const availableExams = await sectorExamsService.getAvailableExams(sectorId);
            setExams(availableExams);
            setFilteredExams(availableExams);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to load available exams');
            console.error('Error fetching exams:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!selectedExam) return;

        try {
            setSubmitting(true);
            setError(null);

            await sectorExamsService.create({
                sectorId,
                examId: selectedExam.id,
            });

            onSuccess();
            handleClose();
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to add exam to sector');
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        setSelectedExam(null);
        setSearchTerm('');
        setError(null);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Add Exam to Sector</h2>
                        <p className="text-gray-600 mt-1">
                            Add an exam to <span className="font-semibold">{sectorName}</span>
                        </p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleClose}
                        className="h-8 w-8"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden">
                    <div className="grid grid-cols-1 lg:grid-cols-2 h-full">
                        {/* Left Panel - Exam List */}
                        <div className="border-r p-6">
                            <div className="space-y-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                    <Input
                                        placeholder="Search exams..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>

                                {error && (
                                    <Alert variant="destructive">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertDescription>{error}</AlertDescription>
                                    </Alert>
                                )}

                                <ScrollArea className="h-[400px]">
                                    {loading ? (
                                        <div className="space-y-3">
                                            {[...Array(5)].map((_, i) => (
                                                <Card key={i} className="animate-pulse">
                                                    <CardContent className="p-4">
                                                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                                                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    ) : filteredExams.length === 0 ? (
                                        <div className="text-center py-12">
                                            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                                            <p className="text-gray-500">
                                                {searchTerm ? 'No exams match your search' : 'No available exams found'}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {filteredExams.map((exam) => (
                                                <Card
                                                    key={exam.id}
                                                    className={`cursor-pointer transition-all hover:shadow-md ${selectedExam?.id === exam.id
                                                            ? 'ring-2 ring-blue-500 border-blue-500'
                                                            : 'hover:border-gray-300'
                                                        }`}
                                                    onClick={() => setSelectedExam(exam)}
                                                >
                                                    <CardContent className="p-4">
                                                        <div className="flex items-start justify-between mb-2">
                                                            <h3 className="font-semibold text-gray-900 line-clamp-2">
                                                                {exam.title}
                                                            </h3>
                                                            <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                                                                {exam.isPublic ? (
                                                                    <Badge variant="outline" className="text-green-600 border-green-200">
                                                                        <Globe className="h-3 w-3 mr-1" />
                                                                        Public
                                                                    </Badge>
                                                                ) : (
                                                                    <Badge variant="outline" className="text-amber-600 border-amber-200">
                                                                        <Lock className="h-3 w-3 mr-1" />
                                                                        Private
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {exam.description && (
                                                            <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                                                                {exam.description}
                                                            </p>
                                                        )}

                                                        <div className="flex items-center gap-4 text-sm text-gray-500">
                                                            <div className="flex items-center gap-1">
                                                                <Clock className="h-4 w-4" />
                                                                <span>{exam.duration} minutes</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <FileText className="h-4 w-4" />
                                                                <span>{exam.totalQuestions} questions</span>
                                                            </div>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    )}
                                </ScrollArea>
                            </div>
                        </div>

                        {/* Right Panel - Selected Exam Preview */}
                        <div className="p-6">
                            {selectedExam ? (
                                <div className="space-y-6">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                            {selectedExam.title}
                                        </h3>
                                        {selectedExam.description && (
                                            <p className="text-gray-600">{selectedExam.description}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <div className="text-sm text-gray-500">Duration</div>
                                            <div className="font-semibold">
                                                {selectedExam.duration} minutes
                                            </div>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <div className="text-sm text-gray-500">Questions</div>
                                            <div className="font-semibold">
                                                {selectedExam.totalQuestions}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                        <div className="flex items-start gap-3">
                                            <CheckCircle2 className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                                            <div>
                                                <h4 className="font-medium text-blue-900">Ready to add</h4>
                                                <p className="text-blue-700 text-sm mt-1">
                                                    This exam will be available to all subscribers of{' '}
                                                    <span className="font-semibold">{sectorName}</span>.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-16">
                                    <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                        Select an Exam
                                    </h3>
                                    <p className="text-gray-600">
                                        Choose an exam from the list to preview details and add it to the sector.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 p-6 border-t">
                    <Button variant="outline" onClick={handleClose} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={!selectedExam || submitting}
                        className="min-w-[120px]"
                    >
                        {submitting ? (
                            <>
                                <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                                Adding...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                Add Exam
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}