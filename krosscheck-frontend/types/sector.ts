// export interface Sector {
//   id: string;
//   name: string;
//   code: string;
//   description?: string | null;
//   type: 'GENERAL' | 'ORGANIZATION';
//   orgId?: string | null;
//   isActive: boolean;
//   createdAt: string;
//   updatedAt: string;
// }

export interface Sector {
  id: string;
  name: string;
  code: string;
  description?: string;
  type: string;
  isPremium?: boolean;
  isRestricted?: boolean;
  isActive?: boolean;
  subscriberCount?: number;
  examCount?: number;
  createdAt?: string;
  updatedAt?: string;
  // ... other fields
}

export interface CreateSectorDto {
  name: string;
  code: string;
  type: 'GENERAL' | 'ORGANIZATION';
  description?: string;
  orgId?: string | null;
}
