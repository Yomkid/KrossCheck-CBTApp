// components/document-thumbnail.tsx
'use client';

import React from 'react';
import { FileText, Calendar, Download, Eye } from 'lucide-react';

interface DocumentThumbnailProps {
  title?: string;
  year?: number;
  subject?: string;
  fileSize?: string;
  pages?: number;
  width?: number;
  height?: number;
  className?: string;
  onClick?: () => void;
  showInfo?: boolean;
}

export function DocumentThumbnail({
  title = 'Document',
  year,
  subject,
  fileSize,
  pages,
  width = 200,
  height = 260,
  className = '',
  onClick,
  showInfo = true
}: DocumentThumbnailProps) {
  const getSubjectColor = (subject?: string) => {
    const colors: { [key: string]: string } = {
      'Mathematics': 'from-purple-500 to-pink-500',
      'Physics': 'from-blue-500 to-cyan-500',
      'Chemistry': 'from-green-500 to-emerald-500',
      'Biology': 'from-teal-500 to-green-500',
      'English': 'from-orange-500 to-red-500',
      'History': 'from-amber-500 to-yellow-500',
      'default': 'from-gray-500 to-slate-500'
    };
    return colors[subject || ''] || colors.default;
  };

  return (
    <div 
      className={`group cursor-pointer ${className}`}
      style={{ width, height }}
      onClick={onClick}
    >
      {/* Thumbnail Card */}
      <div className="w-full h-full bg-white rounded-lg shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-300 group-hover:scale-105 overflow-hidden">
        {/* Document Cover */}
        <div className={`h-3/4 bg-gradient-to-br ${getSubjectColor(subject)} relative overflow-hidden`}>
          {/* Document Design Elements */}
          <div className="absolute inset-0 bg-white/10"></div>
          <div className="absolute top-4 left-4 right-4">
            <div className="bg-white/20 backdrop-blur-sm rounded p-2">
              <h3 className="text-white text-sm font-bold truncate">{title}</h3>
              {year && (
                <p className="text-white/80 text-xs">{year}</p>
              )}
            </div>
          </div>
          
          {/* Document Lines (Simulating Text) */}
          <div className="absolute bottom-4 left-4 right-4 space-y-1">
            {[...Array(4)].map((_, i) => (
              <div 
                key={i}
                className="h-1 bg-white/30 rounded-full"
                style={{ width: `${70 - i * 10}%` }}
              ></div>
            ))}
          </div>

          {/* Document Corner */}
          <div className="absolute top-0 right-0 w-8 h-8 bg-white/20 rounded-bl-lg"></div>
        </div>

        {/* Document Info */}
        <div className="h-1/4 p-3 bg-white">
          <div className="flex items-center justify-between h-full">
            <div className="flex-1 min-w-0">
              {subject && (
                <p className="text-xs font-medium text-gray-900 truncate">{subject}</p>
              )}
              <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                {fileSize && <span>{fileSize}</span>}
                {pages && <span>• {pages}p</span>}
              </div>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-1 hover:bg-gray-100 rounded">
                <Eye className="h-3 w-3 text-gray-600" />
              </button>
              <button className="p-1 hover:bg-gray-100 rounded">
                <Download className="h-3 w-3 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}