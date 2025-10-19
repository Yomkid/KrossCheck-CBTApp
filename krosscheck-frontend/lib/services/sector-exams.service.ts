// lib/services/sector-exams.service.ts
import apiClient from '@/lib/api/client';
import { CreateSectorExamDto, SectorExam } from '@/types/sector-exam';

export const sectorExamsService = {
  async create(dto: CreateSectorExamDto) {
    const response = await apiClient.post('/sector-exams', dto);
    return response.data;
  },

  async getAvailableExams(sectorId: string) {
    const response = await apiClient.get(`/sector-exams/available?sectorId=${sectorId}`);
    return response.data;
  },

  async getSectorExams(sectorId: string) {
    const response = await apiClient.get(`/sector-exams/sector/${sectorId}`);
    return response.data;
  },

  async remove(sectorExamId: string) {
    const response = await apiClient.delete(`/sector-exams/${sectorExamId}`);
    return response.data;
  }
};