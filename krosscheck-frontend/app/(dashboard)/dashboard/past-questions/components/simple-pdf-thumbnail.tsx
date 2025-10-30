// components/simple-pdf-thumbnail.tsx
'use client';

import React from 'react';
import { FileText, Image } from 'lucide-react';

interface SimplePDFThumbnailProps {
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  className?: string;
  alt?: string;
  showBadge?: boolean;
}

export function SimplePDFThumbnail({
  thumbnailUrl,
  width = 200,
  height = 260,
  className = '',
  alt = 'PDF thumbnail',
  showBadge = true
}: SimplePDFThumbnailProps) {
  if (thumbnailUrl) {
    return (
      <div className={`relative ${className}`} style={{ width, height }}>
        <img
          src={thumbnailUrl}
          alt={alt}
          className="w-full h-full object-cover rounded-lg shadow-sm border"
        />
        {showBadge && (
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded">
            PDF
          </div>
        )}
      </div>
    );
  }

  return (
    <div 
      className={`relative bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg shadow-sm flex flex-col items-center justify-center ${className}`}
      style={{ width, height }}
    >
      <FileText className="h-8 w-8 text-blue-400 mb-2" />
      <span className="text-blue-600 text-sm font-medium">PDF</span>
      {showBadge && (
        <div className="absolute bottom-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
          Document
        </div>
      )}
    </div>
  );
}