// components/add-chapter-modal.tsx
'use client';

import React, { useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { novelsService } from '@/lib/services/novels.service';
import { Plus, FileText, Lock, Globe } from 'lucide-react';

interface AddChapterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  novelId: string;
  novelTitle: string;
  currentChapterCount: number;
}

export function AddChapterModal({ 
  isOpen, 
  onClose, 
  onSuccess, 
  novelId, 
  novelTitle,
  currentChapterCount 
}: AddChapterModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    chapterNumber: currentChapterCount + 1,
    isPublished: true,
    isFree: true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const newChapter = {
        ...formData,
        novelId,
        content: '', // Empty content initially
        wordCount: 0,
        readingTime: 0,
      };

      // Add chapter to novel
      await novelsService.addChapter(novelId, newChapter);
      
      onSuccess();
      onClose();
      resetForm();
    } catch (error) {
      console.error('Failed to add chapter:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      chapterNumber: currentChapterCount + 1,
      isPublished: true,
      isFree: true,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-500" />
            Add New Chapter
          </DialogTitle>
          <DialogDescription>
            Add a chapter to "<span className="font-semibold">{novelTitle}</span>"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Chapter Number and Title */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="chapterNumber">Chapter #</Label>
              <Input
                id="chapterNumber"
                type="number"
                min="1"
                value={formData.chapterNumber}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  chapterNumber: parseInt(e.target.value) || 1 
                }))}
                required
              />
            </div>
            
            <div className="col-span-2 space-y-2">
              <Label htmlFor="title">Chapter Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter chapter title"
                required
              />
            </div>
          </div>

          {/* Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={formData.isPublished ? 'published' : 'draft'}
                onValueChange={(value) => setFormData(prev => ({ 
                  ...prev, 
                  isPublished: value === 'published' 
                }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published" className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Published
                  </SelectItem>
                  <SelectItem value="draft" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Draft
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Access</Label>
              <Select
                value={formData.isFree ? 'free' : 'premium'}
                onValueChange={(value) => setFormData(prev => ({ 
                  ...prev, 
                  isFree: value === 'free' 
                }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free" className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Free
                  </SelectItem>
                  <SelectItem value="premium" className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Premium
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                'Adding Chapter...'
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Chapter
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}