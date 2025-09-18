'use client'

import * as React from 'react'
import { X, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { uploadService } from '@/lib/services/uploadService'
import { useAuth } from '@/contexts/AuthContext'

interface FileUploadProps {
  multiple?: boolean
  accept?: string
  value?: string | string[]        // single URL or array of URLs
  onUpload?: (url: string) => void
  onChange?: (urls: string[]) => void
  placeholder?: string
  maxSizeMB?: number
  className?: string
  orgId?: string                    // ✅ optional override
}

export function FileUpload({
  multiple = false,
  accept = 'image/*',
  value,
  onUpload,
  onChange,
  placeholder = "Drag & drop files here or click to select",
  maxSizeMB = 5,
  className,
  orgId: orgIdProp,
}: FileUploadProps) {
  const { org: activeOrg } = useAuth()
  const orgId = orgIdProp || activeOrg?.id   // ✅ prefer prop if passed

  const [files, setFiles] = React.useState<string[]>(
    Array.isArray(value) ? value : value ? [value] : []
  )
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string>('')

  // ✅ Reset when org changes
  React.useEffect(() => {
    setFiles(Array.isArray(value) ? value : value ? [value] : [])
    setError('')
    setLoading(false)
  }, [orgId, value])

  const handleFiles = async (selectedFiles: FileList | null) => {
    if (!selectedFiles) return
    if (!orgId) {
      setError("⚠️ No organization selected for upload")
      return
    }

    const validFiles: File[] = []
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]
      if (file.size / (1024 * 1024) > maxSizeMB) {
        setError(`File "${file.name}" exceeds ${maxSizeMB}MB limit.`)
        continue
      }
      validFiles.push(file)
    }

    if (validFiles.length === 0) return

    setLoading(true)
    try {
      const uploadedUrls: string[] = []

      for (const file of validFiles) {
        // Temporary preview
        const tempUrl = URL.createObjectURL(file)
        if (multiple) setFiles(prev => [...prev, tempUrl])
        else setFiles([tempUrl])

        try {
          const uploaded = await uploadService.uploadFile(file, orgId) // ✅ orgId included
          const finalUrl = uploaded.file.url
          uploadedUrls.push(finalUrl)

          if (!multiple && onUpload) onUpload(finalUrl)
        } catch (err) {
          console.error('❌ Upload failed:', err)
          setError(`Upload failed for ${file.name}`)
        }
      }

      if (multiple && onChange) {
        const newFiles = [...files, ...uploadedUrls]
        setFiles(newFiles)
        onChange(newFiles)
      }

      setError('')
    } finally {
      setLoading(false)
    }
  }

  const removeFile = (index: number) => {
    const updatedFiles = files.filter((_, i) => i !== index)
    setFiles(updatedFiles)
    onChange?.(updatedFiles)
    if (!multiple && onUpload) onUpload('')
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        className={cn(
          "border-2 border-dashed border-gray-300 rounded-md p-4 text-center cursor-pointer transition hover:border-gray-400",
          error && "border-red-500"
        )}
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => document.getElementById(`file-input-${orgIdProp || activeOrg?.id}`)?.click()}
      >
        <input
          id={`file-input-${orgIdProp || activeOrg?.id}`}
          type="file"
          multiple={multiple}
          accept={accept}
          className="hidden"
          onChange={e => handleFiles(e.target.files)}
        />
        <p className="text-gray-500">{placeholder}</p>
        {loading && (
          <p className="flex items-center justify-center text-blue-500 text-sm mt-1">
            <Loader2 className="animate-spin mr-2 h-4 w-4" /> Uploading...
          </p>
        )}
        {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
      </div>

      {/* Multi-file preview */}
      {multiple && files.length > 0 && (
        <div className="grid grid-cols-4 gap-2 mt-2">
          {files.map((url, idx) => (
            <div key={idx} className="relative border rounded-md p-1 flex flex-col items-center justify-center">
              <img src={url} alt={`file-${idx}`} className="w-full h-24 object-cover rounded-md" />
              <button
                type="button"
                className="absolute top-1 right-1 bg-white rounded-full p-1 hover:bg-gray-100"
                onClick={() => removeFile(idx)}
              >
                <X className="h-4 w-4 text-red-500" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Single file preview */}
      {!multiple && files.length > 0 && (
        <div className="relative border rounded-md p-1 flex items-center justify-center mt-2">
          <img src={files[0]} alt="uploaded" className="w-full h-32 object-cover rounded-md" />
          <button
            type="button"
            className="absolute top-1 right-1 bg-white rounded-full p-1 hover:bg-gray-100"
            onClick={() => removeFile(0)}
          >
            <X className="h-4 w-4 text-red-500" />
          </button>
        </div>
      )}
    </div>
  )
}
