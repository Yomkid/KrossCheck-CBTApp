// components/add-chapter-modal.tsx
'use client';

import React, { useState } from 'react';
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
import { Plus, FileText, Clock } from 'lucide-react';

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
    content: '',
    chapterNumber: currentChapterCount + 1,
    isPublished: true,
    isFree: true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Calculate word count and reading time
      const wordCount = formData.content.split(/\s+/).filter(word => word.length > 0).length;
      const readingTime = Math.ceil(wordCount / 200); // 200 words per minute

      const newChapter = {
        ...formData,
        wordCount,
        readingTime,
        novelId,
      };

      // Add chapter to novel
      console.log('Adding chapter:', newChapter);
      // You'll need to implement this method in your service
      // await novelsService.addChapter(novelId, newChapter);
      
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
      content: '',
      chapterNumber: currentChapterCount + 1,
      isPublished: true,
      isFree: true,
    });
  };

  const handleContentChange = (content: string) => {
    setFormData(prev => ({ ...prev, content }));
  };

  const wordCount = formData.content.split(/\s+/).filter(word => word.length > 0).length;
  const readingTime = Math.ceil(wordCount / 200);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-blue-500" />
            Add New Chapter
          </DialogTitle>
          <DialogDescription className="text-lg">
            Add a chapter to "<span className="font-semibold text-gray-900">{novelTitle}</span>"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Chapter Number and Title */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-1 space-y-2">
              <Label htmlFor="chapterNumber">Chapter Number</Label>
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
            
            <div className="md:col-span-3 space-y-2">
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
              rows={12}
              className="resize-none font-mono text-sm"
              required
            />
            <p className="text-sm text-gray-500">
              Tip: Use line breaks to separate paragraphs. Basic formatting is supported.
            </p>
          </div>

          {/* Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Publish Status</Label>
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
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Access Type</Label>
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
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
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