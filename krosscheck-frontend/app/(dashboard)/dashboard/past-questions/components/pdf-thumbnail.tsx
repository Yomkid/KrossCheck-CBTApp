'use client';

import React, { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { FileText } from 'lucide-react';

// PDF.js 5 uses the module worker.
pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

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
  alt = 'PDF thumbnail',
}: PDFThumbnailProps) {
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    let renderTask: ReturnType<
      Awaited<ReturnType<typeof pdfjsLib.getDocument>['promise']>['getPage']
    > extends never ? never : any = null;

    const generateThumbnail = async () => {
      try {
        setLoading(true);
        setError(false);
        setThumbnailUrl(null);

        if (!fileUrl) {
          throw new Error('No PDF file URL was provided.');
        }

        loadingTask = pdfjsLib.getDocument({
          url: fileUrl,
          withCredentials: true,
        });

        const pdf = await loadingTask.promise;

        if (cancelled) return;

        // Always render the first page as the document cover.
        const page = await pdf.getPage(1);

        if (cancelled) return;

        const originalViewport = page.getViewport({ scale: 1 });

        // Fit the entire page inside the thumbnail without cropping.
        const scale = Math.min(
          width / originalViewport.width,
          height / originalViewport.height
        );

        const viewport = page.getViewport({ scale });

        // Use a detached canvas so rendering works even while the
        // component's loading state is displayed.
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) {
          throw new Error('Could not initialize PDF thumbnail rendering.');
        }

        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.ceil(viewport.width * pixelRatio);
        canvas.height = Math.ceil(viewport.height * pixelRatio);

        const renderParameters = {
          canvas,
          canvasContext: context,
          viewport,
          transform: pixelRatio !== 1
            ? [pixelRatio, 0, 0, pixelRatio, 0, 0] as [number, number, number, number, number, number]
            : undefined,
        };

        renderTask = page.render(renderParameters);

        await renderTask.promise;

        if (cancelled) return;

        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

        setThumbnailUrl(dataUrl);
        setLoading(false);

        // Release canvas memory after creating the thumbnail.
        canvas.width = 0;
        canvas.height = 0;
      } catch (err) {
        if (cancelled) return;

        console.error('Error generating PDF thumbnail:', err);
        setError(true);
        setLoading(false);
      }
    };

    void generateThumbnail();

    return () => {
      cancelled = true;

      try {
        renderTask?.cancel();
      } catch {
        // Rendering may already have completed.
      }

      if (loadingTask) {
        void loadingTask.destroy().catch(() => {
          // Ignore cleanup errors when the component unmounts.
        });
      }
    };
  }, [fileUrl, width, height]);

  if (loading) {
    return (
      <div
        className={`bg-gray-100 animate-pulse flex items-center justify-center rounded-lg ${className}`}
        style={{ width, height }}
        aria-label="Loading document preview"
      >
        <FileText className="h-7 w-7 text-gray-400" />
      </div>
    );
  }

  if (error || !thumbnailUrl) {
    return (
      <div
        className={`bg-gray-100 border border-gray-200 flex flex-col items-center justify-center text-gray-500 rounded-lg ${className}`}
        style={{ width, height }}
      >
        <FileText className="h-8 w-8 mb-2" />
        <span className="text-xs">Preview unavailable</span>
      </div>
    );
  }

  return (
    <div
      className={`bg-gray-100 flex items-center justify-center overflow-hidden rounded-lg ${className}`}
      style={{ width, height }}
    >
      <img
        src={thumbnailUrl}
        alt={alt}
        className="block max-w-full max-h-full object-contain"
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}