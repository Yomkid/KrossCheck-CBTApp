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
}

export const questionsService = {
  // 📌 List
  list(orgId: string, query: any) {
    return apiClient
      .get(`/orgs/${orgId}/questions`, { params: query })
      .then((res) => res.data);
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
  getOne(orgId: string, id: string) {
    return apiClient
      .get(`/orgs/${orgId}/questions/${id}`)
      .then((res) => res.data);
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
};
