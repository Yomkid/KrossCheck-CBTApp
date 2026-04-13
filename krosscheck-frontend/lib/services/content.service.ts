// lib/services/content.service.ts
import apiClient from '@/lib/api/client'

export interface Content {
    id: string;
    title: string;
    slug: string;
    description?: string;
    body: any;
    contentType: string;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    categoryId?: string;
    category?: any;
    featuredImage?: string;  // ✅ Add this
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    _count?: {
        lessons: number;
        versions: number;
    };
}

export const contentService = {
    // Create new content
    // lib/services/content.service.ts - Update create method

    async create(orgId: string, data: {
        title: string;
        slug: string;
        description?: string;
        body: any;
        contentType: string;
        featuredImage?: string;
        categoryId?: string;
        status?: string;
    }) {
        // Log what we're sending
        console.log('📤 Creating content:');
        console.log('  - Body type:', typeof data.body);
        console.log('  - Body is object:', typeof data.body === 'object');
        console.log('  - Body has blocks:', data.body?.blocks);
        console.log('  - Body preview:', JSON.stringify(data.body).substring(0, 200));

        const response = await apiClient.post(`/orgs/${orgId}/content`, data);

        console.log('📥 Response:', {
            status: response.status,
            hasBody: !!response.data.body,
            bodyType: typeof response.data.body
        });

        return response.data;
    },

    // Get all content with filters
    async getAll(orgId: string, filters?: {
        categoryId?: string;
        status?: string;
        search?: string;
        contentType?: string;
    }) {
        const response = await apiClient.get(`/orgs/${orgId}/content`, { params: filters });
        return response.data;
    },

    // Get content by ID
    async getById(orgId: string, id: string) {
        const response = await apiClient.get(`/orgs/${orgId}/content/${id}`);
        return response.data;
    },

    // Get content by slug (public)
    async getBySlug(orgId: string, slug: string) {
        const response = await apiClient.get(`/orgs/${orgId}/content/slug/${slug}`);
        return response.data;
    },

    // Update content
    async update(orgId: string, id: string, data: Partial<Content>) {
        const response = await apiClient.put(`/orgs/${orgId}/content/${id}`, data);
        return response.data;
    },

    // Delete content
    async delete(orgId: string, id: string) {
        const response = await apiClient.delete(`/orgs/${orgId}/content/${id}`);
        return response.data;
    },

    // Upload attachment
    async uploadAttachment(orgId: string, contentId: string, file: File) {
        const formData = new FormData();
        formData.append('file', file);

        const response = await apiClient.post(
            `/orgs/${orgId}/content/${contentId}/attachments`,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        return response.data;
    },

    // Get attachments
    async getAttachments(orgId: string, contentId: string) {
        const response = await apiClient.get(`/orgs/${orgId}/content/${contentId}/attachments`);
        return response.data;
    },

    // Delete attachment
    async deleteAttachment(orgId: string, contentId: string, attachmentId: string) {
        const response = await apiClient.delete(`/orgs/${orgId}/content/${contentId}/attachments/${attachmentId}`);
        return response.data;
    },

    // Get versions
    async getVersions(orgId: string, contentId: string) {
        const response = await apiClient.get(`/orgs/${orgId}/content/${contentId}/versions`);
        return response.data;
    },

    // Restore version
    async restoreVersion(orgId: string, contentId: string, version: number) {
        const response = await apiClient.post(`/orgs/${orgId}/content/${contentId}/restore/${version}`);
        return response.data;
    },


};