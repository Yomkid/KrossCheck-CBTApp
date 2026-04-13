// components/ui/rich-content-preview.tsx (for truncated previews)
'use client';

import { useMemo } from 'react';

interface RichContentPreviewProps {
  content: any;
  maxLength?: number;
  className?: string;
}

export function RichContentPreview({ 
  content, 
  maxLength = 150,
  className = ''
}: RichContentPreviewProps) {
  const previewText = useMemo(() => {
    if (!content || !content.blocks) return '';
    
    let text = '';
    for (const block of content.blocks) {
      if (block.type === 'paragraph' || block.type === 'header') {
        text += block.data.text + ' ';
      } else if (block.type === 'list') {
        text += block.data.items.join(' ') + ' ';
      }
      if (text.length > maxLength) break;
    }
    
    if (text.length > maxLength) {
      text = text.substring(0, maxLength).trim() + '...';
    }
    
    return text;
  }, [content, maxLength]);
  
  return <div className={className}>{previewText}</div>;
}