// /app/admin/crosscheck/subjects/page.tsx
'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Edit, 
  Trash2, 
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import SubjectForm from './SubjectForm';

interface Subject {
  id: string;
  name: string;
  code: string;
  isCompulsory: boolean;
  status: 'active' | 'inactive';
  isEnglish: boolean;
  usageCount: number;
}

export default function SubjectsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const queryClient = useQueryClient();

  const { data: subjects, isLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: async () => {
      const response = await fetch('/api/admin/subjects');
      if (!response.ok) throw new Error('Failed to fetch subjects');
      return response.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/subjects/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete subject');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      toast.success('Subject disabled successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const handleDelete = (subject: Subject) => {
    if (subject.isEnglish) {
      toast.error('English subject cannot be deleted');
      return;
    }
    
    if (subject.usageCount > 0) {
      toast.error('Cannot delete subject that is in use by courses');
      return;
    }

    if (confirm(`Are you sure you want to disable ${subject.name}?`)) {
      deleteMutation.mutate(subject.id);
    }
  };

  const handleEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setIsDialogOpen(true);
  };

  const handleFormSuccess = () => {
    setIsDialogOpen(false);
    setEditingSubject(null);
    queryClient.invalidateQueries({ queryKey: ['subjects'] });
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">O'Level Subjects</h1>
          <p className="text-gray-600 mt-2">
            Configure subjects used for O'Level requirements. English is always compulsory.
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingSubject(null)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Subject
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </DialogTitle>
            </DialogHeader>
            <SubjectForm 
              subject={editingSubject} 
              onSuccess={handleFormSuccess}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Subject</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Compulsory</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Used In</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subjects?.map((subject: Subject) => (
              <TableRow key={subject.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {subject.name}
                    {subject.isEnglish && (
                      <Badge variant="outline" className="text-xs">
                        English
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>{subject.code}</TableCell>
                <TableCell>
                  {subject.isCompulsory ? (
                    <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Compulsory
                    </Badge>
                  ) : (
                    <Badge variant="outline">Optional</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {subject.status === 'active' ? (
                    <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {subject.usageCount} courses
                    {subject.usageCount > 0 && !subject.isEnglish && (
                      <AlertCircle className="h-4 w-4 text-yellow-500" />
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(subject)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(subject)}
                      disabled={subject.isEnglish || subject.usageCount > 0}
                      className={
                        subject.isEnglish || subject.usageCount > 0
                          ? 'opacity-50 cursor-not-allowed'
                          : ''
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="rounded-lg border p-4 bg-blue-50">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-900">Rules & Guidelines</h3>
            <ul className="mt-2 text-sm text-blue-700 space-y-1">
              <li>• English subject is always compulsory and cannot be deleted</li>
              <li>• Cannot disable subjects that are currently used in courses</li>
              <li>• Subject codes must be unique</li>
              <li>• Disabled subjects will not appear in new course configurations</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}