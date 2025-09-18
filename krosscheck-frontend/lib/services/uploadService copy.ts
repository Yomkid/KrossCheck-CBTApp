// services/uploadService.ts
import apiClient from '@/lib/api/client'

export interface UploadResponse {
  id: string
  filename: string
  url: string
  mimetype: string
  size: number
  createdAt: string
  orgId: string
  createdBy: string
}

function resolveOrgId(providedOrgId?: string): string | undefined {
  if (providedOrgId) return providedOrgId
  const orgData = localStorage.getItem('org_data')
  return orgData ? JSON.parse(orgData).id : undefined
}

export const uploadService = {
  /**
   * Upload a single file
   */
  async uploadFile(file: File, orgId?: string): Promise<UploadResponse> {
    if (!file) throw new Error("No file provided")

    const resolvedOrgId = resolveOrgId(orgId)
    const formData = new FormData()
    formData.append('file', file)
    if (resolvedOrgId) formData.append('orgId', resolvedOrgId)

    const response = await apiClient.post('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  /**
   * Upload multiple files
   */
  async uploadFiles(files: File[], orgId?: string): Promise<UploadResponse[]> {
    const resolvedOrgId = resolveOrgId(orgId)
    return Promise.all(files.map(file => this.uploadFile(file, resolvedOrgId)))
  },

  /**
   * List uploads for the active org
   */
  async listUploads(orgId?: string): Promise<UploadResponse[]> {
    const resolvedOrgId = resolveOrgId(orgId)
    const response = await apiClient.get('/uploads', {
      params: resolvedOrgId ? { orgId: resolvedOrgId } : {},
    })
    return response.data
  },

  /**
   * Delete an upload
   */
  async deleteUpload(uploadId: string, orgId?: string): Promise<{ success: boolean }> {
    const resolvedOrgId = resolveOrgId(orgId)
    const response = await apiClient.delete(`/uploads/${uploadId}`, {
      params: resolvedOrgId ? { orgId: resolvedOrgId } : {},
    })
    return response.data
  },

  /**
   * Upload a single image (EditorJS compatible)
   */
  async uploadImage(file: File, orgId?: string): Promise<{ success: 1; file: { url: string } }> {
    const uploaded = await this.uploadFile(file, orgId)
    return { success: 1, file: { url: uploaded.url } }
  },

  /**
   * Upload multiple images
   */
  async uploadImages(files: File[], orgId?: string): Promise<string[]> {
    const uploaded = await this.uploadFiles(files, orgId)
    return uploaded.map(f => f.url)
  },
}
