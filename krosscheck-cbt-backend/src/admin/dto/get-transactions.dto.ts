export class GetTransactionsDto {
  from?: string
  to?: string
  category?: string
  status?: 'SUCCESS' | 'PENDING' | 'FAILED'
  userId?: string
}
