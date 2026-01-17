export interface AggregatorProvider {
  purchase(params: {
    userId: string
    service: string
    variationCode: string
    amount: number
    phone?: string
    reference: string
    profileId?: string
    quantity?: number // ✅ Add quantity support
    aggregator?: string
    meta?: Record<string, any>
  }): Promise<{
    pin: string
    pins?: Array<{ pin: string; serial?: string }>; // ✅ Support multiple
    cards?: Array<{ Pin: string; Serial: string }>; // ✅ Support VTPASS format
    serial: string
    profileCode?: string
    aggregatorReference: string
    meta?: Record<string, any>
  }>

  // ✅ Add verification method
  verifyProfile?(params: {
    billersCode: string
    serviceID: string
    variationType: string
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