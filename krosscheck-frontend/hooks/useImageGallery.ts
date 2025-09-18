// hooks/useImageGallery.ts
import { useState } from 'react';

export function useImageGallery() {
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  const openGallery = () => setIsGalleryOpen(true);
  const closeGallery = () => setIsGalleryOpen(false);

  return {
    isGalleryOpen,
    openGallery,
    closeGallery,
  };
}