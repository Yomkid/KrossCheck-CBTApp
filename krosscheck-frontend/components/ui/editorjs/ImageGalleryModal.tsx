// components/editor/ImageGalleryModal.tsx
import { useState, useEffect } from 'react';
import { X, Upload, ImageIcon, Loader2 } from 'lucide-react';
import { uploadService, UploadListItem } from '@/lib/services/uploadService';
import { useAuth } from '@/contexts/AuthContext'

interface ImageGalleryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (imageUrl: string) => void;
    onUpload?: (file: File) => Promise<void>;
}

export default function ImageGalleryModal({
    isOpen,
    onClose,
    onSelect,
    onUpload
}: ImageGalleryModalProps) {
    const [images, setImages] = useState<UploadListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedTab, setSelectedTab] = useState<'gallery' | 'upload'>('gallery');
    const [dragOver, setDragOver] = useState(false);

    const { org: activeOrg } = useAuth()

    useEffect(() => {
        if (isOpen && activeOrg?.id) {
            loadImages();
        }
    }, [isOpen, activeOrg?.id]);

    const loadImages = async () => {
        if (!activeOrg?.id) return;

        setLoading(true);
        setError(null);
        try {
            const uploads = await uploadService.listUploads(activeOrg.id);
            setImages(uploads);
        } catch (err) {
            setError('Failed to load images');
            console.error('Gallery error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (file: File) => {
        if (!activeOrg?.id || !file) return;

        setUploading(true);
        setError(null);
        try {
            if (onUpload) {
                await onUpload(file);
            } else {
                // Default upload behavior
                await uploadService.uploadImage(file, activeOrg.id);
            }
            await loadImages(); // Reload images after upload
            setSelectedTab('gallery');
        } catch (err) {
            setError('Upload failed. Please try again.');
            console.error('Upload error:', err);
        } finally {
            setUploading(false);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);

        const files = Array.from(e.dataTransfer.files);
        const imageFile = files.find(file => file.type.startsWith('image/'));

        if (imageFile) {
            handleFileUpload(imageFile);
        }
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleFileUpload(file);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                        <ImageIcon className="w-6 h-6 text-blue-600" />
                        <h2 className="text-xl font-semibold text-gray-900">Image Gallery</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="border-b border-gray-200">
                    <div className="flex space-x-1 px-6">
                        <button
                            onClick={() => setSelectedTab('gallery')}
                            className={`px-4 py-3 font-medium text-sm rounded-t-lg transition-colors ${selectedTab === 'gallery'
                                    ? 'text-blue-600 bg-blue-50 border-b-2 border-blue-600'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            Gallery
                        </button>
                        <button
                            onClick={() => setSelectedTab('upload')}
                            className={`px-4 py-3 font-medium text-sm rounded-t-lg transition-colors ${selectedTab === 'upload'
                                    ? 'text-blue-600 bg-blue-50 border-b-2 border-blue-600'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            Upload New
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden">
                    {selectedTab === 'gallery' ? (
                        <div className="p-6 h-full flex flex-col">
                            {/* Gallery Header */}
                            <div className="flex items-center justify-between mb-6">
                                <p className="text-sm text-gray-600">
                                    {images.length} image{images.length !== 1 ? 's' : ''} available
                                </p>
                                <button
                                    onClick={loadImages}
                                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                                >
                                    Refresh
                                </button>
                            </div>

                            {/* Gallery Content */}
                            <div className="flex-1 overflow-y-auto">
                                {loading ? (
                                    <div className="flex items-center justify-center h-48">
                                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                        <span className="ml-2 text-gray-600">Loading images...</span>
                                    </div>
                                ) : error ? (
                                    <div className="text-center py-12">
                                        <div className="text-red-600 mb-2">{error}</div>
                                        <button
                                            onClick={loadImages}
                                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                                        >
                                            Try again
                                        </button>
                                    </div>
                                ) : images.length === 0 ? (
                                    <div className="text-center py-12">
                                        <ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500 mb-2">No images found</p>
                                        <p className="text-sm text-gray-400">
                                            Upload your first image to get started
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                                        {images.map((image) => (
                                            <div
                                                key={image.id}
                                                className="group cursor-pointer rounded-lg overflow-hidden border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-200"
                                                onClick={() => onSelect(image.url)}
                                            >
                                                <div className="aspect-square bg-gray-100 relative">
                                                    <img
                                                        src={image.url}
                                                        alt={image.filename}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            (e.target as HTMLImageElement).src = '/placeholder-image.png';
                                                        }}
                                                    />
                                                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-opacity" />
                                                </div>
                                                <div className="p-3">
                                                    <p className="text-xs font-medium text-gray-900 truncate mb-1">
                                                        {image.filename}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {image.size ? Math.round(image.size / 1024) : 'N/A'} KB
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="p-6">
                            {/* Upload Section */}
                            <div
                                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors ${dragOver
                                        ? 'border-blue-400 bg-blue-50'
                                        : 'border-gray-300 hover:border-gray-400'
                                    }`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <div className="max-w-md mx-auto">
                                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        Drop your image here
                                    </h3>
                                    <p className="text-sm text-gray-500 mb-4">
                                        or click to browse your files
                                    </p>

                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileInput}
                                        className="hidden"
                                        id="gallery-upload"
                                    />

                                    <label
                                        htmlFor="gallery-upload"
                                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
                                    >
                                        {uploading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Uploading...
                                            </>
                                        ) : (
                                            <>
                                                <Upload className="w-4 h-4 mr-2" />
                                                Browse Files
                                            </>
                                        )}
                                    </label>

                                    <p className="text-xs text-gray-400 mt-3">
                                        PNG, JPG, GIF up to 10MB
                                    </p>
                                </div>
                            </div>

                            {error && (
                                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <p className="text-sm text-red-600">{error}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-200 bg-gray-50">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                            Organization: {activeOrg?.name || 'No organization selected'}
                        </p>
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}