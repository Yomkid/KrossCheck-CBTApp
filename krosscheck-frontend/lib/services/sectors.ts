import apiClient from '@/lib/api/client';
import {
  Sector,
  CreateSectorDto,
  UpdateSectorDto,
} from '../../types/sector';

/* ─────────────────────────────────────────────
   Runtime validation helpers
───────────────────────────────────────────── */

const ensureSectorArray = (
  data: unknown,
  endpoint: string
): Sector[] => {
  if (!Array.isArray(data)) {
    console.error(
      `[SECTORS] Expected array from ${endpoint}, received:`,
      data
    );

    throw new Error(
      `Invalid response received from ${endpoint}`
    );
  }

  return data as Sector[];
};

const ensureSectorObject = (
  data: unknown,
  endpoint: string
): Sector => {
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data)
  ) {
    console.error(
      `[SECTORS] Expected object from ${endpoint}, received:`,
      data
    );

    throw new Error(
      `Invalid response received from ${endpoint}`
    );
  }

  return data as Sector;
};

/* ─────────────────────────────────────────────
   Get all sectors
───────────────────────────────────────────── */

export const getSectors = async (): Promise<Sector[]> => {
  const { data } = await apiClient.get('/sectors');

  return ensureSectorArray(
    data,
    '/sectors'
  );
};

/* ─────────────────────────────────────────────
   Create sector
───────────────────────────────────────────── */

export const createSector = async (
  dto: CreateSectorDto
): Promise<Sector> => {
  const { data } = await apiClient.post(
    '/sectors',
    dto
  );

  return ensureSectorObject(
    data,
    '/sectors'
  );
};

/* ─────────────────────────────────────────────
   Update sector
───────────────────────────────────────────── */

export const updateSector = async (
  id: string,
  dto: UpdateSectorDto
): Promise<Sector> => {
  const { data } = await apiClient.patch(
    `/sectors/${id}`,
    dto
  );

  return ensureSectorObject(
    data,
    `/sectors/${id}`
  );
};

/* ─────────────────────────────────────────────
   Delete sector
───────────────────────────────────────────── */

export const removeSector = async (
  id: string
): Promise<Sector> => {
  const { data } = await apiClient.delete(
    `/sectors/${id}`
  );

  return ensureSectorObject(
    data,
    `/sectors/${id}`
  );
};

/* ─────────────────────────────────────────────
   Get sector by ID
───────────────────────────────────────────── */

export const getSectorById = async (
  id: string
): Promise<Sector> => {
  const { data } = await apiClient.get(
    `/sectors/${id}`
  );

  return ensureSectorObject(
    data,
    `/sectors/${id}`
  );
};

/* ─────────────────────────────────────────────
   Premium sectors
───────────────────────────────────────────── */

export const getPremiumSectors =
  async (): Promise<Sector[]> => {
    const { data } = await apiClient.get(
      '/sectors/type/premium'
    );

    return ensureSectorArray(
      data,
      '/sectors/type/premium'
    );
  };

/* ─────────────────────────────────────────────
   Free sectors
───────────────────────────────────────────── */

export const getFreeSectors =
  async (): Promise<Sector[]> => {
    const { data } = await apiClient.get(
      '/sectors/type/free'
    );

    return ensureSectorArray(
      data,
      '/sectors/type/free'
    );
  };

/* ─────────────────────────────────────────────
   Sectors by access type
───────────────────────────────────────────── */

export const getSectorsByAccessType = async (
  type: 'free' | 'premium' | 'restricted'
): Promise<Sector[]> => {
  const endpoint = `/sectors/access/${type}`;

  const { data } = await apiClient.get(
    endpoint
  );

  return ensureSectorArray(
    data,
    endpoint
  );
};

/* ─────────────────────────────────────────────
   Accessible sectors for current user
───────────────────────────────────────────── */

export const getAccessibleSectors =
  async (): Promise<Sector[]> => {
    const { data } = await apiClient.get(
      '/sectors/user/accessible'
    );

    return ensureSectorArray(
      data,
      '/sectors/user/accessible'
    );
  };