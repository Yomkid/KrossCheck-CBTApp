// components/content/content-creator.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { contentService } from '@/lib/services/content.service';
import { uploadService } from '@/lib/services/uploadService';
import { EditorJSEditor } from '@/components/ui/editorjs/editorjs-editor';
import { Input } from '@/components/system/input';
import { Button } from '@/components/system/button';
import { Label } from '@/components/ui/label';
import { Loader2, Save, AlertCircle, Image as ImageIcon } from 'lucide-react';

interface ContentCreatorProps {
  onSave: (content: any) => void;
  onCancel: () => void;
  initial?: any;
  contentId?: string;
}

export function ContentCreator({ onSave, onCancel, initial, contentId }: ContentCreatorProps) {
  const { org: activeOrg } = useAuth();
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [body, setBody] = useState(initial?.body || null);
  const [featuredImage, setFeaturedImage] = useState(initial?.featuredImage || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeOrg?.id) return;

    setUploadingImage(true);
    try {
      const uploaded = await uploadService.uploadFile(file, activeOrg.id);
      const imageUrl = uploaded.file.url;
      setFeaturedImage(imageUrl);

      // Mark as unsaved
      setHasUnsavedChanges(true);
    } catch (error) {
      console.error('Failed to upload image:', error);
      setError('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  // Auto-save draft every 30 seconds
  const autoSaveDraft = useCallback(async () => {
    if (!activeOrg?.id) return;
    if (!title.trim() && !body) return;

    setAutoSaveStatus('saving');

    try {
      const slug = title
        ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
        : `draft-${Date.now()}`;

      let savedContent;

      if (draftId) {
        savedContent = await contentService.update(activeOrg.id, draftId, {
          title: title.trim() || 'Untitled Draft',
          slug,
          description: description.trim() || undefined,
          body,
          featuredImage: featuredImage || undefined,
          status: 'DRAFT'
        });
      } else {
        savedContent = await contentService.create(activeOrg.id, {
          title: title.trim() || 'Untitled Draft',
          slug,
          description: description.trim() || undefined,
          body,
          featuredImage: featuredImage || undefined,
          contentType: 'rich_text',
          status: 'DRAFT'
        });
        setDraftId(savedContent.id);
      }

      setAutoSaveStatus('saved');
      setHasUnsavedChanges(false);

      localStorage.setItem(`content_draft_${activeOrg.id}`, JSON.stringify({
        id: savedContent.id,
        title,
        description,
        body,
        featuredImage,
        updatedAt: new Date().toISOString()
      }));

    } catch (err) {
      console.error('Auto-save failed:', err);
      setAutoSaveStatus('error');
    }
  }, [activeOrg?.id, title, description, body, featuredImage, draftId]);

  // Track unsaved changes
  useEffect(() => {
    const hasChanges =
      title !== (initial?.title || '') ||
      description !== (initial?.description || '') ||
      JSON.stringify(body) !== JSON.stringify(initial?.body) ||
      featuredImage !== (initial?.featuredImage || '');

    setHasUnsavedChanges(hasChanges);
  }, [title, description, body, featuredImage, initial]);

  // Auto-save interval
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const interval = setInterval(() => {
      autoSaveDraft();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoSaveDraft, hasUnsavedChanges]);

  // Save before unload
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        autoSaveDraft();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, autoSaveDraft]);

  // Check for existing draft
  useEffect(() => {
    if (!activeOrg?.id || initial) return;

    const savedDraft = localStorage.getItem(`content_draft_${activeOrg.id}`);
    if (savedDraft) {
      const draft = JSON.parse(savedDraft);
      const draftAge = Date.now() - new Date(draft.updatedAt).getTime();

      if (draftAge < 24 * 60 * 60 * 1000) {
        if (confirm('You have an unsaved draft. Would you like to restore it?')) {
          setTitle(draft.title);
          setDescription(draft.description || '');
          setBody(draft.body);
          setFeaturedImage(draft.featuredImage || '');
          setDraftId(draft.id);
        } else {
          localStorage.removeItem(`content_draft_${activeOrg.id}`);
        }
      } else {
        localStorage.removeItem(`content_draft_${activeOrg.id}`);
      }
    }
  }, [activeOrg?.id]);

  // components/content/content-creator.tsx - In handleSave

  const handleSave = async (publish = false) => {
    if (!activeOrg?.id) {
      setError('Organization not found');
      return;
    }

    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    if (!body) {
      setError('Content is required');
      return;
    }

    // ✅ Validate body is proper EditorJS format
    if (typeof body !== 'object') {
      console.error('Body is not an object:', body);
      setError('Invalid content format. Please refresh and try again.');
      return;
    }

    if (!body.blocks || !Array.isArray(body.blocks)) {
      console.error('Body missing blocks array:', body);
      setError('Content structure is invalid. Please try re-saving.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      // ✅ Ensure body is the raw EditorJS object
      const payload = {
        title: title.trim(),
        slug,
        description: description.trim() || undefined,
        body: body, // This should already be the EditorJS object
        featuredImage: featuredImage || undefined,
        contentType: 'rich_text',
        status: publish ? ('PUBLISHED' as const) : ('DRAFT' as const)
      };

      console.log('📦 Saving payload:', {
        ...payload,
        bodyType: typeof payload.body,
        bodyHasBlocks: !!payload.body?.blocks,
        blocksCount: payload.body?.blocks?.length
      });

      let content;

      if (contentId) {
        content = await contentService.update(activeOrg.id, contentId, payload);
      } else if (draftId) {
        content = await contentService.update(activeOrg.id, draftId, payload);
      } else {
        content = await contentService.create(activeOrg.id, payload);
      }

      localStorage.removeItem(`content_draft_${activeOrg.id}`);
      onSave(content);
    } catch (err: any) {
      console.error('Save error:', err);
      setError(err.response?.data?.message || 'Failed to save content');
    } finally {
      setSaving(false);
    }
  };

  const handleCloseAttempt = () => {
    if (hasUnsavedChanges) {
      setShowExitConfirm(true);
    } else {
      onCancel();
    }
  };

  return (
    <>
      <div className="space-y-4">
        {/* Auto-save status */}
        <div className="flex justify-end">
          <div className="text-xs flex items-center gap-1">
            {autoSaveStatus === 'saving' && (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="text-gray-500">Auto-saving...</span>
              </>
            )}
            {autoSaveStatus === 'saved' && (
              <>
                <Save className="h-3 w-3 text-green-500" />
                <span className="text-green-600">Saved</span>
              </>
            )}
            {autoSaveStatus === 'error' && (
              <>
                <AlertCircle className="h-3 w-3 text-red-500" />
                <span className="text-red-500">Auto-save failed</span>
              </>
            )}
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <Label>Title *</Label>
          <Input
            placeholder="Enter content title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label>Description (optional)</Label>
          <Input
            placeholder="Brief description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Featured Image */}
        <div className="space-y-2">
          <Label>Featured Image</Label>
          <div className="flex gap-4 items-start">
            {featuredImage && (
              <div className="relative w-32 h-32 rounded-lg overflow-hidden border">
                <img src={featuredImage} alt="Featured" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setFeaturedImage('')}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600"
                >
                  ×
                </button>
              </div>
            )}
            <div className="flex-1">
              <Input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploadingImage}
              />
              {uploadingImage && (
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Uploading...
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="space-y-2">
          <Label>Content *</Label>
          <EditorJSEditor
            value={body}
            onChange={setBody}
            placeholder="Write your content here..."
            height={400}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={handleCloseAttempt} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={() => handleSave(false)}
            disabled={!title.trim() || !body || saving}
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save as Draft
          </Button>
          <Button
            onClick={() => handleSave(true)}
            disabled={!title.trim() || !body || saving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Publish
          </Button>
        </div>
      </div>

      {/* Exit confirmation dialog */}
      {showExitConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md">
            <h3 className="text-lg font-semibold mb-2">Unsaved Changes</h3>
            <p className="text-gray-600 mb-4">
              You have unsaved changes. What would you like to do?
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowExitConfirm(false)}>
                Continue Editing
              </Button>
              <Button
                variant="default"
                onClick={async () => {
                  await autoSaveDraft();
                  onCancel();
                }}
              >
                Save & Exit
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  localStorage.removeItem(`content_draft_${activeOrg?.id}`);
                  onCancel();
                }}
              >
                Discard
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}