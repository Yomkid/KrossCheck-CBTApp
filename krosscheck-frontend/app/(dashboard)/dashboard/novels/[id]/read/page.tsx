// app/novels/[id]/read/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { Novel, Chapter } from '@/types/novel';
import { novelsService } from '@/lib/services/novels.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  FileText,
  Menu
} from 'lucide-react';

export default function NovelReadingPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const novelId = params.id as string;
  const chapterId = searchParams.get('chapter');

  const [novel, setNovel] = useState<Novel | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (novelId) {
      loadNovelData();
    }
  }, [novelId]);

  useEffect(() => {
    if (chapters.length > 0 && chapterId) {
      const chapter = chapters.find(chap => chap.id === chapterId);
      if (chapter) {
        setCurrentChapter(chapter);
        // Save reading progress
        novelsService.saveReadingProgress({
          novelId,
          chapterId: chapter.id,
          currentChapter: chapter.chapterNumber,
          progress: (chapter.chapterNumber / chapters.length) * 100
        });
      }
    }
  }, [chapterId, chapters, novelId]);

  const loadNovelData = async () => {
    try {
      setLoading(true);
      const [novelData, chaptersData] = await Promise.all([
        novelsService.getNovel(novelId),
        novelsService.getNovelChapters(novelId)
      ]);

      setNovel(novelData);
      setChapters(chaptersData);

      // Set initial chapter
      if (chapterId) {
        const chapter = chaptersData.find(chap => chap.id === chapterId);
        if (chapter) {
          setCurrentChapter(chapter);
        }
      } else {
        // Default to first chapter
        const firstChapter = chaptersData.find(chap => chap.isPublished);
        if (firstChapter) {
          setCurrentChapter(firstChapter);
          router.replace(`/dashboard/novels/${novelId}/read?chapter=${firstChapter.id}`);
        }
      }
    } catch (error) {
      console.error('Failed to load novel data:', error);
    } finally {
      setLoading(false);
    }
  };

  const navigateToChapter = (chapter: Chapter) => {
    setCurrentChapter(chapter);
    router.replace(`/dashboard/novels/${novelId}/read?chapter=${chapter.id}`);
  };

  const goToNextChapter = () => {
    if (!currentChapter) return;
    const nextChapter = chapters.find(
      chap => chap.chapterNumber === currentChapter.chapterNumber + 1 && chap.isPublished
    );
    if (nextChapter) {
      navigateToChapter(nextChapter);
    }
  };

  const goToPrevChapter = () => {
    if (!currentChapter) return;
    const prevChapter = chapters.find(
      chap => chap.chapterNumber === currentChapter.chapterNumber - 1 && chap.isPublished
    );
    if (prevChapter) {
      navigateToChapter(prevChapter);
    }
  };

  const handlePracticeQuestions = () => {
    if (currentChapter?.linkedExamId) {
      router.push(`/dashboard/exams/${currentChapter.linkedExamId}`);
    } else {
      router.push(`/dashboard/novels/${novelId}?tab=practice`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="container mx-auto p-6">
          <Skeleton className="h-8 w-64 mb-6" />
          <div className="flex gap-6">
            <Skeleton className="w-64 h-screen" />
            <Skeleton className="flex-1 h-screen" />
          </div>
        </div>
      </div>
    );
  }

  if (!novel || !currentChapter) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Chapter Not Found</h2>
          <Button onClick={() => router.push(`/dashboard/novels/${novelId}`)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Novel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b bg-white sticky top-0 z-40">
        <div className="container mx-auto px-6 py">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push(`/dashboard/novels/${novelId}`)}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>

              {/* Book Image */}
              {novel?.coverImage ? (
                <img
                  src={novel.coverImage}
                  alt={novel.title}
                  className="w-12 h-16 object-cover shadow-sm border"
                />
              ) : (
                <div className="w-12 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg shadow-sm flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>
              )}

              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {novel.title}
                </h1>
                <p className="text-sm text-gray-600">
                  Chapter {currentChapter.chapterNumber}: {currentChapter.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Practice Questions Button */}
              {(currentChapter.linkedExamId || novel.linkedExams.length > 0) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePracticeQuestions}
                  className="hidden sm:flex"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Practice Questions
                </Button>
              )}

              {/* Mobile Menu Toggle */}
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto">
        <div className="flex">
          {/* Sidebar - Chapters List */}
          {sidebarOpen && (
            <div className="w-64 bg-gray-50 border-r h-[calc(100vh-80px)] sticky top-20 overflow-y-auto lg:block">
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 mb-4">Chapters</h3>
                <div className="space-y-1">
                  {chapters
                    .filter(chapter => chapter.isPublished)
                    .map((chapter) => (
                      <button
                        key={chapter.id}
                        onClick={() => navigateToChapter(chapter)}
                        className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${currentChapter.id === chapter.id
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="font-medium">
                          Chapter {chapter.chapterNumber}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {chapter.title}
                        </div>
                        {chapter.linkedExamId && (
                          <div className="flex items-center gap-1 mt-1">
                            <FileText className="h-3 w-3 text-green-600" />
                            <span className="text-xs text-green-600">Practice</span>
                          </div>
                        )}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* Main Content */}
          <div className="flex-1">
            <div className="max-w-4xl mx-auto p-6">
              {/* Chapter Header */}
              <div className="text-center mb-8">
                <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
                  Chapter {currentChapter.chapterNumber}: {currentChapter.title}
                </h2>
                <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
                  <span>{currentChapter.wordCount.toLocaleString()} words</span>
                  <span>•</span>
                  <span>{currentChapter.readingTime} min read</span>
                </div>
              </div>

              {/* Chapter Content */}
              <Card className="border-0 shadow-none">
                <CardContent className="p-0">
                  <div className="prose prose-lg max-w-none">
                    <div
                      className="text-gray-700 leading-relaxed text-lg"
                      dangerouslySetInnerHTML={{
                        __html: currentChapter.content.replace(/\n/g, '<br/>')
                      }}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Navigation */}
              <div className="flex justify-between items-center mt-8 pt-6 border-t">
                <Button
                  variant="outline"
                  onClick={goToPrevChapter}
                  disabled={!chapters.find(
                    chap => chap.chapterNumber === currentChapter.chapterNumber - 1 && chap.isPublished
                  )}
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Previous Chapter
                </Button>

                <Button
                  variant="outline"
                  onClick={handlePracticeQuestions}
                  className={currentChapter.linkedExamId ? 'bg-green-50 text-green-700 border-green-200' : ''}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Practice Questions
                </Button>

                <Button
                  variant="outline"
                  onClick={goToNextChapter}
                  disabled={!chapters.find(
                    chap => chap.chapterNumber === currentChapter.chapterNumber + 1 && chap.isPublished
                  )}
                >
                  Next Chapter
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}