// components/editor/ImageGallery.tsx
import { useEffect, useState } from 'react';
import { uploadService } from '@/lib/services/uploadService';

interface ImageGalleryProps {
  orgId: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}

export default function ImageGallery({ orgId, onSelect, onClose }: ImageGalleryProps) {
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadImages();
  }, [orgId]);

  const loadImages = async () => {
    setLoading(true);
    setError(null);
    try {
      const uploads = await uploadService.listUploads(orgId);
      setImages(uploads);
    } catch (err) {
      setError('Failed to load images from gallery');
      console.error('Gallery error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl max-h-96 overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Choose from Gallery</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-xl"
          >
            ×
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
              />
              <p className="text-xs text-gray-600 truncate mt-1">
                {image.filename}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}