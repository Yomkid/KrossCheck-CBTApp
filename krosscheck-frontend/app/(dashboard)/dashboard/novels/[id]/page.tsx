// app/novels/[id]/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Novel, Chapter, ReadingProgress } from '@/types/novel';
import { novelsService } from '@/lib/services/novels.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AddExamToNovelModal } from '../components/add-exam-to-novel-modal';
import {
    ArrowLeft,
    BookOpen,
    Star,
    Eye,
    User,
    Calendar,
    Clock,
    Bookmark,
    Share2,
    Play,
    ChevronRight,
    CheckCircle2,
    FileText,
    GraduationCap,
    Plus
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AddChapterModal } from '../components/add-chapter-modal';
import { AddContentModal } from '../components/add-content-modal';
import { LinkContentModal } from '../components/link-content-modal';


export default function NovelDetailPage() {
    const [isAddExamModalOpen, setIsAddExamModalOpen] = useState(false);
    const { user, role } = useAuth();
    const [isAddChapterModalOpen, setIsAddChapterModalOpen] = useState(false);


    const [isAddContentModalOpen, setIsAddContentModalOpen] = useState(false);

    const [isLinkContentModalOpen, setIsLinkContentModalOpen] = useState(false);
    const [selectedChapter, setSelectedChapter] = useState<{ id: string; title: string } | null>(null);


    // Add this state for content form data
    const [contentFormData, setContentFormData] = useState({
        chapterId: '',
        content: '',
    });

    const isAdmin = role?.isSystem; // Or your admin check
    const params = useParams();
    const router = useRouter();
    const novelId = params.id as string;

    const [novel, setNovel] = useState<Novel | null>(null);
    const [chapters, setChapters] = useState<Chapter[]>([]);
    const [linkedExams, setLinkedExams] = useState<any[]>([]);
    const [progress, setProgress] = useState<ReadingProgress | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');

    useEffect(() => {
        if (novelId) {
            loadNovelData();
        }
    }, [novelId]);

    const loadNovelData = async () => {
        try {
            setLoading(true);
            const [novelData, chaptersData, progressData] = await Promise.all([
                novelsService.getNovel(novelId),
                novelsService.getNovelChapters(novelId),
                novelsService.getReadingProgress(novelId)
            ]);

            setNovel(novelData);
            setChapters(chaptersData);
            setProgress(progressData);

            // Load linked exams if any
            if (novelData.linkedExams && novelData.linkedExams.length > 0) {
                // You might want to fetch exam details here
                // For now, we'll use mock data
                setLinkedExams([
                    {
                        id: '1',
                        title: `${novelData.title} - Practice Questions`,
                        description: 'Past questions and practice tests based on this novel',
                        questionCount: 25,
                        duration: 45,
                        difficulty: 'medium'
                    }
                ]);
            }
        } catch (error) {
            console.error('Failed to load novel data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleStartReading = () => {
        if (progress) {
            // Continue from last read chapter
            router.push(`/novels/${novelId}/read?chapter=${progress.chapterId}`);
        } else {
            // Start from first chapter
            const firstChapter = chapters.find(chap => chap.isPublished);
            if (firstChapter) {
                router.push(`/novels/${novelId}/read?chapter=${firstChapter.id}`);
            }
        }
    };

    const handlePracticeQuestions = () => {
        if (linkedExams.length > 0) {
            // Navigate to the first linked exam
            router.push(`/dashboard/exams/${linkedExams[0].id}`);
        } else {
            // Show message or create new exam
            alert('No practice questions available for this novel yet.');
        }
    };

    const handleChapterClick = (chapter: Chapter) => {
        router.push(`/dashboard/novels/${novelId}/read?chapter=${chapter.id}`);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'ongoing': return 'bg-yellow-100 text-yellow-800';
            case 'completed': return 'bg-green-100 text-green-800';
            case 'hiatus': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <div className="container mx-auto p-6 space-y-6">
                    <Skeleton className="h-6 w-32" />

                    <div className="flex flex-col lg:flex-row gap-6">
                        <Skeleton className="w-full lg:w-64 h-80 rounded-xl" />
                        <div className="flex-1 space-y-4">
                            <Skeleton className="h-8 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-20 w-full" />
                            <div className="flex gap-2">
                                <Skeleton className="h-6 w-20" />
                                <Skeleton className="h-6 w-20" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!novel) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Card className="w-full max-w-md border-0 shadow-lg">
                    <CardContent className="p-8 text-center">
                        <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Novel Not Found</h2>
                        <p className="text-gray-600 mb-6">
                            The novel you're looking for doesn't exist or has been removed.
                        </p>
                        <Button onClick={() => router.push('/dashboard/library')}>
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Novels
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="container mx-auto p-6 space-y-6">
                {/* Header Section - Add the Link Exams button for admins */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            onClick={() => router.push('/dashboard/novels')}
                            className="mb-4"
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Novels
                        </Button>
                    </div>

                    {isAdmin && (
                        <Button
                            onClick={() => setIsAddExamModalOpen(true)}
                            className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
                        >
                            <FileText className="h-4 w-4 mr-2" />
                            Link Exams
                        </Button>
                    )}
                </div>

                {/* Novel Header */}
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Cover Image */}
                    <div className="w-full lg:w-64 flex-shrink-0">
                        {novel.coverImage ? (
                            <img
                                src={novel.coverImage}
                                alt={novel.title}
                                className="w-full h-80 object-cover rounded-xl shadow-lg"
                            />
                        ) : (
                            <div className="w-full h-80 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg flex items-center justify-center">
                                <BookOpen className="h-16 w-16 text-white" />
                            </div>
                        )}
                    </div>

                    {/* Novel Info */}
                    <div className="flex-1 space-y-4">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Badge className={getStatusColor(novel.status)}>
                                    {novel.status}
                                </Badge>
                                <Badge variant="secondary" className="capitalize">
                                    {novel.genre}
                                </Badge>
                                <div className="flex items-center gap-1 text-sm text-gray-500">
                                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                                    <span>{novel.rating.toFixed(1)}</span>
                                </div>
                            </div>

                            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                                {novel.title}
                            </h1>

                            <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                                <div className="flex items-center gap-1">
                                    <User className="h-4 w-4" />
                                    <span>By {novel.author}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Calendar className="h-4 w-4" />
                                    <span>Updated {formatDate(novel.updatedAt)}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Eye className="h-4 w-4" />
                                    <span>{novel.readCount.toLocaleString()} reads</span>
                                </div>
                            </div>
                        </div>

                        <p className="text-gray-700 leading-relaxed text-lg">
                            {novel.description}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-2">
                            {novel.tags.map((tag) => (
                                <Badge key={tag} variant="outline" className="text-sm">
                                    {tag}
                                </Badge>
                            ))}
                        </div>

                        {/* Main Action Buttons */}
                        <div className="flex flex-col sm:flex-row gap-4 pt-4">
                            {/* Read Novel Button */}
                            <Button
                                onClick={handleStartReading}
                                size="lg"
                                className="bg-blue-600 hover:bg-blue-700 text-white flex-1"
                            >
                                <BookOpen className="h-5 w-5 mr-2" />
                                {progress ? 'Continue Reading' : 'Start Reading'}
                                {progress && (
                                    <span className="ml-2 text-sm opacity-90">
                                        (Ch. {progress.currentChapter})
                                    </span>
                                )}
                            </Button>

                            {/* Practice Questions Button */}
                            <Button
                                onClick={handlePracticeQuestions}
                                size="lg"
                                variant="outline"
                                className="border-green-600 text-green-600 hover:bg-green-50 flex-1"
                                disabled={linkedExams.length === 0}
                            >
                                <GraduationCap className="h-5 w-5 mr-2" />
                                Practice Questions
                                {linkedExams.length > 0 && (
                                    <span className="ml-2 text-sm opacity-90">
                                        ({linkedExams.length} exam{linkedExams.length !== 1 ? 's' : ''})
                                    </span>
                                )}
                            </Button>
                        </div>

                        {/* Progress Bar */}
                        {progress && (
                            <div className="pt-2">
                                <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                                    <span>Reading Progress</span>
                                    <span>{Math.round(progress.progress)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className="bg-green-600 h-2 rounded-full transition-all"
                                        style={{ width: `${progress.progress}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="chapters">
                            Chapters ({chapters.length})
                        </TabsTrigger>
                        <TabsTrigger value="practice">Practice</TabsTrigger>
                        <TabsTrigger value="community">Community</TabsTrigger>
                    </TabsList>

                    {/* Overview Tab */}
                    <TabsContent value="overview" className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-gray-500">
                                        Total Chapters
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{novel.totalChapters}</div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-gray-500">
                                        Practice Exams
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{novel.examCount || 0}</div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-gray-500">
                                        Total Reads
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">
                                        {novel.readCount.toLocaleString()}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-gray-500">
                                        Rating
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold flex items-center gap-1">
                                        <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                                        {novel.rating.toFixed(1)}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* Chapters Tab - Updated with Both Actions */}
                    <TabsContent value="chapters">
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle>Chapters</CardTitle>
                                        <CardDescription>
                                            {chapters.filter(chap => chap.isPublished).length} published chapters •
                                            {chapters.filter(chap => chap.content).length} with content
                                        </CardDescription>
                                    </div>
                                    {isAdmin && (
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={() => setIsAddContentModalOpen(true)}
                                                variant="outline"
                                                disabled={chapters.length === 0}
                                            >
                                                <BookOpen className="h-4 w-4 mr-2" />
                                                Add Content
                                            </Button>
                                            <Button
                                                onClick={() => setIsAddChapterModalOpen(true)}
                                                className="bg-blue-600 hover:bg-blue-700"
                                            >
                                                <Plus className="h-4 w-4 mr-2" />
                                                Add Chapter
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {chapters.length === 0 ? (
                                    <div className="text-center py-12">
                                        <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                            No Chapters Yet
                                        </h3>
                                        <p className="text-gray-600 mb-6">
                                            {isAdmin
                                                ? "Start by adding chapters to your novel."
                                                : "Chapters will be added soon."
                                            }
                                        </p>
                                        {isAdmin && (
                                            <Button
                                                onClick={() => setIsAddChapterModalOpen(true)}
                                                className="bg-blue-600 hover:bg-blue-700"
                                            >
                                                <Plus className="h-4 w-4 mr-2" />
                                                Add First Chapter
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {chapters
                                            .filter(chapter => chapter.isPublished || isAdmin)
                                            .map((chapter) => (
                                                <div
                                                    key={chapter.id}
                                                    className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors ${progress?.chapterId === chapter.id ? 'bg-blue-50 border-blue-200' : 'border-gray-200'
                                                        } ${!chapter.isPublished ? 'bg-amber-50 border-amber-200' : ''}`}
                                                    onClick={() => handleChapterClick(chapter)}
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg">
                                                            <span className="text-sm font-medium text-gray-700">
                                                                {chapter.chapterNumber}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <h4 className="font-medium text-gray-900">
                                                                    {chapter.title}
                                                                </h4>
                                                                {!chapter.isPublished && (
                                                                    <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                                                                        Draft
                                                                    </Badge>
                                                                )}
                                                                {!chapter.isFree && (
                                                                    <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                                                                        Premium
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-3 text-sm text-gray-500">
                                                                {chapter.content ? (
                                                                    <>
                                                                        <span>{chapter.wordCount.toLocaleString()} words</span>
                                                                        <span>•</span>
                                                                        <span>{chapter.readingTime} min read</span>
                                                                    </>
                                                                ) : (
                                                                    <span className="text-amber-600">No content added</span>
                                                                )}
                                                                {chapter.linkedExamId && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <Badge variant="secondary" className="text-xs">
                                                                            <FileText className="h-3 w-3 mr-1" />
                                                                            Has Practice
                                                                        </Badge>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        {progress?.chapterId === chapter.id && (
                                                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                                                        )}
                                                        {isAdmin && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedChapter({ id: chapter.id, title: chapter.title });
                                                                    setIsLinkContentModalOpen(true);
                                                                }}
                                                            >
                                                                {chapter.content ? 'Change Content' : 'Link Content'}
                                                            </Button>
                                                        )}

                                                        <ChevronRight className="h-5 w-5 text-gray-400" />
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Practice Tab */}
                    <TabsContent value="practice">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center justify-between">
                                    <span>Practice Questions & Exams</span>
                                    {isAdmin && (
                                        <Button
                                            onClick={() => setIsAddExamModalOpen(true)}
                                            size="sm"
                                            variant="outline"
                                        >
                                            <Plus className="h-4 w-4 mr-1" />
                                            Link More Exams
                                        </Button>
                                    )}
                                </CardTitle>
                                <CardDescription>
                                    Test your understanding with practice questions based on this novel
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {linkedExams.length === 0 ? (
                                    <div className="text-center py-8">
                                        <GraduationCap className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                            No Practice Questions Available
                                        </h3>
                                        <p className="text-gray-600 mb-4">
                                            Practice questions for this novel will be added soon.
                                        </p>
                                        <Button variant="outline">
                                            <FileText className="h-4 w-4 mr-2" />
                                            Request Practice Questions
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {linkedExams.map((exam) => (
                                            <Card key={exam.id} className="border-l-4 border-l-green-500">
                                                <CardContent className="p-4">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <h4 className="font-semibold text-gray-900">
                                                                {exam.title}
                                                            </h4>
                                                            <p className="text-sm text-gray-600 mt-1">
                                                                {exam.description}
                                                            </p>
                                                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                                                <span>{exam.questionCount} questions</span>
                                                                <span>•</span>
                                                                <span>{exam.duration} minutes</span>
                                                                <span>•</span>
                                                                <Badge variant="outline" className="text-xs">
                                                                    {exam.difficulty}
                                                                </Badge>
                                                            </div>
                                                        </div>
                                                        <Button
                                                            onClick={() => router.push(`/dashboard/exams/${exam.id}`)}
                                                            className="bg-green-600 hover:bg-green-700"
                                                        >
                                                            <GraduationCap className="h-4 w-4 mr-2" />
                                                            Start Practice
                                                        </Button>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Community Tab */}
                    <TabsContent value="community">
                        <Card>
                            <CardHeader>
                                <CardTitle>Community</CardTitle>
                                <CardDescription>
                                    Join discussions with other readers
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="text-center py-8 text-gray-500">
                                    <User className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                    <p>Community features coming soon!</p>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>


                {/* Add the modal at the bottom */}
                <AddExamToNovelModal
                    isOpen={isAddExamModalOpen}
                    onClose={() => setIsAddExamModalOpen(false)}
                    onSuccess={() => {
                        // Refresh novel data to show updated exams
                        loadNovelData();
                    }}
                    novelId={novelId}
                    novelTitle={novel?.title || 'Novel'}
                />


                {/* Add Chapter Modal */}
                <AddChapterModal
                    isOpen={isAddChapterModalOpen}
                    onClose={() => setIsAddChapterModalOpen(false)}
                    onSuccess={() => {
                        loadNovelData(); // Refresh to show new chapter
                        setIsAddChapterModalOpen(false);
                    }}
                    novelId={novelId}
                    novelTitle={novel?.title || 'Novel'}
                    currentChapterCount={chapters.length}
                />


                {/* Add Chapter Modal */}
                <AddChapterModal
                    isOpen={isAddChapterModalOpen}
                    onClose={() => setIsAddChapterModalOpen(false)}
                    onSuccess={() => {
                        loadNovelData();
                        setIsAddChapterModalOpen(false);
                    }}
                    novelId={novelId}
                    novelTitle={novel?.title || 'Novel'}
                    currentChapterCount={chapters.length}
                />

                {/* Add Content Modal */}
                <AddContentModal
                    isOpen={isAddContentModalOpen}
                    onClose={() => setIsAddContentModalOpen(false)}
                    onSuccess={() => {
                        loadNovelData();
                        setIsAddContentModalOpen(false);
                        // Reset form data
                        setContentFormData({ chapterId: '', content: '' });
                    }}
                    novelId={novelId}
                    novelTitle={novel?.title || 'Novel'}
                    chapters={chapters}
                    initialChapterId={contentFormData.chapterId}
                    initialContent={contentFormData.content}
                    onFormDataChange={(data) => setContentFormData(data)}
                />

                {/* Add the Link Content Modal */}
                <LinkContentModal
                    isOpen={isLinkContentModalOpen}
                    onClose={() => {
                        setIsLinkContentModalOpen(false);
                        setSelectedChapter(null);
                    }}
                    onSuccess={() => {
                        loadNovelData();
                        setIsLinkContentModalOpen(false);
                        setSelectedChapter(null);
                    }}
                    novelId={novelId}
                    novelTitle={novel?.title || 'Novel'}
                    chapterId={selectedChapter?.id || ''}
                    chapterTitle={selectedChapter?.title || ''}
                />
            </div>
        </div>
    );
}