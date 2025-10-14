import apiClient from '@/lib/api/client';
import { SectorExam } from '../../types/sector-exam';

export const getSectorExams = async (sectorId: string) => {
  const res = await apiClient.get<SectorExam[]>(`/sector-exams/sector/${sectorId}`);
  return res.data;
};

export const addExamToSector = async (sectorId: string, examId: string) => {
  const res = await apiClient.post(`/sector-exams`, { sectorId, examId });
  return res.data;
};

export const removeSectorExam = async (id: string) => {
  const res = await apiClient.delete(`/sector-exams/${id}`);
  return res.data;
};
