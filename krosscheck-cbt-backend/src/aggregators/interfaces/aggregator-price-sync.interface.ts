// src/aggregators/interfaces/aggregator-price-sync.interface.ts
export interface AggregatorPriceSync {
  getServiceVariations(serviceCode: string): Promise<Array<{
    variationCode: string
    name: string
    price: number
    fixedPrice: boolean
  }>>
  
  // Optional: Add more sync methods
  checkServiceAvailability?(serviceCode: string): Promise<boolean>
  syncAllServices?(): Promise<Array<{
    serviceCode: string
    variations: any[]
  }>>
}