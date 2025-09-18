'use client'

import { useState } from 'react'
import GalleryModal from './GalleryModal'
import { Image as ImageIcon } from 'lucide-react'

export default function Gallery() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-white shadow hover:bg-indigo-700"
      >
        <ImageIcon className="h-5 w-5" />
        Open Gallery
      </button>

      <GalleryModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
