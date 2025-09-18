// components/ui/GalleryModal.tsx
import React, { useEffect, useState } from 'react'
import { uploadService } from '@/lib/services/uploadService'
import { useAuth } from '@/contexts/AuthContext'
import { resolveFileUrl } from '@/lib/services/uploadService'

interface GalleryModalProps {
  onSelect: (url: string) => void
  onClose: () => void
}

interface UploadItem {
  id: string
  filename: string
  url: string
}

export const GalleryModal: React.FC<GalleryModalProps> = ({
  onSelect,
  onClose,
}) => {
  const { org: activeOrg } = useAuth()
  const [images, setImages] = useState<UploadItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!activeOrg?.id) {
      setError('No organization selected')
      setLoading(false)
      return
    }

    const fetchImages = async () => {
      try {
        setLoading(true)
        const uploads = await uploadService.listUploads(activeOrg.id)
        setImages(uploads)
      } catch (err: any) {
        console.error('Failed to fetch images', err)
        setError('Failed to load images')
      } finally {
        setLoading(false)
      }
    }

    fetchImages()
  }, [activeOrg?.id])

  return (
    <div
      className="gallery-modal-backdrop"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
      }}
      onClick={onClose}
    >
      <div
        className="gallery-modal-container"
        style={{
          background: '#fff',
          borderRadius: '8px',
          padding: '20px',
          maxWidth: '600px',
          maxHeight: '400px',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, 120px)',
          gap: '10px',
        }}
        onClick={(e) => e.stopPropagation()} // prevent closing modal when clicking inside
      >
        {loading && <div>Loading images...</div>}
        {error && <div style={{ color: 'red' }}>{error}</div>}
        {!loading &&
          !error &&
          images.map((img) => (
            <img
              key={img.id}
              src={resolveFileUrl(img.url)}
              alt={img.filename}
              style={{ width: '100%', cursor: 'pointer' }}
              onClick={() => onSelect(img.url)}
            />
          ))}
        {!loading && !error && images.length === 0 && (
          <div>No images found</div>
        )}
      </div>
    </div>
  )
}
