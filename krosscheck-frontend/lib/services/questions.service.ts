// lib/services/questions.service.ts
import apiClient from '@/lib/api/client';

export interface Question {
  id: string;
  text: string;
  type: string;
  options?: Record<string, string>;
  correctAnswer?: string | string[];
  explanation?: string;
  difficulty?: string;
  tags: string[];
  updatedAt?: string;  // Add this to base interface
  createdAt?: string;
}

export const questionsService = {
  // 📌 List
  // list(orgId: string, query: any) {
  //   return apiClient
  //     .get(`/orgs/${orgId}/questions`, { params: query })
  //     .then((res) => res.data);
  // },

  // ✅ UPDATED: orgId is now optional
  async list(orgId?: string, query: any = {}): Promise<{ items: Question[]; total: number }> {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/questions`, { params: query });
      return res.data;
    } else {
      // For public questions listing, you might want to implement this later
      throw new Error('Public questions listing not implemented');
    }
  },

  // // Update the list method to handle the response format
  // list(orgId: string, query: any) {
  //   return apiClient
  //     .get(`/orgs/${orgId}/questions`, { params: query })
  //     .then((res) => {
  //       // Handle the response format with items array
  //       if (res.data && Array.isArray(res.data.items)) {
  //         return res.data.items;
  //       }
  //       // Fallback to direct array or other formats
  //       if (Array.isArray(res.data)) {
  //         return res.data;
  //       }
  //       return [];
  //     });
  // },

  // 📌 Get one
  // getOne(orgId: string, id: string) {
  //   return apiClient
  //     .get(`/orgs/${orgId}/questions/${id}`)
  //     .then((res) => res.data);
  // },

  // In questions.service.ts - ensure you have:
  // async getOne(questionId: string, orgId?: string) {
  //   if (orgId) {
  //     return apiClient.get(`/orgs/${orgId}/questions/${questionId}`).then((res) => res.data);
  //   } else {
  //     return apiClient.get(`/questions/${questionId}`);
  //   }
  // },



  // ✅ UPDATED: orgId is now optional
  async getOne(questionId: string, orgId?: string): Promise<Question> {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/questions/${questionId}`);
      return res.data;
    } else {
      const res = await apiClient.get(`/questions/${questionId}`);
      return res.data;
    }
  },



  // 📌 Create
  create(orgId: string, dto: any) {
    return apiClient
      .post(`/orgs/${orgId}/questions`, dto)
      .then((res) => res.data);
  },

  // 📌 Update
  update(orgId: string, id: string, dto: any) {
    return apiClient
      .patch(`/orgs/${orgId}/questions/${id}`, dto)
      .then((res) => res.data);
  },

  // 📌 Delete
  remove(orgId: string, id: string) {
    return apiClient
      .delete(`/orgs/${orgId}/questions/${id}`)
      .then((res) => res.data);
  },

  // 📌 Bulk upload (JSON)
  bulkUpload(orgId: string, questions: any[]) {
    return apiClient
      .post(`/orgs/${orgId}/questions/bulk`, { questions })
      .then((res) => res.data);
  },

  // 📌 Bulk upload (CSV/XLSX file)
  bulkUploadFile(orgId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return apiClient
      .post(`/orgs/${orgId}/questions/bulk/file`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },

  // 📌 Bulk upload (ZIP file)
  bulkUploadZip(orgId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return apiClient
      .post(`/orgs/${orgId}/questions/bulk/zip`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },

  // 📌 Download CSV template
  downloadTemplate(orgId: string) {
    return apiClient
      .get(`/orgs/${orgId}/questions/bulk/template`, { responseType: 'blob' })
      .then((res) => res.data);
  },

  // 📌 Download XLSX template
  downloadTemplateXlsx(orgId: string) {
    return apiClient
      .get(`/orgs/${orgId}/questions/bulk/template/xlsx`, {
        responseType: 'blob',
      })
      .then((res) => res.data);
  },
  // 📌 Download Zip template
  downloadTemplateZip(orgId: string) {
    return apiClient
      .get(`/orgs/${orgId}/questions/bulk/template/zip`, {
        responseType: 'blob',
      })
      .then((res) => res.data);
  },


  async downloadTemplateJson(orgId: string) {
    return apiClient.get(`/orgs/${orgId}/questions/bulk/template/json`, {
      responseType: 'blob',
    })
      .then((res) => res.data);
  },

  // 📌 Export CSV
  exportCsv(orgId: string) {
    return apiClient
      .get(`/orgs/${orgId}/questions/bulk/export/csv`, { responseType: 'blob' })
      .then((res) => res.data);
  },

  // 📌 Export XLSX
  exportXlsx(orgId: string) {
    return apiClient
      .get(`/orgs/${orgId}/questions/bulk/export/xlsx`, {
        responseType: 'blob',
      })
      .then((res) => res.data);
  },




  // ✅ NEW: Get multiple questions for public access
  async getBatch(questionIds: string[], orgId?: string): Promise<Question[]> {
    if (orgId) {
      // For org context, get questions individually
      const promises = questionIds.map(id => this.getOne(id, orgId));
      return Promise.all(promises);
    } else {
      const res = await apiClient.post(`/questions/public/batch`, { questionIds });
      return res.data;
    }
  },

  // ✅ NEW: Safe method that automatically chooses the right route
  async safeGetOne(questionId: string, orgId?: string): Promise<Question> {
    try {
      if (orgId) {
        try {
          return await this.getOne(questionId, orgId);
        } catch (error: any) {
          // If org route fails, try public route
          if (error.response?.status === 400 || error.response?.status === 404) {
            return await this.getOne(questionId, undefined);
          }
          throw error;
        }
      }
      // If no orgId, use public route
      return await this.getOne(questionId, undefined);
    } catch (error) {
      console.error('Error in safeGetOne:', error);
      throw error;
    }
  }
};
