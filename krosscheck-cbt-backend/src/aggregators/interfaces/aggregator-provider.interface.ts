export interface AggregatorProvider {
  purchase(params: {
    userId: string
    service: string
    variationCode: string
    amount: number
    phone?: string
    reference: string
    profileId?: string
    aggregator?: string
    meta?: Record<string, any>
  }): Promise<{
    pin: string
    serial: string
    profileCode?: string
    aggregatorReference: string
    meta?: Record<string, any>
  }>

  // ✅ Add verification method
  verifyProfile?(params: {
    billersCode: string
    serviceID: string
  }): Promise<{
    name: string
    phone?: string
    email?: string
    valid: boolean
  }>

  // Optional methods
  checkAvailability?(): Promise<boolean>
  getCurrentPricing?(variationCode?: string): Promise<number>
  validatePurchase?(params: any): Promise<boolean>
}