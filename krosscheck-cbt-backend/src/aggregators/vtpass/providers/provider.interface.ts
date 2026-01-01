export interface ServiceProvider {
  vend(payload: {
    variationCode: string
    customer: string
    requestId: string
    meta?: Record<string, any>
  }): Promise<{
    success: boolean
    reference?: string
    message?: string
    raw?: any
  }>
}
