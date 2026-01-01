export class GetWalletsDto {
  page?: number
  limit?: number
  role?: 'USER' | 'AGENT'
  status?: 'ACTIVE' | 'LOCKED'
}
