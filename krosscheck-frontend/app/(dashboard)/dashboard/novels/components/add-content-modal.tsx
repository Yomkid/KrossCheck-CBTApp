// components/add-content-modal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
import { Label } from '@/components/ui/label';
import { novelsService } from '@/lib/services/novels.service';
import { Plus, FileText, Clock, BookOpen } from 'lucide-react';

interface AddContentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    novelId: string;
    novelTitle: string;
    chapters: any[];
    // Add these new props
    initialChapterId?: string;
    initialContent?: string;
    onFormDataChange?: (data: { chapterId: string; content: string }) => void;
}

export function AddContentModal({
    isOpen,
    onClose,
    onSuccess,
    novelId,
    novelTitle,
    chapters,
    initialChapterId = '',
    initialContent = '',
    onFormDataChange
}: AddContentModalProps) {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        chapterId: initialChapterId,
        content: initialContent,
    });

    useEffect(() => {
        if (isOpen) {
            setFormData({
                chapterId: initialChapterId || (chapters.length > 0 ? chapters[0].id : ''),
                content: initialContent,
            });
        }
    }, [isOpen, initialChapterId, initialContent, chapters]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.chapterId) return;

        setLoading(true);

        try {
            // Calculate word count and reading time
            const wordCount = formData.content.split(/\s+/).filter(word => word.length > 0).length;
            const readingTime = Math.ceil(wordCount / 200);

            // Update chapter with content
            await novelsService.updateChapter(novelId, formData.chapterId, {
                content: formData.content,
                wordCount,
                readingTime,
            });

            onSuccess();
            onClose();
            resetForm();
        } catch (error) {
            console.error('Failed to add content:', error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            chapterId: chapters.length > 0 ? chapters[0].id : '',
            content: '',
        });
    };

    const handleContentChange = (content: string) => {
        const newFormData = { ...formData, content };
        setFormData(newFormData);
        // Notify parent if callback provided
        if (onFormDataChange) {
            onFormDataChange(newFormData);
        }
    };

    const handleChapterChange = (chapterId: string) => {
        const newFormData = { ...formData, chapterId };
        setFormData(newFormData);
        // Notify parent if callback provided
        if (onFormDataChange) {
            onFormDataChange(newFormData);
        }
    };

    const selectedChapter = chapters.find(ch => ch.id === formData.chapterId);
    const wordCount = formData.content.split(/\s+/).filter(word => word.length > 0).length;
    const readingTime = Math.ceil(wordCount / 200);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                        <BookOpen className="h-6 w-6 text-green-500" />
                        Add Chapter Content
                    </DialogTitle>
                    <DialogDescription className="text-lg">
                        Add content to chapters in "<span className="font-semibold text-gray-900">{novelTitle}</span>"
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Chapter Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="chapter">Select Chapter</Label>
                        <Select
                            value={formData.chapterId}
                            onValueChange={(value) => setFormData(prev => ({ ...prev, chapterId: value }))}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select a chapter" />
                            </SelectTrigger>
                            <SelectContent>
                                {chapters.map((chapter) => (
                                    <SelectItem key={chapter.id} value={chapter.id}>
                                        Chapter {chapter.chapterNumber}: {chapter.title}
                                        {chapter.content && chapter.wordCount > 0 && (
                                            <span className="text-gray-500 ml-2">
                                                ({chapter.wordCount.toLocaleString()} words)
                                            </span>
                                        )}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Selected Chapter Info */}
                    {selectedChapter && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="font-semibold text-blue-900">
                                        Chapter {selectedChapter.chapterNumber}: {selectedChapter.title}
                                    </h4>
                                    <p className="text-blue-700 text-sm">
                                        {selectedChapter.content
                                            ? `${selectedChapter.wordCount.toLocaleString()} words • ${selectedChapter.readingTime} min read`
                                            : 'No content added yet'
                                        }
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    {selectedChapter.isPublished ? (
                                        <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                                            Published
                                        </span>
                                    ) : (
                                        <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full">
                                            Draft
                                        </span>
                                    )}
                                    {selectedChapter.isFree ? (
                                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                                            Free
                                        </span>
                                    ) : (
                                        <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
                                            Premium
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Chapter Content */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="content">Chapter Content *</Label>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                                <span>{wordCount.toLocaleString()} words</span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                    <Clock className="h-4 w-4" />
                                    {readingTime} min read
                                </span>
                            </div>
                        </div>
                        <Textarea
                            id="content"
                            value={formData.content}
                            onChange={(e) => handleContentChange(e.target.value)}
                            placeholder="Write your chapter content here... You can use basic formatting with line breaks."
                            rows={15}
                            className="resize-none text-base leading-relaxed"
                            required
                        />
                        <p className="text-sm text-gray-500">
                            Tip: Use line breaks to separate paragraphs. The content will be displayed as-is in the reader.
                        </p>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading || !formData.chapterId}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            {loading ? (
                                'Saving Content...'
                            ) : (
                                <>
                                    <Plus className="h-4 w-4 mr-2" />
                                    {selectedChapter?.content ? 'Update Content' : 'Add Content'}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}