// app/dashboard/content/page.tsx (Enhanced)
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { contentService, Content } from '@/lib/services/content.service';
import { ContentCreator } from '@/components/content/content-creator';
import { Button } from '@/components/system/button';
import { Card, CardContent } from '@/components/system/card';
import { Plus, FileText, Eye, Edit, Trash2, Copy, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default function ContentLibraryPage() {
  const { org: activeOrg } = useAuth();
  const [contents, setContents] = useState<Content[]>([]);
  const [showCreator, setShowCreator] = useState(false);
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');

  const fetchContent = async () => {
    if (!activeOrg?.id) return;
    
    setLoading(true);
    try {
      const data = await contentService.getAll(activeOrg.id);
      setContents(data);
    } catch (error) {
      console.error('Failed to fetch content:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContent();
  }, [activeOrg?.id]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return;
    
    try {
      await contentService.delete(activeOrg!.id, id);
      await fetchContent();
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const handleDuplicate = async (content: Content) => {
    try {
      await contentService.create(activeOrg!.id, {
        title: `${content.title} (Copy)`,
        slug: `${content.slug}-copy-${Date.now()}`,
        description: content.description,
        body: content.body,
        contentType: content.contentType,
        status: 'DRAFT'
      });
      await fetchContent();
    } catch (error) {
      console.error('Failed to duplicate:', error);
    }
  };

  const filteredContents = contents.filter(c => {
    if (filter === 'published') return c.status === 'PUBLISHED';
    if (filter === 'draft') return c.status === 'DRAFT';
    return true;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Content Library</h1>
          <p className="text-gray-500">Manage reusable content for lessons, articles, and more</p>
        </div>
        <Button onClick={() => setShowCreator(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Content
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        <Button 
          variant={filter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('all')}
        >
          All ({contents.length})
        </Button>
        <Button 
          variant={filter === 'published' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('published')}
        >
          Published ({contents.filter(c => c.status === 'PUBLISHED').length})
        </Button>
        <Button 
          variant={filter === 'draft' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('draft')}
        >
          Drafts ({contents.filter(c => c.status === 'DRAFT').length})
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12">Loading...</div>
      ) : filteredContents.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No content yet</p>
            <Button variant="outline" onClick={() => setShowCreator(true)} className="mt-4">
              Create your first content
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredContents.map((content) => (
            <Card key={content.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-4">
                <div className="flex gap-4">
                  {/* Featured Image Thumbnail */}
                  {content.featuredImage && (
                    <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                      <img 
                        src={content.featuredImage} 
                        alt={content.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  
                  {/* Content Info */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{content.title}</h3>
                        {content.description && (
                          <p className="text-sm text-gray-500 mt-1">{content.description}</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Link href={`/content/${content.slug}`} target="_blank">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setEditingContent(content)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDuplicate(content)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-red-600"
                          onClick={() => handleDelete(content.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    {/* Meta Info */}
                    <div className="flex gap-3 mt-3 text-xs">
                      <span className={`px-2 py-1 rounded ${
                        content.status === 'PUBLISHED' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {content.status === 'PUBLISHED' ? (
                          <><CheckCircle className="h-3 w-3 inline mr-1" /> Published</>
                        ) : (
                          <><Clock className="h-3 w-3 inline mr-1" /> Draft</>
                        )}
                      </span>
                      <span className="text-gray-500">
                        Used in {content._count?.lessons || 0} lessons
                      </span>
                      <span className="text-gray-500">
                        Updated {new Date(content.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreator || editingContent) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <ContentCreator
              initial={editingContent}
              contentId={editingContent?.id}
              onSave={(content) => {
                setShowCreator(false);
                setEditingContent(null);
                fetchContent();
              }}
              onCancel={() => {
                setShowCreator(false);
                setEditingContent(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}