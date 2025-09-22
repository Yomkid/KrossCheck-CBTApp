// services/uploadService.ts
import apiClient from '@/lib/api/client'

export interface UploadResponse {
  id: string
  filename: string
  file: {
    url: string
  }
  mimetype: string
  size: number
  createdAt: string
  orgId: string
  createdBy: string
}



/**
 * Item returned by GET /uploads (your backend list shape)
 * Example from Postman:
 * { id, orgId, filename, url: "/uploads/...", mimetype, size, createdBy, createdAt }
 */
export interface UploadListItem {
  id: string
  orgId?: string
  filename: string
  url: string           // absolute URL for frontend use (we normalize)
  mimetype?: string
  size?: number
  createdBy?: string
  createdAt?: string
}

// ✅ Normalize API_BASE_URL (strip trailing slash, then add /api)
// services/uploadService.ts
const rawBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
// ❌ don’t add `/api` here
const API_BASE_URL = rawBase.replace(/\/+$/, '')

// ✅ FILES_BASE_URL is just the root
const FILES_BASE_URL = API_BASE_URL


/**
 * Resolve absolute file URL for frontend display
 */
export function resolveFileUrl(path: string): string {
  if (!path) return ''
  if (path.startsWith('http')) return path

  // ensure no double slashes
  const base = FILES_BASE_URL.replace(/\/+$/, '') // remove trailing slashes
  const cleanPath = path.replace(/^\/+/, '')      // remove leading slashes

  return `${base}/${cleanPath}`
}

export const uploadService = {
  /**
   * Upload a single file
   */
  async uploadFile(file: File, orgId: string): Promise<UploadResponse> {
    if (!file) throw new Error("No file provided")
    if (!orgId) throw new Error("orgId is required")

    const formData = new FormData()
    formData.append("file", file)
    formData.append("orgId", orgId)

    const response = await apiClient.post("/uploads", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })

    const data = response.data
    if (!data?.file?.url) throw new Error("Upload failed: no URL in response")

    // Normalize into UploadResponse
    return {
      id: data.id,
      filename: data.filename,
      file: { url: resolveFileUrl(data.file.url) },
      mimetype: data.mimetype,
      size: data.size,
      createdAt: data.createdAt,
      orgId: data.orgId,
      createdBy: data.createdBy,
    }
  },

  async uploadFiles(files: File[], orgId: string): Promise<UploadResponse[]> {
    if (!orgId) throw new Error("orgId is required")
    return Promise.all(files.map(file => this.uploadFile(file, orgId)))
  },

  /**
    * List uploads for an org (GET /uploads?orgId=...)
    * Returns UploadListItem[] with absolute urls (normalized)
    */
  async listUploads(orgId: string): Promise<UploadListItem[]> {
    if (!orgId) throw new Error('orgId is required')

    const response = await apiClient.get('/uploads', { params: { orgId } })
    const data = Array.isArray(response.data) ? response.data : []
    console.log("📸 listUploads raw response:", response.data)


    return data.map((u: any) => ({
      id: u.id,
      orgId: u.orgId,
      filename: u.filename,
      url: resolveFileUrl(u.url || u.file?.url || ''), // normalize
      mimetype: u.mimetype,
      size: u.size,
      createdBy: u.createdBy,
      createdAt: u.createdAt,
    }))
  },

  async deleteUpload(uploadId: string, orgId: string): Promise<{ success: boolean }> {
    if (!orgId) throw new Error("orgId is required")
    const response = await apiClient.delete(`/uploads/${uploadId}`, {
      params: { orgId },
    })
    return response.data
  },

  async uploadImage(file: File, orgId: string): Promise<{ success: 1; file: { url: string } }> {
    const uploaded = await this.uploadFile(file, orgId)
    return { success: 1, file: { url: uploaded.file.url } }
  },

  async uploadImages(files: File[], orgId: string): Promise<string[]> {
    const uploaded = await this.uploadFiles(files, orgId)
    return uploaded.map(f => f.file.url)
  },
}
