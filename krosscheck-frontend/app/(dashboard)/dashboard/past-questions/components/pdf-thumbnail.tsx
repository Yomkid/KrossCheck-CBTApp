// components/pdf-thumbnail.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface PDFThumbnailProps {
  fileUrl: string;
  width?: number;
  height?: number;
  className?: string;
  alt?: string;
}

export function PDFThumbnail({ 
  fileUrl, 
  width = 200, 
  height = 260, 
  className = '',
  alt = 'PDF thumbnail' 
}: PDFThumbnailProps) {
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isMounted = true;

    const generateThumbnail = async () => {
      try {
        setLoading(true);
        setError(false);

        // Load the PDF
        const loadingTask = pdfjsLib.getDocument(fileUrl);
        const pdf = await loadingTask.promise;

        // Get the first page
        const page = await pdf.getPage(1);

        // Set up canvas for rendering
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        if (!context) return;

        // Set canvas dimensions
        const viewport = page.getViewport({ scale: 1 });
        const scale = Math.min(width / viewport.width, height / viewport.height);
        const scaledViewport = page.getViewport({ scale });

        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;

        // Render PDF page to canvas
        const renderContext = {
          canvasContext: context,
          viewport: scaledViewport,
        };

        await page.render(renderContext).promise;

        // Convert canvas to data URL
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        
        if (isMounted) {
          setThumbnailUrl(dataUrl);
          setLoading(false);
        }
      } catch (err) {
        console.error('Error generating PDF thumbnail:', err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    generateThumbnail();

    return () => {
      isMounted = false;
    };
  }, [fileUrl, width, height]);

  // Fallback thumbnail component
  const FallbackThumbnail = () => (
    <div 
      className={`w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex flex-col items-center justify-center text-gray-400 ${className}`}
      style={{ width, height }}
    >
      <FileText className="h-8 w-8 mb-2" />
      <span className="text-xs">PDF</span>
    </div>
  );

  if (loading) {
    return (
      <div 
        className={`bg-gray-100 animate-pulse flex items-center justify-center ${className}`}
        style={{ width, height }}
      >
        <div className="text-gray-300">
          <FileText className="h-6 w-6" />
        </div>
      </div>
    );
  }

  if (error || !thumbnailUrl) {
    return <FallbackThumbnail />;
  }

  return (
    <div className={className}>
      <img
        src={thumbnailUrl}
        alt={alt}
        className="w-full h-full object-cover rounded-lg shadow-sm"
        style={{ width, height }}
      />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

// Simple fallback component
import { FileText } from 'lucide-react';