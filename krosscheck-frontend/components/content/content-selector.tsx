// components/content/content-selector.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { contentService, Content } from '@/lib/services/content.service';
import { uploadService } from '@/lib/services/uploadService';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/system/select';
import { Button } from '@/components/system/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/system/dialog';
import { ContentCreator } from './content-creator';
import { EditorContentDisplay } from '@/components/ui/editor-content-display';
import { Plus, RefreshCw, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Input } from '@/components/system/input';
import { Label } from '@/components/ui/label';

interface ContentSelectorProps {
  value?: string;
  onChange: (contentId: string, content?: Content) => void;
  onContentCreated?: (content: Content) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function ContentSelector({ 
  value, 
  onChange, 
  onContentCreated,
  placeholder = 'Select content...',
  disabled = false 
}: ContentSelectorProps) {
  const { org: activeOrg } = useAuth();
  const [contents, setContents] = useState<Content[]>([]);
  const [selectedContent, setSelectedContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const [showImageUploader, setShowImageUploader] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Fetch available content
  const fetchContents = async () => {
    if (!activeOrg?.id) return;
    
    setLoading(true);
    try {
      const data = await contentService.getAll(activeOrg.id, {
        status: 'PUBLISHED',
        contentType: 'rich_text'
      });
      setContents(data);
    } catch (error) {
      console.error('Failed to fetch content:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch selected content details
  const fetchSelectedContent = async (contentId: string) => {
    if (!activeOrg?.id) return;
    
    try {
      const content = await contentService.getById(activeOrg.id, contentId);
      setSelectedContent(content);
    } catch (error) {
      console.error('Failed to fetch content:', error);
    }
  };

  useEffect(() => {
    fetchContents();
  }, [activeOrg?.id]);

  useEffect(() => {
    if (value) {
      fetchSelectedContent(value);
    } else {
      setSelectedContent(null);
    }
  }, [value]);

  const handleContentCreated = (content: Content) => {
    setShowCreator(false);
    fetchContents(); // Refresh list
    onChange(content.id, content);
    onContentCreated?.(content);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeOrg?.id || !value) return;
    
    setUploadingImage(true);
    try {
      // Use the upload service
      const uploaded = await uploadService.uploadFile(file, activeOrg.id);
      const imageUrl = uploaded.file.url;
      
      // Update content with featured image
      const updatedContent = await contentService.update(activeOrg.id, value, {
        featuredImage: imageUrl
      });
      
      setSelectedContent(updatedContent);
      setShowImageUploader(false);
    } catch (error) {
      console.error('Failed to upload image:', error);
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Select 
          value={value} 
          onValueChange={(id) => {
            const content = contents.find(c => c.id === id);
            onChange(id, content);
          }}
          disabled={disabled || loading}
        >
          <SelectTrigger className="flex-1">
            <SelectValue placeholder={loading ? 'Loading...' : placeholder} />
          </SelectTrigger>
          <SelectContent>
            {contents.map((content) => (
              <SelectItem key={content.id} value={content.id}>
                <div className="flex flex-col">
                  <span className="font-medium">{content.title}</span>
                  {content.description && (
                    <span className="text-xs text-gray-500">{content.description}</span>
                  )}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={fetchContents}
          disabled={loading}
          title="Refresh content list"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
        
        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={() => setShowCreator(true)}
          className="gap-1"
        >
          <Plus className="h-4 w-4" />
          New
        </Button>
      </div>

      {/* Preview selected content */}
      {selectedContent && (
        <div className="space-y-3">
          {/* Featured Image Upload */}
          <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">Featured Image</span>
            </div>
            {selectedContent.featuredImage ? (
              <div className="flex items-center gap-2">
                <img 
                  src={selectedContent.featuredImage} 
                  alt="Featured"
                  className="w-10 h-10 rounded object-cover"
                />
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowImageUploader(true)}
                >
                  Change
                </Button>
              </div>
            ) : (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowImageUploader(true)}
              >
                Add Image
              </Button>
            )}
          </div>

          {/* Content Preview */}
          <div className="p-3 bg-gray-50 rounded-lg border">
            <p className="text-xs font-medium text-gray-500 mb-2">Content Preview:</p>
            {selectedContent.body ? (
              <EditorContentDisplay 
                content={selectedContent.body}
                format="editorjs"
                maxLength={150}
                className="text-sm"
                allowBasicFormatting={true}
              />
            ) : (
              <p className="text-sm text-gray-400 italic">No content yet</p>
            )}
            <div className="mt-2 pt-2 border-t text-xs text-gray-400 flex justify-between">
              <span>Status: {selectedContent.status === 'PUBLISHED' ? 'Published' : 'Draft'}</span>
              <span>Updated: {new Date(selectedContent.updatedAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Image Upload Dialog */}
      <Dialog open={showImageUploader} onOpenChange={setShowImageUploader}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Featured Image</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Image</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploadingImage}
              />
              {uploadingImage && (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowImageUploader(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Content Creator Dialog */}
      <Dialog open={showCreator} onOpenChange={setShowCreator}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Content</DialogTitle>
          </DialogHeader>
          <ContentCreator 
            onSave={handleContentCreated}
            onCancel={() => setShowCreator(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}