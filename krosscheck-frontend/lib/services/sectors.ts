import apiClient from "@/lib/api/client";
import { Sector, CreateSectorDto, UpdateSectorDto } from '../../types/sector';

export const getSectors = async (): Promise<Sector[]> => {
  const { data } = await apiClient.get('/sectors');
  console.log('📸 Sectors data from backend:', data);
  return data;
};

export const createSector = async (dto: CreateSectorDto): Promise<Sector> => {
  const { data } = await apiClient.post('/sectors', dto);
  return data;
};

export const updateSector = async (id: string, dto: UpdateSectorDto): Promise<Sector> => {
  const { data } = await apiClient.patch(`/sectors/${id}`, dto);
  return data;
};

export const removeSector = async (id: string): Promise<Sector> => {
  const { data } = await apiClient.delete(`/sectors/${id}`);
  return data;
};

export const getSectorById = async (id: string): Promise<Sector> => {
  const { data } = await apiClient.get(`/sectors/${id}`);
  return data;
};

// NEW: Get sectors by type
export const getPremiumSectors = async (): Promise<Sector[]> => {
  const { data } = await apiClient.get('/sectors/type/premium');
  return data;
};

export const getFreeSectors = async (): Promise<Sector[]> => {
  const { data } = await apiClient.get('/sectors/type/free');
  return data;
};

// NEW: Get sectors by access type
export const getSectorsByAccessType = async (type: 'free' | 'premium' | 'restricted'): Promise<Sector[]> => {
  const { data } = await apiClient.get(`/sectors/access/${type}`);
  return data;
};

// NEW: Get accessible sectors for user
export const getAccessibleSectors = async (): Promise<Sector[]> => {
  const { data } = await apiClient.get('/sectors/user/accessible');
  return data;
};