'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Upload, Trash2, ZoomIn } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { uploadService, UploadListItem } from '@/lib/services/uploadService'
import { useAuth } from '@/contexts/AuthContext'
import { formatFileSize } from '@/lib/utils/format'
import { getFileIcon } from '@/lib/utils/fileIcons'

interface GalleryModalProps {
    isOpen: boolean
    onClose: () => void
}

interface UploadingFile {
    file: File
    progress: number
}

export default function GalleryModal({ isOpen, onClose }: GalleryModalProps) {
    const { org: activeOrg } = useAuth()
    const [uploads, setUploads] = useState<UploadListItem[]>([])
    const [loading, setLoading] = useState(false)
    const [preview, setPreview] = useState<string | null>(null)
    const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])
    const [filter, setFilter] = useState<'all' | 'images' | 'videos' | 'docs' | 'audio' | 'archives'>('all')

    // 🔄 Fetch org uploads
    useEffect(() => {
        if (isOpen && activeOrg) {
            setLoading(true)
            uploadService
                .listUploads(activeOrg.id)
                .then(setUploads)
                .finally(() => setLoading(false))
        }
    }, [isOpen, activeOrg])

    // 📤 Handle multi-upload
    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            if (!acceptedFiles.length || !activeOrg) return

            setUploadingFiles((prev) => [
                ...prev,
                ...acceptedFiles.map((f) => ({ file: f, progress: 0 })),
            ])

            await uploadService
                .uploadFiles(acceptedFiles, activeOrg.id, (file, percent) => {
                    setUploadingFiles((prev) =>
                        prev.map((uf) =>
                            uf.file === file ? { ...uf, progress: percent } : uf
                        )
                    )
                })
                .then((uploaded) => {
                    // convert UploadResponse[] → UploadListItem[]
                    const normalized: UploadListItem[] = uploaded.map((u) => ({
                        id: u.id,
                        orgId: u.orgId,
                        filename: u.filename,
                        url: u.file.url, // ✅ this is required in UploadListItem
                        mimetype: u.mimetype,
                        size: u.size,
                        createdBy: u.createdBy,
                        createdAt: u.createdAt,
                    }))

                    setUploads((prev) => [...normalized, ...prev])

                    setUploadingFiles((prev) =>
                        prev.filter(
                            (uf) => !normalized.find((u) => u.filename === uf.file.name)
                        )
                    )
                })

        },
        [activeOrg]
    )

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        multiple: true,
    })

    // ❌ Delete upload
    const handleDelete = async (id: string) => {
        if (!activeOrg) return
        await uploadService.deleteUpload(id, activeOrg.id)
        setUploads((prev) => prev.filter((u) => u.id !== id))
    }

    // 🖼 Check if file is an image
    const isImage = (mimetype?: string) => mimetype?.startsWith('image/')

    // 🔎 Filtering logic
    const filteredUploads = uploads.filter((u) => {
        if (filter === 'all') return true
        if (filter === 'images') return u.mimetype?.startsWith('image/')
        if (filter === 'videos') return u.mimetype?.startsWith('video/')
        if (filter === 'audio') return u.mimetype?.startsWith('audio/')
        if (filter === 'docs')
            return (
                u.mimetype?.includes('pdf') ||
                u.mimetype?.includes('msword') ||
                u.mimetype?.includes('officedocument')
            )
        if (filter === 'archives')
            return u.mimetype?.includes('zip') || u.mimetype?.includes('rar')
        return true
    })

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                >
                    {/* Main modal */}
                    <motion.div
                        className="relative flex h-[90vh] w-full max-w-6xl flex-col rounded-2xl bg-white shadow-2xl"
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 50, opacity: 0 }}
                    >
                        {/* Close button */}
                        <button
                            onClick={onClose}
                            className="absolute right-4 top-4 rounded-full p-2 hover:bg-gray-100"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        {/* Header */}
                        <div className="p-6 pb-2">
                            <h2 className="text-xl font-semibold text-gray-800">
                                {activeOrg?.name} Gallery
                            </h2>
                        </div>

                        {/* Upload zone */}
                        <div
                            {...getRootProps()}
                            className={`mx-6 mb-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-gray-500 transition ${isDragActive
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-600'
                                : 'border-gray-300 hover:bg-gray-50'
                                }`}
                        >
                            <input {...getInputProps()} />
                            <Upload className="mb-2 h-8 w-8" />
                            {isDragActive ? (
                                <p>Drop files here…</p>
                            ) : (
                                <p>Drag & drop images here, or click to select files</p>
                            )}
                        </div>

                        {/* Upload progress */}
                        {uploadingFiles.length > 0 && (
                            <div className="mx-6 mb-4 space-y-3">
                                {uploadingFiles.map((uf) => (
                                    <div key={uf.file.name}>
                                        <p className="text-sm text-gray-600">{uf.file.name}</p>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                                            <div
                                                className="h-full bg-indigo-600 transition-all"
                                                style={{ width: `${uf.progress}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Sticky Filter Bar */}
                        {/* Sticky Filter Bar */}
                        <div className="sticky top-0 z-10 mb-2 bg-white/70 backdrop-blur-md px-6 py-2 shadow-sm">
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { key: 'all', label: 'All' },
                                    { key: 'images', label: 'Images' },
                                    { key: 'videos', label: 'Videos' },
                                    { key: 'audio', label: 'Audio' },
                                    { key: 'docs', label: 'Docs' },
                                    { key: 'archives', label: 'Archives' },
                                ].map(({ key, label }) => (
                                    <button
                                        key={key}
                                        onClick={() => setFilter(key as any)}
                                        className={`rounded-full px-4 py-1 text-sm font-medium transition ${filter === key
                                            ? 'bg-indigo-600 text-white shadow'
                                            : 'bg-gray-100/70 text-gray-700 hover:bg-gray-200/80'
                                            }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>


                        {/* Content */}
                        <div className="flex-1 overflow-y-auto px-6 pb-6">
                            {loading ? (
                                <p className="text-center text-gray-500">Loading...</p>
                            ) : filteredUploads.length === 0 ? (
                                <p className="text-center text-gray-400">
                                    No files found for this filter.
                                </p>
                            ) : (
                                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                                    {filteredUploads.map((u) => (
                                        <div
                                            key={u.id}
                                            className="group relative overflow-hidden rounded-xl border bg-gray-50 shadow-sm hover:shadow-md"
                                        >
                                            {isImage(u.mimetype) ? (
                                                <img
                                                    src={u.url}
                                                    alt={u.filename}
                                                    className="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-110"
                                                    onClick={() => setPreview(u.url)}
                                                />
                                            ) : (
                                                <div className="flex h-40 flex-col items-center justify-center gap-2 bg-gray-100">
                                                    {(() => {
                                                        const { icon: Icon, color } = getFileIcon(
                                                            u.mimetype
                                                        )
                                                        return <Icon className={`h-10 w-10 ${color}`} />
                                                    })()}
                                                    <span className="text-xs text-gray-500">
                                                        {u.mimetype?.split('/')[1]}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Overlay buttons */}
                                            <div className="absolute inset-0 flex items-center justify-center gap-3 bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                                                {isImage(u.mimetype) && (
                                                    <button
                                                        onClick={() => setPreview(u.url)}
                                                        className="rounded-full bg-white/90 p-2 text-gray-700 shadow hover:bg-white"
                                                    >
                                                        <ZoomIn className="h-4 w-4" />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDelete(u.id)}
                                                    className="rounded-full bg-white/90 p-2 text-red-600 shadow hover:bg-white"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>

                                            {/* File info footer */}
                                            <div className="flex items-center justify-between border-t bg-white px-3 py-2 text-xs text-gray-600">
                                                <span className="truncate max-w-[70%]">
                                                    {u.filename}
                                                </span>
                                                <span>{formatFileSize(u.size)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.div>

                    {/* Preview modal */}
                    <AnimatePresence>
                        {preview && (
                            <motion.div
                                className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                            >
                                <img
                                    src={preview}
                                    alt="Preview"
                                    className="max-h-[90vh] max-w-[90vw] rounded-xl shadow-lg"
                                />
                                <button
                                    onClick={() => setPreview(null)}
                                    className="absolute right-6 top-6 rounded-full bg-white/90 p-2 shadow hover:bg-white"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
