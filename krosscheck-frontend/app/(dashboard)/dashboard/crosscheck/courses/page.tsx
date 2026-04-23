// /app/admin/dashboard/crosscheck/courses/page.tsx
'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, Plus, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Course {
  id: string;
  name: string;
  code: string;
  category: string;
  olevelStatus: 'complete' | 'partial' | 'missing';
  jambStatus: 'complete' | 'partial' | 'missing';
  cutoffStatus: 'complete' | 'partial' | 'missing';
  overallStatus: 'ready' | 'partial' | 'missing';
  createdAt: string;
}

export default function CoursesPage() {
  const [search, setSearch] = useState('');

  const { data: courses, isLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const response = await fetch('/api/admin/courses');
      if (!response.ok) throw new Error('Failed to fetch courses');
      return response.json();
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'complete':
      case 'ready':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'partial':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'missing':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'complete':
      case 'ready':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">✅ Complete</Badge>;
      case 'partial':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">⚠️ Partial</Badge>;
      case 'missing':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">❌ Missing</Badge>;
      default:
        return null;
    }
  };

  const filteredCourses = courses?.filter((course: Course) =>
    course.name.toLowerCase().includes(search.toLowerCase()) ||
    course.code.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Courses Configuration</h1>
          <p className="text-gray-600 mt-2">
            Configure O'Level requirements, JAMB subjects, and cut-offs for each course.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/dashboard/crosscheck/courses/new">
            <Plus className="h-4 w-4 mr-2" />
            Add Course
          </Link>
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            All Status
          </Button>
          <Button variant="outline" size="sm">
            ✅ Complete
          </Button>
          <Button variant="outline" size="sm">
            ⚠️ Partial
          </Button>
          <Button variant="outline" size="sm">
            ❌ Missing
          </Button>
        </div>
      </div>

      {/* Courses Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Course</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>O'Level</TableHead>
              <TableHead>JAMB</TableHead>
              <TableHead>Cut-off</TableHead>
              <TableHead>Overall Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCourses?.map((course: Course) => (
              <TableRow key={course.id}>
                <TableCell>
                  <div className="font-medium">{course.name}</div>
                  <div className="text-sm text-gray-500">{course.code}</div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{course.category}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(course.olevelStatus)}
                    {getStatusBadge(course.olevelStatus)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(course.jambStatus)}
                    {getStatusBadge(course.jambStatus)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(course.cutoffStatus)}
                    {getStatusBadge(course.cutoffStatus)}
                  </div>
                </TableCell>
                <TableCell>
                  {getStatusBadge(course.overallStatus)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/dashboard/crosscheck/courses/${course.id}`}>
                        Configure
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="border rounded-lg p-4">
          <div className="text-2xl font-bold">
            {courses?.filter((c: Course) => c.overallStatus === 'ready').length}
          </div>
          <div className="text-sm text-gray-500">Ready Courses</div>
        </div>
        <div className="border rounded-lg p-4">
          <div className="text-2xl font-bold text-yellow-600">
            {courses?.filter((c: Course) => c.overallStatus === 'partial').length}
          </div>
          <div className="text-sm text-gray-500">Partial Configuration</div>
        </div>
        <div className="border rounded-lg p-4">
          <div className="text-2xl font-bold text-red-600">
            {courses?.filter((c: Course) => c.overallStatus === 'missing').length}
          </div>
          <div className="text-sm text-gray-500">Missing Config</div>
        </div>
        <div className="border rounded-lg p-4">
          <div className="text-2xl font-bold">
            {courses?.length}
          </div>
          <div className="text-sm text-gray-500">Total Courses</div>
        </div>
      </div>
    </div>
  );
}