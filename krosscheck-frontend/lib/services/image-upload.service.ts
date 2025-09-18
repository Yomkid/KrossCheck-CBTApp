// services/uploadService.ts
import apiClient from '@/lib/api/client';

export interface UploadResponse {
  id: string;
  filename: string;
  url: string;
  mimetype?: string;
  size?: number;
  createdAt?: string;
  orgId?: string;
  createdBy?: string;
}

export const uploadService = {
  /** Upload a single file */
  async uploadFile(file: File): Promise<UploadResponse> {
    if (!file) throw new Error("No file provided");

    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient.post("/uploads", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    // Response could be from EditorJS OR FileUpload
    const data = response.data;

    return {
      id: data.id,
      filename: data.filename,
      url: data.file?.url || data.url, // ✅ Works for both
      mimetype: data.mimetype,
      size: data.size,
      createdAt: data.createdAt,
      orgId: data.orgId,
      createdBy: data.createdBy,
    };
  },

  /** Upload multiple files */
  async uploadFiles(files: File[]): Promise<UploadResponse[]> {
    return Promise.all(files.map((file) => this.uploadFile(file)));
  },

  /** List all uploads for the authenticated user’s org */
  async listUploads(): Promise<UploadResponse[]> {
    const response = await apiClient.get("/uploads");
    return response.data;
  },

  /** Delete an upload by ID */
  async deleteUpload(uploadId: string): Promise<{ success: boolean }> {
    const response = await apiClient.delete(`/uploads/${uploadId}`);
    return response.data;
  },

  /** Upload a single image and return only its URL (for editors, forms, etc.) */
  async uploadImage(file: File): Promise<string> {
    const uploaded = await this.uploadFile(file);
    return uploaded.url;
  },

  /** Upload multiple images and return only their URLs */
  async uploadImages(files: File[]): Promise<string[]> {
    const uploaded = await this.uploadFiles(files);
    return uploaded.map((f) => f.url);
  },
};
