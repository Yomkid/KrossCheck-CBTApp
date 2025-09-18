// services/uploadService.ts
import apiClient from '@/lib/api/client' // Use the shared client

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

export interface UploadListItem {
  id: string
  orgId?: string
  filename: string
  url: string
  mimetype?: string
  size?: number
  createdBy?: string
  createdAt?: string
}

/**
 * Resolve absolute file URL for frontend display
 */
// uploadService.ts - SIMPLIFY resolveFileUrl
export function resolveFileUrl(path: string): string {
  if (!path) return '';

  // If it's already an absolute URL, return as-is
  if (path.startsWith('http')) return path;

  // If it's a relative path starting with /files, make it absolute
  if (path.startsWith('/files/')) {
    const baseURL = apiClient.defaults.baseURL || 'http://localhost:5000';
    const cleanBase = baseURL.replace(/\/+$/, '');
    return `${cleanBase}${path}`;
  }

  // For any other relative paths, assume they're files
  const baseURL = apiClient.defaults.baseURL || 'http://localhost:5000';
  const cleanBase = baseURL.replace(/\/+$/, '');
  return `${cleanBase}/files/${path.replace(/^\/+/, '')}`;
}

export const uploadService = {
  /**
   * Upload a single file
   */
  async uploadFile(
    file: File,
    orgId: string,
    onProgress?: (file: File, percent: number) => void
  ): Promise<UploadResponse> {
    if (!file) throw new Error("No file provided")
    if (!orgId) throw new Error("orgId is required")

    const formData = new FormData()
    formData.append("file", file)
    formData.append("orgId", orgId)

    const response = await apiClient.post("/uploads", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          const percent = Math.round((event.loaded * 100) / event.total)
          onProgress(file, percent)
        }
      },
    })

    const data = response.data
    if (!data?.file?.url) throw new Error("Upload failed: no URL in response")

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

  async uploadFiles(
    files: File[],
    orgId: string,
    onProgress?: (file: File, percent: number) => void
  ): Promise<UploadResponse[]> {
    if (!orgId) throw new Error("orgId is required")
    return Promise.all(files.map(file => this.uploadFile(file, orgId, onProgress)))
  },

  /**
   * List uploads for an org - FIXED ENDPOINT
   */
  async listUploads(orgId: string): Promise<UploadListItem[]> {
    if (!orgId) throw new Error('orgId is required')

    // ✅ Call the correct endpoint: /uploads (not /files)
    const response = await apiClient.get('/uploads', { params: { orgId } })
    const data = Array.isArray(response.data) ? response.data : []

    return data.map((u: any) => ({
      id: u.id,
      orgId: u.orgId,
      filename: u.filename,
      url: resolveFileUrl(u.url || u.file?.url || ''),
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