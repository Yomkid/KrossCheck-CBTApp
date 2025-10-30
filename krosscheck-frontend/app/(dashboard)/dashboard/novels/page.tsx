// app/novels/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Novel } from '@/types/novel';
import { novelsService } from '@/lib/services/novels.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AddNovelModal } from './components/add-novel-modal';
import { ImportNovelsModal } from './components/import-novels-modal';
import { useAuth } from '@/contexts/AuthContext';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  Filter,
  BookOpen,
  Eye,
  Star,
  User,
  Clock,
  FileText,
  GraduationCap,
  Bookmark,
  Share2,
  Plus,
  Upload
} from 'lucide-react';
import { AddExamToNovelModal } from './components/add-exam-to-novel-modal';

export default function NovelsListPage() {
  const { user, role } = useAuth();
  const [isAddNovelModalOpen, setIsAddNovelModalOpen] = useState(false);

  const isAdmin = role?.isSystem; // Or whatever your admin check is
  const router = useRouter();
  const [novels, setNovels] = useState<Novel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isImportNovelsModalOpen, setIsImportNovelsModalOpen] = useState(false);
  const [isConvertExamModalOpen, setIsConvertExamModalOpen] = useState(false);
  const [isAddExamModalOpen, setIsAddExamModalOpen] = useState(false);

  const genres = ['all', 'fantasy', 'romance', 'sci-fi', 'mystery', 'horror', 'adventure'];
  const statuses = ['all', 'ongoing', 'completed', 'hiatus'];

  useEffect(() => {
    loadNovels();
  }, [searchTerm, selectedGenre, selectedStatus]);

  const loadNovels = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchTerm) params.search = searchTerm;
      if (selectedGenre !== 'all') params.genre = selectedGenre;
      if (selectedStatus !== 'all') params.status = selectedStatus;

      const data = await novelsService.listNovels(params);
      setNovels(data.novels);
    } catch (error) {
      console.error('Failed to load novels:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ongoing': return 'bg-amber-500/10 text-amber-600 border-amber-200';
      case 'completed': return 'bg-emerald-500/10 text-emerald-600 border-emerald-200';
      case 'hiatus': return 'bg-rose-500/10 text-rose-600 border-rose-200';
      default: return 'bg-gray-500/10 text-gray-600 border-gray-200';
    }
  };

  const getGenreGradient = (genre: string) => {
    const gradients: { [key: string]: string } = {
      fantasy: 'from-purple-500 to-pink-600',
      romance: 'from-rose-500 to-pink-500',
      'sci-fi': 'from-blue-500 to-cyan-600',
      mystery: 'from-orange-500 to-amber-600',
      horror: 'from-red-500 to-rose-600',
      adventure: 'from-emerald-500 to-green-600',
    };
    return gradients[genre] || 'from-gray-500 to-slate-600';
  };

  const getGenreColor = (genre: string) => {
    const colors: { [key: string]: string } = {
      fantasy: 'bg-purple-100 text-purple-800 border-purple-200',
      romance: 'bg-pink-100 text-pink-800 border-pink-200',
      'sci-fi': 'bg-blue-100 text-blue-800 border-blue-200',
      mystery: 'bg-orange-100 text-orange-800 border-orange-200',
      horror: 'bg-red-100 text-red-800 border-red-200',
      adventure: 'bg-green-100 text-green-800 border-green-200',
    };
    return colors[genre] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const handleReadNovel = (novelId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    router.push(`/dashboard/novels/${novelId}`);
  };

  const handlePracticeQuestions = (novelId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    router.push(`/dashboard/novels/${novelId}?tab=practice`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30">
        <div className="container mx-auto p-6 space-y-8">
          {/* Header Skeleton */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-3">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-5 w-48" />
            </div>
            <Skeleton className="h-12 w-40 rounded-2xl" />
          </div>

          {/* Filters Skeleton */}
          <div className="flex flex-col md:flex-row gap-4">
            <Skeleton className="h-12 flex-1 rounded-2xl" />
            <Skeleton className="h-12 w-40 rounded-2xl" />
            <Skeleton className="h-12 w-40 rounded-2xl" />
          </div>

          {/* Cards Skeleton - Book Store Style */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-8">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="flex flex-col gap-4">
                {/* Book Cover Skeleton */}
                <div className="aspect-[3/4] rounded-lg shadow-lg bg-gray-200 relative overflow-hidden">
                  <Skeleton className="w-full h-full" />
                </div>
                {/* Book Info Skeleton */}
                <div className="space-y-2 text-center">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-3/4 mx-auto" />
                  <Skeleton className="h-3 w-1/2 mx-auto" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-3">
            <h1 className="text-4xl font-bold bg-gradient-to-br from-gray-900 to-blue-600 bg-clip-text text-transparent">
              Digital Library
            </h1>
            <p className="text-lg text-gray-600 font-medium">
              Discover {novels.length} captivating stories with integrated practice tests
            </p>
          </div>


          <div className="flex flex-col sm:flex-row gap-3">
            {isAdmin && (
              // In your novels/page.tsx - Update the dropdown menu item
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-6 py-3 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 font-semibold"
                    size="lg"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Add Content
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="rounded-2xl border-2 border-gray-200/50 bg-white/95 backdrop-blur-sm w-56">
                  <DropdownMenuItem
                    onClick={() => setIsAddNovelModalOpen(true)}
                    className="flex items-center gap-3 rounded-lg font-medium hover:bg-gray-50/80 transition-colors cursor-pointer p-3"
                  >
                    <Plus className="h-4 w-4 text-blue-500" />
                    <div>
                      <div className="font-semibold">Add Single Novel</div>
                      <div className="text-xs text-gray-500">Create one novel at a time</div>
                    </div>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => setIsImportNovelsModalOpen(true)}
                    className="flex items-center gap-3 rounded-lg font-medium hover:bg-gray-50/80 transition-colors cursor-pointer p-3"
                  >
                    <Upload className="h-4 w-4 text-purple-500" />
                    <div>
                      <div className="font-semibold">Bulk Import</div>
                      <div className="text-xs text-gray-500">Upload CSV with multiple novels</div>
                    </div>
                  </DropdownMenuItem>

                  {/* Updated this item to open the new modal */}
                  <DropdownMenuItem
                    onClick={() => setIsAddExamModalOpen(true)}
                    className="flex items-center gap-3 rounded-lg font-medium hover:bg-gray-50/80 transition-colors cursor-pointer p-3"
                  >
                    <FileText className="h-4 w-4 text-orange-500" />
                    <div>
                      <div className="font-semibold">Link Exams</div>
                      <div className="text-xs text-gray-500">Add practice exams to novels</div>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 font-semibold"
              size="lg"
            >
              <BookOpen className="h-5 w-5 mr-2" />
              Browse All
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 bg-white/50 backdrop-blur-sm rounded-2xl p-4 shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search novels by title, author, or genre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-12 rounded-2xl border-2 border-gray-200/50 bg-white focus:border-blue-500/50 transition-all duration-300 text-lg shadow-sm"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="h-12 rounded-2xl border-2 border-gray-200/50 bg-white hover:bg-white transition-all duration-300 shadow-sm"
              >
                <Filter className="h-5 w-5 mr-2" />
                <span className="font-medium">Genre: {selectedGenre}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="rounded-2xl border-2 border-gray-200/50 bg-white/95 backdrop-blur-sm">
              {genres.map((genre) => (
                <DropdownMenuItem
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className="capitalize rounded-lg font-medium hover:bg-gray-50/80 transition-colors"
                >
                  {genre}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="h-12 rounded-2xl border-2 border-gray-200/50 bg-white hover:bg-white transition-all duration-300 shadow-sm"
              >
                <Filter className="h-5 w-5 mr-2" />
                <span className="font-medium">Status: {selectedStatus}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="rounded-2xl border-2 border-gray-200/50 bg-white/95 backdrop-blur-sm">
              {statuses.map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className="capitalize rounded-lg font-medium hover:bg-gray-50/80 transition-colors"
                >
                  {status}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Novels Grid - Book Store Style */}
        {novels.length === 0 ? (
          <Card className="border-0 shadow-xl rounded-3xl bg-white/80 backdrop-blur-sm text-center py-16">
            <CardContent className="space-y-6">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-3xl flex items-center justify-center mx-auto">
                <BookOpen className="h-12 w-12 text-blue-500" />
              </div>
              <div className="space-y-3">
                <h3 className="text-2xl font-bold text-gray-900">No novels found</h3>
                <p className="text-gray-600 text-lg max-w-md mx-auto">
                  Try adjusting your search criteria or explore all available novels.
                </p>
              </div>
              <Button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedGenre('all');
                  setSelectedStatus('all');
                }}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-2xl shadow-lg"
                size="lg"
              >
                Clear All Filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-8">
            {novels.map((novel) => (
              <div
                key={novel.id}
                className="group cursor-pointer flex flex-col gap-3"
                onClick={() => router.push(`/dashboard/novels/${novel.id}`)}
              >
                {/* Book Cover - Textbook Style */}
                <div className="relative aspect-[3/4.5] rounded-0 shadow-2xl hover:shadow-3xl transition-all duration-500 group-hover:scale-105 group-hover:-translate-y-2 overflow-hidden bg-white">
                  {/* Book Cover Image */}
                  {novel.coverImage ? (
                    <img
                      src={novel.coverImage}
                      alt={novel.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${getGenreGradient(novel.genre)} flex flex-col items-center justify-center p-4 text-white relative`}>
                      {/* Book Spine Effect */}
                      <div className="absolute left-0 top-0 bottom-0 w-2 bg-black/20"></div>

                      {/* Book Title on Cover */}
                      <div className="text-center space-y-2">
                        <div className="font-bold text-lg leading-tight line-clamp-3 drop-shadow-md">
                          {novel.title}
                        </div>
                        <div className="text-sm opacity-90 font-medium">
                          {novel.author}
                        </div>
                      </div>

                      {/* Decorative Elements */}
                      <div className="absolute bottom-4 left-4 right-4 h-1 bg-white/30 rounded-full"></div>
                      <div className="absolute top-4 right-4 w-3 h-8 bg-white/20 rounded-full"></div>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="absolute top-2 left-2">
                    <Badge className={`${getStatusColor(novel.status)} border-2 font-semibold px-2 py-1 rounded-full text-xs shadow-lg`}>
                      {novel.status}
                    </Badge>
                  </div>

                  {/* Practice Exam Badge */}
                  {novel.examCount > 0 && (
                    <div className="absolute top-2 right-2">
                      <Badge className="bg-emerald-500 text-white border-2 border-white font-semibold px-2 py-1 rounded-full text-xs shadow-lg">
                        <GraduationCap className="h-3 w-3 mr-1" />
                        {novel.examCount}
                      </Badge>
                    </div>
                  )}

                  {/* Hover Overlay with Quick Actions */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center">
                    <div className="flex gap-2 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                      <Button
                        size="sm"
                        className="bg-white text-gray-900 hover:bg-gray-100 rounded-lg font-semibold shadow-lg"
                        onClick={(e) => handleReadNovel(novel.id, e)}
                      >
                        <BookOpen className="h-4 w-4 mr-1" />
                        Read
                      </Button>
                      <Button
                        size="sm"
                        className="bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg font-semibold shadow-lg"
                        onClick={(e) => handlePracticeQuestions(novel.id, e)}
                        disabled={novel.examCount === 0}
                      >
                        <GraduationCap className="h-4 w-4 mr-1" />
                        Practice
                      </Button>
                    </div>
                  </div>

                  {/* Book Shine Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                </div>

                {/* Book Info */}
                <div className="space-y-2 text-center px-1">
                  {/* Title */}
                  <h3 className="font-bold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors text-sm leading-tight">
                    {novel.title}
                  </h3>

                  {/* Author */}
                  <p className="text-gray-600 text-xs font-medium flex items-center justify-center gap-1">
                    <User className="h-3 w-3" />
                    {novel.author}
                  </p>

                  {/* Rating and Stats */}
                  <div className="flex items-center justify-center gap-3 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold">{novel.rating.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      <span>{(novel.readCount / 1000).toFixed(1)}k</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-purple-500 h-1.5 rounded-full transition-all duration-1000 ease-out"
                      style={{
                        width: `${(novel.readChapters / novel.totalChapters) * 100}%`
                      }}
                    />
                  </div>
                  <div className="text-xs text-gray-500">
                    {novel.readChapters}/{novel.totalChapters} chapters
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-1">
                    <Button
                      onClick={(e) => handleReadNovel(novel.id, e)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2 text-xs font-semibold shadow-md border-0 transition-all duration-300"
                      size="sm"
                    >
                      Read
                    </Button>
                    <Button
                      onClick={(e) => handlePracticeQuestions(novel.id, e)}
                      variant="outline"
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg py-2 text-xs font-semibold shadow-md border-0 transition-all duration-300"
                      size="sm"
                      disabled={novel.examCount === 0}
                    >
                      Practice
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Stats Footer */}
        {novels.length > 0 && (
          <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-600 mt-12">
            <div className="flex items-center gap-2 bg-white/50 backdrop-blur-sm rounded-2xl px-4 py-2 shadow-sm">
              <BookOpen className="h-4 w-4 text-blue-500" />
              <span>{novels.reduce((sum, novel) => sum + novel.totalChapters, 0)} total chapters</span>
            </div>
            <div className="flex items-center gap-2 bg-white/50 backdrop-blur-sm rounded-2xl px-4 py-2 shadow-sm">
              <GraduationCap className="h-4 w-4 text-emerald-500" />
              <span>{novels.reduce((sum, novel) => sum + novel.examCount, 0)} practice exams</span>
            </div>
            <div className="flex items-center gap-2 bg-white/50 backdrop-blur-sm rounded-2xl px-4 py-2 shadow-sm">
              <Eye className="h-4 w-4 text-purple-500" />
              <span>{novels.reduce((sum, novel) => sum + novel.readCount, 0).toLocaleString()} total reads</span>
            </div>
          </div>
        )}



        {/* Add Novel Modal */}
        <AddNovelModal
          isOpen={isAddNovelModalOpen}
          onClose={() => setIsAddNovelModalOpen(false)}
          onSuccess={() => {
            loadNovels(); // Refresh the list
            setIsAddNovelModalOpen(false);
          }}
        />

        <ImportNovelsModal
          isOpen={isImportNovelsModalOpen}
          onClose={() => setIsImportNovelsModalOpen(false)}
          onSuccess={() => {
            loadNovels(); // Refresh the list
            setIsImportNovelsModalOpen(false);
          }}
        />


        <AddExamToNovelModal
          isOpen={isAddExamModalOpen}
          onClose={() => setIsAddExamModalOpen(false)}
          onSuccess={() => {
            loadNovels(); // Refresh the list to show updated exam counts
            setIsAddExamModalOpen(false);
          }}
          novelId={novels[0]?.id} // You might want to select a specific novel or handle this differently
          novelTitle={novels[0]?.title || 'Selected Novel'}
        />
      </div>
    </div>
  );
}