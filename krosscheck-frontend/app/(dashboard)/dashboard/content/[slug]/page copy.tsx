// app/content/[slug]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { notFound, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { EditorContentDisplay } from '@/components/ui/editor-content-display';
import { contentService } from '@/lib/services/content.service';

export default function PublicContentPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { org: activeOrg } = useAuth();
  const [content, setContent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContent = async () => {
      if (!slug || !activeOrg?.id) return;
      
      try {
        const data = await contentService.getBySlug(activeOrg.id, slug);
        if (!data || data.status !== 'PUBLISHED') {
          notFound();
        }
        setContent(data);
      } catch (error) {
        console.error('Failed to fetch content:', error);
        notFound();
      } finally {
        setLoading(false);
      }
    };
    
    fetchContent();
  }, [slug, activeOrg?.id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-3/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!content) {
    return null;
  }

  return (
    <article className="max-w-4xl mx-auto px-4 py-8">
      {/* Featured Image */}
      {content.featuredImage && (
        <div className="mb-8">
          <img 
            src={content.featuredImage} 
            alt={content.title}
            className="w-full h-auto rounded-lg"
          />
        </div>
      )}
      
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-4xl font-bold mb-4">{content.title}</h1>
        {content.description && (
          <p className="text-xl text-gray-600">{content.description}</p>
        )}
        <div className="text-sm text-gray-500 mt-4">
          Published {new Date(content.publishedAt || content.createdAt).toLocaleDateString()}
        </div>
      </header>
      
      {/* Content Body - NO maxLength to show full content */}
      <div className="prose prose-lg max-w-none">
        <EditorContentDisplay 
          content={content.body}
          format="editorjs"
          allowBasicFormatting={true}
          // ✅ Don't pass maxLength to show everything
        />
      </div>
    </article>
  );
}