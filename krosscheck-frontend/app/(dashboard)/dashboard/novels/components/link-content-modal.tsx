// components/link-content-modal.tsx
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
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { novelsService } from '@/lib/services/novels.service';
import { Search, X, FileText, Clock, BookOpen, Plus } from 'lucide-react';

interface LinkContentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    novelId: string;
    novelTitle: string;
    chapterId: string;
    chapterTitle: string;
}

export function LinkContentModal({
    isOpen,
    onClose,
    onSuccess,
    novelId,
    novelTitle,
    chapterId,
    chapterTitle
}: LinkContentModalProps) {
    const [loading, setLoading] = useState(false);
    const [contents, setContents] = useState<any[]>([]);
    const [filteredContents, setFilteredContents] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedContentId, setSelectedContentId] = useState<string>('');

    useEffect(() => {
        if (isOpen) {
            loadContents();
            setSelectedContentId('');
            setSearchTerm('');
        }
    }, [isOpen]);

    useEffect(() => {
        if (searchTerm) {
            const filtered = contents.filter(content =>
                content.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                content.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                content.tags?.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase()))
            );
            setFilteredContents(filtered);
        } else {
            setFilteredContents(contents);
        }
    }, [searchTerm, contents]);

    const loadContents = async () => {
        try {
            // Mock contents data - replace with your actual content service
            const mockContents = [
                {
                    id: 'content1',
                    title: 'Introduction to Fantasy Writing',
                    content: 'A comprehensive guide to fantasy literature...',
                    type: 'article',
                    wordCount: 2500,
                    readingTime: 13,
                    tags: ['fantasy', 'writing', 'literature'],
                    isPublished: true,
                },
                {
                    id: 'content2',
                    title: 'Character Development Techniques',
                    content: 'Learn how to create compelling characters...',
                    type: 'tutorial',
                    wordCount: 1800,
                    readingTime: 9,
                    tags: ['characters', 'writing', 'development'],
                    isPublished: true,
                },
                {
                    id: 'content3',
                    title: 'The Hero\'s Journey',
                    content: 'Understanding the classic narrative structure...',
                    type: 'guide',
                    wordCount: 3200,
                    readingTime: 16,
                    tags: ['structure', 'narrative', 'storytelling'],
                    isPublished: true,
                },
                {
                    id: 'content4',
                    title: 'World Building Fundamentals',
                    content: 'Creating immersive fictional worlds...',
                    type: 'article',
                    wordCount: 2800,
                    readingTime: 14,
                    tags: ['worldbuilding', 'fantasy', 'setting'],
                    isPublished: true,
                },
                {
                    id: 'content5',
                    title: 'The Architect of Echoes',
                    content: `In the quiet town of Ilaro, nestled in Ogun State, Nigeria, a young boy named Odewaye Mayomi spent his early years tinkering with radios, rewiring sockets, and sketching diagrams of imaginary machines. While others saw wires, he saw pathways — connections waiting to be made.

By the time he entered Federal Polytechnic Ilaro to study Computer Engineering, Odewaye was already building more than circuits. He was building a vision: one where African tech wasn’t just reactive — it was revolutionary.

🚀 The Rise of a Technologist
Odewaye’s journey into software development began with curiosity and grit. He taught himself HTML, CSS, JavaScript, PHP, and Python, often coding late into the night with nothing but a borrowed laptop and a dream. His first projects were humble — a school portal, a budgeting app for students — but they were functional, elegant, and deeply rooted in solving real problems.

He didn’t stop there. He dove into machine learning, data analysis, and DevOps, mastering the art of building scalable, secure systems. His work caught the attention of OMPPEAK TECHNOLOGY, where he became a lead developer, known for his ability to turn complex ideas into seamless digital experiences.

🌍 Building Echoes That Matter
But Odewaye wasn’t content with just building software. He wanted to build people.

He launched LearnXa, an online learning platform where he taught Python, web development, and machine learning to aspiring developers across Africa. His tutorials weren’t just technical — they were empowering. He made tech feel like home.

As a WordPress blogger and instructor, he shared insights, wrote guides, and mentored countless students. His writing was clear, his tone encouraging, and his mission unwavering: to democratize tech education for every curious mind.

🧠 The Visionary Engineer
Today, Odewaye Mayomi is more than a developer. He’s a full-stack engineer, a project manager, a data analyst, and a teacher. But above all, he’s a builder — of systems, of communities, and of futures.

His story isn’t just about code. It’s about connection. It’s about a boy from Ilaro who listened to the hum of machines and heard the heartbeat of possibility.`,
                    type: 'article',
                    wordCount: 2800,
                    readingTime: 14,
                    tags: ['worldbuilding', 'fantasy', 'setting'],
                    isPublished: true,
                }
            ];
            setContents(mockContents);
            setFilteredContents(mockContents);
        } catch (error) {
            console.error('Failed to load contents:', error);
        }
    };

    const handleSubmit = async () => {
        if (!selectedContentId) return;

        setLoading(true);
        try {
            // Link content to chapter
            const selectedContent = contents.find(c => c.id === selectedContentId);
            if (selectedContent) {
                await novelsService.linkContentToChapter(novelId, chapterId, selectedContent);
            }

            onSuccess();
            onClose();
            resetForm();
        } catch (error) {
            console.error('Failed to link content to chapter:', error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setSelectedContentId('');
        setSearchTerm('');
    };

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'article': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'tutorial': return 'bg-green-100 text-green-800 border-green-200';
            case 'guide': return 'bg-purple-100 text-purple-800 border-purple-200';
            case 'story': return 'bg-orange-100 text-orange-800 border-orange-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const selectedContent = contents.find(c => c.id === selectedContentId);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                        <BookOpen className="h-6 w-6 text-green-500" />
                        Link Content to Chapter
                    </DialogTitle>
                    <DialogDescription className="text-lg">
                        Link existing content to "<span className="font-semibold text-gray-900">Chapter {chapterTitle}</span>"
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Chapter Info */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                <span className="text-sm font-medium text-blue-700">
                                    {chapterId.split('-').pop()}
                                </span>
                            </div>
                            <div>
                                <h4 className="font-semibold text-blue-900">{chapterTitle}</h4>
                                <p className="text-blue-700 text-sm">from "{novelTitle}"</p>
                            </div>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="space-y-2">
                        <Label>Search Content</Label>
                        <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                            <Input
                                placeholder="Search content by title, tags, or content..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>

                    {/* Selected Content Preview */}
                    {selectedContent && (
                        <div className="space-y-2">
                            <Label>Selected Content</Label>
                            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            <h4 className="font-semibold text-gray-900">{selectedContent.title}</h4>
                                            <Badge className={getTypeColor(selectedContent.type)}>
                                                {selectedContent.type}
                                            </Badge>
                                        </div>
                                        <p className="text-gray-600 text-sm mb-2 line-clamp-2">
                                            {selectedContent.content}
                                        </p>
                                        <div className="flex items-center gap-4 text-sm text-gray-500">
                                            <div className="flex items-center gap-1">
                                                <FileText className="h-4 w-4" />
                                                <span>{selectedContent.wordCount.toLocaleString()} words</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Clock className="h-4 w-4" />
                                                <span>{selectedContent.readingTime} min read</span>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1 mt-2">
                                            {selectedContent.tags.map((tag: string) => (
                                                <Badge key={tag} variant="outline" className="text-xs">
                                                    {tag}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setSelectedContentId('')}
                                        className="text-gray-400 hover:text-red-500 ml-2"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Contents List */}
                    <div className="space-y-3">
                        <Label>Available Content ({filteredContents.length})</Label>
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {filteredContents.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                    <p>No content found</p>
                                    <p className="text-sm">Try adjusting your search criteria</p>
                                </div>
                            ) : (
                                filteredContents.map((content) => (
                                    <div
                                        key={content.id}
                                        className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${selectedContentId === content.id
                                            ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                                            : 'border-gray-200 bg-white hover:border-gray-300'
                                            }`}
                                        onClick={() => setSelectedContentId(content.id)}
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <h4 className="font-semibold text-gray-900">{content.title}</h4>
                                                    <Badge className={getTypeColor(content.type)}>
                                                        {content.type}
                                                    </Badge>
                                                </div>

                                                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{content.content}</p>

                                                <div className="flex items-center gap-4 text-sm text-gray-500">
                                                    <div className="flex items-center gap-1">
                                                        <FileText className="h-4 w-4" />
                                                        <span>{content.wordCount.toLocaleString()} words</span>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Clock className="h-4 w-4" />
                                                        <span>{content.readingTime} min read</span>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap gap-1 mt-2">
                                                    {content.tags.slice(0, 3).map((tag: string) => (
                                                        <Badge key={tag} variant="outline" className="text-xs">
                                                            {tag}
                                                        </Badge>
                                                    ))}
                                                    {content.tags.length > 3 && (
                                                        <Badge variant="outline" className="text-xs">
                                                            +{content.tags.length - 3}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="ml-4">
                                                {selectedContentId === content.id ? (
                                                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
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
                        disabled={loading || !selectedContentId}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        {loading ? (
                            'Linking Content...'
                        ) : (
                            <>
                                <Plus className="h-4 w-4 mr-2" />
                                Link Content to Chapter
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}