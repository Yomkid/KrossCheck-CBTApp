// src/aggregators/vtpass/vtpass-sync.service.ts
import { Injectable, BadRequestException, Logger, ServiceUnavailableException } from '@nestjs/common'
import axios from 'axios'
import { AggregatorPriceSync } from '../interfaces/aggregator-price-sync.interface'

@Injectable()
export class VTPassSyncService implements AggregatorPriceSync {
  private readonly logger = new Logger(VTPassSyncService.name)
  private readonly enabled: boolean
  private readonly baseUrl = process.env.VTPASS_BASE_URL || 'https://sandbox.vtpass.com'
  private readonly apiKey = process.env.VTPASS_API_KEY
  private readonly publicKey = process.env.VTPASS_PUBLIC_KEY

  // Map internal service codes to VTPASS service IDs
  private readonly serviceMapping: Record<string, string> = {
    'JAMB': 'jamb',
    'WAEC': 'waec',
    'NECO': 'neco',
  }

  constructor() {
    const requiredKeys = [
      'VTPASS_USERNAME',
      'VTPASS_PASSWORD',
      'VTPASS_API_KEY',
      'VTPASS_PUBLIC_KEY',
    ]

    const missingKeys = requiredKeys.filter(
      key => !process.env[key]?.trim(),
    )

    const setting = process.env.VTPASS_ENABLED?.trim().toLowerCase()

    if (setting && !['true', 'false'].includes(setting)) {
      throw new Error('VTPASS_ENABLED must be either true or false')
    }

    this.enabled =
      setting === 'true' ||
      (setting !== 'false' && missingKeys.length === 0)

    if (this.enabled && missingKeys.length > 0) {
      throw new Error(
        `VTPass is enabled but these credentials are missing: ${missingKeys.join(', ')}`,
      )
    }
  }

  private assertEnabled(): void {
    if (!this.enabled) {
      throw new ServiceUnavailableException(
        'VTPass price synchronization is disabled or not configured.',
      )
    }
  }
  async getServiceVariations(serviceCode: string) {
        this.assertEnabled()

    try {
      // Map internal code to VTPASS service ID
      const vtpassServiceId = this.serviceMapping[serviceCode.toUpperCase()]
      
      if (!vtpassServiceId) {
        throw new BadRequestException(
          `No VTPASS mapping found for service: ${serviceCode}`
        )
      }

      this.logger.log(`🔍 Syncing variations for: ${serviceCode} → ${vtpassServiceId}`)
      
      const response = await axios.get(
        `${this.baseUrl}/api/service-variations`,
        {
          params: { serviceID: vtpassServiceId },
          headers: {
            'api-key': this.apiKey,
            'public-key': this.publicKey,
          },
        },
      )

      this.logger.debug(`📦 VTPASS Raw Response:`, JSON.stringify(response.data, null, 2))

      // ⚠️ VTPASS has a typo: both "variations" and "varations" exist
      const variations = response.data?.content?.variations || 
                        response.data?.content?.varations || 
                        []

      if (!Array.isArray(variations) || variations.length === 0) {
        this.logger.warn(`⚠️ No variations found for service: ${serviceCode}`)
        return []
      }

      const mappedVariations = variations.map(v => ({
        variationCode: v.variation_code,
        name: v.name,
        price: parseFloat(v.variation_amount), // Use parseFloat instead of Number
        fixedPrice: v.fixedPrice === 'Yes',
      }))

      this.logger.log(`✅ Found ${mappedVariations.length} variations for ${serviceCode}`)
      this.logger.debug(`Variations:`, mappedVariations)
      
      return mappedVariations
    } catch (error) {
      this.logger.error(`❌ Failed to sync VTPass prices: ${error.message}`, error.stack)
      
      if (error.response) {
        this.logger.error(`Response data:`, error.response.data)
        this.logger.error(`Response status:`, error.response.status)
      }
      
      throw new BadRequestException(
        `Failed to sync prices from VTPass: ${error.message}`,
      )
    }
  }

  async checkServiceAvailability(serviceCode: string): Promise<boolean> {
        this.assertEnabled()

    try {
      const vtpassServiceId = this.serviceMapping[serviceCode.toUpperCase()]
      
      if (!vtpassServiceId) {
        return false
      }

      const response = await axios.get(
        `${this.baseUrl}/api/service-availability`,
        {
          params: { serviceID: vtpassServiceId },
          headers: {
            'api-key': this.apiKey,
            'public-key': this.publicKey,
          },
        }
      )
      
      return response.data?.content?.Status === 'available'
    } catch (error) {
      this.logger.error(`Failed to check availability: ${error.message}`)
      return false
    }
  }
}