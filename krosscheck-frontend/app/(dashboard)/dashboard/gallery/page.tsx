'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Upload, Trash2, ZoomIn, Search, Filter, Grid, List, Download } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { uploadService, UploadListItem } from '@/lib/services/uploadService'
import { useAuth } from '@/contexts/AuthContext'
import { formatFileSize, formatDate } from '@/lib/utils/format'
import { getFileIcon } from '@/lib/utils/fileIcons'

interface UploadingFile {
    file: File
    progress: number
}

type ViewMode = 'grid' | 'list'
type FilterType = 'all' | 'images' | 'videos' | 'docs' | 'audio' | 'archives'

export default function GalleryPage() {
    const { org: activeOrg } = useAuth()
    const [uploads, setUploads] = useState<UploadListItem[]>([])
    const [loading, setLoading] = useState(true)
    const [preview, setPreview] = useState<string | null>(null)
    const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])
    const [filter, setFilter] = useState<FilterType>('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [viewMode, setViewMode] = useState<ViewMode>('grid')
    const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())

    // 🔄 Fetch org uploads
    useEffect(() => {
        if (activeOrg) {
            setLoading(true)
            uploadService
                .listUploads(activeOrg.id)
                .then(setUploads)
                .finally(() => setLoading(false))
        }
    }, [activeOrg])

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
                    const normalized: UploadListItem[] = uploaded.map((u) => ({
                        id: u.id,
                        orgId: u.orgId,
                        filename: u.filename,
                        url: u.file.url,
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
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
            'video/*': ['.mp4', '.mov', '.avi'],
            'audio/*': ['.mp3', '.wav', '.ogg'],
            'application/*': ['.pdf', '.doc', '.docx', '.zip', '.rar']
        },
        multiple: true,
    })

    // ❌ Delete upload
    const handleDelete = async (id: string) => {
        if (!activeOrg) return
        await uploadService.deleteUpload(id, activeOrg.id)
        setUploads((prev) => prev.filter((u) => u.id !== id))
        setSelectedItems(prev => {
            const newSet = new Set(prev)
            newSet.delete(id)
            return newSet
        })
    }

    // ❌ Delete multiple
    const handleDeleteMultiple = async () => {
        if (!activeOrg || selectedItems.size === 0) return
        const promises = Array.from(selectedItems).map(id => 
            uploadService.deleteUpload(id, activeOrg.id)
        )
        await Promise.all(promises)
        setUploads(prev => prev.filter(u => !selectedItems.has(u.id)))
        setSelectedItems(new Set())
    }

    // 🖼 Check if file is an image
    const isImage = (mimetype?: string) => mimetype?.startsWith('image/')

    // 🔍 Filtering and search logic
    const filteredUploads = uploads.filter((u) => {
        // Filter by type
        let typeMatch = true
        if (filter === 'images') typeMatch = u.mimetype?.startsWith('image/') || false
        if (filter === 'videos') typeMatch = u.mimetype?.startsWith('video/') || false
        if (filter === 'audio') typeMatch = u.mimetype?.startsWith('audio/') || false
        if (filter === 'docs') typeMatch = 
            u.mimetype?.includes('pdf') ||
            u.mimetype?.includes('msword') ||
            u.mimetype?.includes('officedocument') || false
        if (filter === 'archives') typeMatch = 
            u.mimetype?.includes('zip') || 
            u.mimetype?.includes('rar') || false

        // Search filter
        const searchMatch = u.filename.toLowerCase().includes(searchQuery.toLowerCase())

        return typeMatch && searchMatch
    })

    // 🎯 Selection handlers
    const toggleSelection = (id: string) => {
        setSelectedItems(prev => {
            const newSet = new Set(prev)
            if (newSet.has(id)) {
                newSet.delete(id)
            } else {
                newSet.add(id)
            }
            return newSet
        })
    }

    const selectAll = () => {
        if (selectedItems.size === filteredUploads.length) {
            setSelectedItems(new Set())
        } else {
            setSelectedItems(new Set(filteredUploads.map(u => u.id)))
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Media Gallery</h1>
                        <p className="mt-2 text-gray-600">
                            {activeOrg?.name ? `${activeOrg.name}'s shared files` : 'Your shared files'}
                        </p>
                    </div>
                    
                    {/* Upload Zone */}
                    <div
                        {...getRootProps()}
                        className={`mt-4 sm:mt-0 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-4 transition-all duration-300 ${
                            isDragActive
                                ? 'border-indigo-500 bg-indigo-50 scale-105 shadow-lg'
                                : 'border-gray-300 hover:border-indigo-400 hover:bg-white hover:shadow-md'
                        }`}
                    >
                        <input {...getInputProps()} />
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100">
                            <Upload className="h-6 w-6 text-indigo-600" />
                        </div>
                        <div>
                            <p className="font-medium text-gray-900">Upload files</p>
                            <p className="text-sm text-gray-500">Drag & drop or click to browse</p>
                        </div>
                    </div>
                </div>

                {/* Upload progress */}
                {uploadingFiles.length > 0 && (
                    <motion.div 
                        className="mt-6 space-y-3 rounded-2xl bg-white p-4 shadow-sm"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <h3 className="font-medium text-gray-900">Uploading files...</h3>
                        {uploadingFiles.map((uf) => (
                            <div key={uf.file.name} className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
                                    {getFileIcon(uf.file.type).Icon({ className: `h-4 w-4 ${getFileIcon(uf.file.type).color}` })}
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-gray-700">{uf.file.name}</p>
                                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                                        <motion.div
                                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-600"
                                            initial={{ width: 0 }}
                                            animate={{ width: `${uf.progress}%` }}
                                            transition={{ duration: 0.3 }}
                                        />
                                    </div>
                                </div>
                                <span className="text-sm text-gray-500">{uf.progress}%</span>
                            </div>
                        ))}
                    </motion.div>
                )}
            </div>

            {/* Controls Bar */}
            <div className="mb-6 rounded-2xl bg-white/80 backdrop-blur-sm p-4 shadow-sm">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    {/* Search and Filters */}
                    <div className="flex flex-col sm:flex-row gap-4 flex-1">
                        {/* Search */}
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search files..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>

                        {/* Filter Buttons */}
                        <div className="flex flex-wrap gap-2">
                            {[
                                { key: 'all', label: 'All Files' },
                                { key: 'images', label: 'Images' },
                                { key: 'videos', label: 'Videos' },
                                { key: 'audio', label: 'Audio' },
                                { key: 'docs', label: 'Documents' },
                                { key: 'archives', label: 'Archives' },
                            ].map(({ key, label }) => (
                                <button
                                    key={key}
                                    onClick={() => setFilter(key as FilterType)}
                                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                                        filter === key
                                            ? 'bg-indigo-600 text-white shadow-md'
                                            : 'bg-white text-gray-700 shadow-sm hover:shadow-md'
                                    }`}
                                >
                                    <Filter className="h-3 w-3" />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* View Controls */}
                    <div className="flex items-center gap-4">
                        {/* Selection Info */}
                        {selectedItems.size > 0 && (
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-gray-600">
                                    {selectedItems.size} selected
                                </span>
                                <button
                                    onClick={handleDeleteMultiple}
                                    className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition-all hover:bg-red-100"
                                >
                                    <Trash2 className="h-4 w-4" />
                                    Delete
                                </button>
                            </div>
                        )}

                        {/* View Toggle */}
                        <div className="flex rounded-xl bg-gray-100 p-1">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`rounded-lg p-2 transition-all ${
                                    viewMode === 'grid'
                                        ? 'bg-white text-indigo-600 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                }`}
                            >
                                <Grid className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`rounded-lg p-2 transition-all ${
                                    viewMode === 'list'
                                        ? 'bg-white text-indigo-600 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                }`}
                            >
                                <List className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="rounded-2xl bg-white/50 backdrop-blur-sm p-6 shadow-sm">
                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
                            <p className="text-gray-500">Loading your files...</p>
                        </div>
                    </div>
                ) : filteredUploads.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="rounded-full bg-gray-100 p-4">
                            <Upload className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="mt-4 text-lg font-medium text-gray-900">No files found</h3>
                        <p className="mt-2 text-gray-500 max-w-md">
                            {searchQuery || filter !== 'all' 
                                ? 'Try adjusting your search or filter to find what you\'re looking for.'
                                : 'Get started by uploading your first file to the gallery.'
                            }
                        </p>
                    </div>
                ) : viewMode === 'grid' ? (
                    // Grid View
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
                        {filteredUploads.map((u) => (
                            <motion.div
                                key={u.id}
                                className="group relative overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 hover:shadow-lg"
                                whileHover={{ y: -2 }}
                                layout
                            >
                                {/* Selection Checkbox */}
                                <div className="absolute left-3 top-3 z-20">
                                    <input
                                        type="checkbox"
                                        checked={selectedItems.has(u.id)}
                                        onChange={() => toggleSelection(u.id)}
                                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                </div>

                                {isImage(u.mimetype) ? (
                                    <div className="aspect-square overflow-hidden">
                                        <img
                                            src={u.url}
                                            alt={u.filename}
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                                            onClick={() => setPreview(u.url)}
                                        />
                                    </div>
                                ) : (
                                    <div 
                                        className="aspect-square flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-gray-50 to-gray-100"
                                        onClick={() => toggleSelection(u.id)}
                                    >
                                        {(() => {
                                            const { Icon, color } = getFileIcon(u.mimetype)
                                            return <Icon className={`h-12 w-12 ${color}`} />
                                        })()}
                                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                            {u.mimetype?.split('/')[1] || 'file'}
                                        </span>
                                    </div>
                                )}

                                {/* Overlay buttons */}
                                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/40 opacity-0 transition-all duration-300 group-hover:opacity-100">
                                    {isImage(u.mimetype) && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                setPreview(u.url)
                                            }}
                                            className="rounded-full bg-white/90 p-3 text-gray-700 shadow-lg transition-all hover:scale-110 hover:bg-white"
                                        >
                                            <ZoomIn className="h-4 w-4" />
                                        </button>
                                    )}
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            handleDelete(u.id)
                                        }}
                                        className="rounded-full bg-white/90 p-3 text-red-600 shadow-lg transition-all hover:scale-110 hover:bg-white"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                    <a
                                        href={u.url}
                                        download={u.filename}
                                        onClick={(e) => e.stopPropagation()}
                                        className="rounded-full bg-white/90 p-3 text-gray-700 shadow-lg transition-all hover:scale-110 hover:bg-white"
                                    >
                                        <Download className="h-4 w-4" />
                                    </a>
                                </div>

                                {/* File info footer */}
                                <div className="p-4">
                                    <p className="truncate text-sm font-medium text-gray-900">
                                        {u.filename}
                                    </p>
                                    <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                                        <span>{formatFileSize(u.size)}</span>
                                        <span>{formatDate(u.createdAt)}</span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    // List View
                    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-4 text-left">
                                        <input
                                            type="checkbox"
                                            checked={selectedItems.size === filteredUploads.length && filteredUploads.length > 0}
                                            onChange={selectAll}
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                    </th>
                                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Name</th>
                                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Type</th>
                                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Size</th>
                                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Date</th>
                                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {filteredUploads.map((u) => (
                                    <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <input
                                                type="checkbox"
                                                checked={selectedItems.has(u.id)}
                                                onChange={() => toggleSelection(u.id)}
                                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                            />
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
                                                    {(() => {
                                                        const { Icon, color } = getFileIcon(u.mimetype)
                                                        return <Icon className={`h-5 w-5 ${color}`} />
                                                    })()}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">{u.filename}</p>
                                                    {isImage(u.mimetype) && (
                                                        <button
                                                            onClick={() => setPreview(u.url)}
                                                            className="text-sm text-indigo-600 hover:text-indigo-500"
                                                        >
                                                            Preview
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500 capitalize">
                                            {u.mimetype?.split('/')[1] || 'file'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {formatFileSize(u.size)}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {formatDate(u.createdAt)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <a
                                                    href={u.url}
                                                    download={u.filename}
                                                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                                                >
                                                    <Download className="h-4 w-4" />
                                                </a>
                                                <button
                                                    onClick={() => handleDelete(u.id)}
                                                    className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Preview Modal */}
            <AnimatePresence>
                {preview && (
                    <motion.div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.img
                            src={preview}
                            alt="Preview"
                            className="max-h-[90vh] max-w-[90vw] rounded-2xl shadow-2xl"
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                        />
                        <button
                            onClick={() => setPreview(null)}
                            className="absolute right-6 top-6 rounded-2xl bg-white/10 p-3 text-white backdrop-blur-sm transition-all hover:bg-white/20"
                        >
                            <X className="h-6 w-6" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}