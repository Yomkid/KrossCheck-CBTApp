// components/editor/ImageGallery.tsx
import { useState, useEffect } from 'react';
import { uploadService, UploadListItem } from '@/lib/services/uploadService';

interface ImageGalleryProps {
  orgId: string;
  isOpen: boolean;
  onClose: () => void;
  onSelect: (imageUrl: string) => void;
}

export default function ImageGallery({ orgId, isOpen, onClose, onSelect }: ImageGalleryProps) {
  const [images, setImages] = useState<UploadListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && orgId) {
      loadImages();
    }
  }, [isOpen, orgId]);

  const loadImages = async () => {
    setLoading(true);
    setError(null);
    try {
      const uploads = await uploadService.listUploads(orgId);
      setImages(uploads);
    } catch (err) {
      setError('Failed to load images');
      console.error('Error loading images:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl max-h-96 overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Choose from Gallery</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        {loading && <div className="text-center py-4">Loading images...</div>}
        
        {error && (
          <div className="text-red-500 text-center py-4">
            {error}
          </div>
        )}

        {!loading && images.length === 0 && !error && (
          <div className="text-center py-4 text-gray-500">
            No images found in gallery
          </div>
        )}

        <div className="grid grid-cols-4 gap-4">
          {images.map((image) => (
            <div
              key={image.id}
              className="cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => onSelect(image.url)}
            >
              <img
                src={image.url}
                alt={image.filename}
                className="w-full h-24 object-cover rounded"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/placeholder-image.jpg';
                }}
              />
              <p className="text-xs text-gray-600 truncate mt-1">
                {image.filename}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}