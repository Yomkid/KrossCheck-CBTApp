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
  Calendar,
  User,
  Bookmark,
  Clock,
  ChevronRight
} from 'lucide-react';

export default function NovelsListPage() {
  const router = useRouter();
  const [novels, setNovels] = useState<Novel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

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
      case 'ongoing': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'hiatus': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getGenreColor = (genre: string) => {
    const colors: { [key: string]: string } = {
      fantasy: 'bg-purple-100 text-purple-800',
      romance: 'bg-pink-100 text-pink-800',
      'sci-fi': 'bg-blue-100 text-blue-800',
      mystery: 'bg-orange-100 text-orange-800',
      horror: 'bg-red-100 text-red-800',
      adventure: 'bg-green-100 text-green-800',
    };
    return colors[genre] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-4 w-20" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Discover Novels</h1>
          <p className="text-gray-600 mt-1">
            Explore our collection of {novels.length} amazing stories
          </p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <BookOpen className="h-4 w-4 mr-2" />
          Start Reading
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search novels by title or author..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-full md:w-auto">
              <Filter className="h-4 w-4 mr-2" />
              Genre: {selectedGenre}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {genres.map((genre) => (
              <DropdownMenuItem
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className="capitalize"
              >
                {genre}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-full md:w-auto">
              <Filter className="h-4 w-4 mr-2" />
              Status: {selectedStatus}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {statuses.map((status) => (
              <DropdownMenuItem
                key={status}
                onClick={() => setSelectedStatus(status)}
                className="capitalize"
              >
                {status}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Novels Grid */}
      {novels.length === 0 ? (
        <Card className="border-0 shadow-sm text-center py-12">
          <CardContent>
            <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No novels found</h3>
            <p className="text-gray-600 mb-4">
              Try adjusting your search criteria or browse all novels.
            </p>
            <Button
              onClick={() => {
                setSearchTerm('');
                setSelectedGenre('all');
                setSelectedStatus('all');
              }}
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {novels.map((novel) => (
            <Card
              key={novel.id}
              className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => router.push(`novels/${novel.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg font-semibold group-hover:text-blue-600 transition-colors line-clamp-2">
                      {novel.title}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <User className="h-3 w-3" />
                      <span className="text-sm">{novel.author}</span>
                    </CardDescription>
                  </div>
                  <div className="flex flex-col items-end gap-1 ml-2">
                    <Badge className={getStatusColor(novel.status)}>
                      {novel.status}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <span>{novel.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pb-3">
                <p className="text-sm text-gray-600 line-clamp-3 mb-3">
                  {novel.description}
                </p>

                <div className="flex flex-wrap gap-1 mb-3">
                  <Badge variant="secondary" className={getGenreColor(novel.genre)}>
                    {novel.genre}
                  </Badge>
                  {novel.tags.slice(0, 2).map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {novel.tags.length > 2 && (
                    <Badge variant="outline" className="text-xs">
                      +{novel.tags.length - 2}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    <span>{novel.totalChapters} ch</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    <span>{novel.readCount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{Math.ceil(novel.totalChapters * 10)}min</span>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="pt-0">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{
                      width: `${(novel.readChapters / novel.totalChapters) * 100}%`
                    }}
                  />
                </div>
                <span className="text-xs text-gray-500 ml-2">
                  {novel.readChapters}/{novel.totalChapters}
                </span>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}