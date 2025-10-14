import apiClient from "@/lib/api/client"
import { Sector, CreateSectorDto } from '../../types/sector';

export const getSectors = async (): Promise<Sector[]> => {
    const { data } = await apiClient.get('/sectors');
    return data;
};

export const createSector = async (dto: CreateSectorDto): Promise<Sector> => {
    const { data } = await apiClient.post('/sectors', dto);
    return data;
};

export const removeSector = async (id: string): Promise<Sector> => {
    const { data } = await apiClient.delete(`/sectors/${id}`);
    return data;
};

export const getSectorById = async (id: string): Promise<Sector> => {
    try {
        const { data } = await apiClient.get(`/sectors/${id}`, {
            withCredentials: true
        });
        return data;
    } catch (error: any) {
        console.error('Error fetching sector:', error.response?.data || error.message);
        throw new Error(error.response?.data?.message || 'Failed to fetch sector');
    }
};
