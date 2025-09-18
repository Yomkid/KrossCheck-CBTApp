// components/ui/editorjs/ModernImageTool.tsx
import { useState } from 'react';
import ImageGalleryModal from './ImageGalleryModal';
import { useImageGallery } from '@/hooks/useImageGallery';
import { uploadService } from '@/lib/services/uploadService';

interface ModernImageToolProps {
  data?: { url: string };
  readOnly: boolean;
  onSave: (data: { url: string }) => void;
  orgId: string;
}

export default function ModernImageTool({ data, readOnly, onSave, orgId }: ModernImageToolProps) {
  const [imageUrl, setImageUrl] = useState(data?.url || '');
  const { isGalleryOpen, openGallery, closeGallery } = useImageGallery();

  const handleFileUpload = async (file: File) => {
    try {
      const result = await uploadService.uploadImage(file, orgId);
      setImageUrl(result.file.url);
      onSave({ url: result.file.url });
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleGallerySelect = (url: string) => {
    setImageUrl(url);
    onSave({ url });
  };

  if (readOnly) {
    return imageUrl ? (
      <img src={imageUrl} alt="" className="max-w-full max-h-80" />
    ) : null;
  }

  return (
    <div className="border rounded-lg p-4">
      {imageUrl ? (
        <div className="space-y-4">
          <img
            src={imageUrl}
            alt="Uploaded"
            className="max-w-full max-h-80 object-contain mx-auto"
          />
          <div className="flex gap-2 justify-center">
            <button
              onClick={() => document.getElementById('file-input')?.click()}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              Change Image
            </button>
            <button
              onClick={openGallery}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              Choose from Gallery
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8">
            <p className="text-gray-500 mb-4">No image selected</p>
            <div className="space-y-2">
              <button
                onClick={() => document.getElementById('file-input')?.click()}
                className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                Upload Image
              </button>
              <button
                onClick={openGallery}
                className="w-full px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Open Gallery
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        id="file-input"
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileUpload(file);
        }}
        className="hidden"
      />

      <ImageGalleryModal
        isOpen={isGalleryOpen}
        onClose={closeGallery}
        onSelect={handleGallerySelect}
        onUpload={handleFileUpload}
      />
    </div>
  );
}