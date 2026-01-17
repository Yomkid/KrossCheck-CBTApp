import { Injectable } from '@nestjs/common'
import { VtpassJambProvider } from './vtpass/providers/jamb.provider'
import { VtpassWaecProvider } from './vtpass/providers/waec.provider'
import { VtpassNecoProvider } from './vtpass/providers/neco.provider'
import { AggregatorProvider } from './interfaces/aggregator-provider.interface'
import { VtpassWaecRegistrationProvider } from './vtpass/providers/waec-registration.provider'

@Injectable()
export class AggregatorRegistry {
  private registry: Map<string, AggregatorProvider> = new Map()

  constructor(
    private vtpassJamb: VtpassJambProvider,
    private vtpassWaec: VtpassWaecProvider,
    private vtpassNeco: VtpassNecoProvider,
    private vtpassWaecRegistration: VtpassWaecRegistrationProvider,
  ) {
    this.registerProviders()
  }

  private registerProviders() {
    /* VTpass mappings */
    this.registry.set('VTPASS_JAMB', this.vtpassJamb)
    this.registry.set('VTPASS_WAEC', this.vtpassWaec)
    this.registry.set('VTPASS_NECO', this.vtpassNeco)
    this.registry.set('VTPASS_WAEC_REGISTRATION', this.vtpassWaecRegistration);

    /* XYZ mappings (future) */
    // this.registry.set('XYZ_JAMB', this.xyzJamb)
    // this.registry.set('XYZ_WAEC', this.xyzWaec)
    // this.registry.set('XYZ_NECO', this.xyzNeco)
  }

  getProvider(params: {
    aggregator: string
    service: string
  }): AggregatorProvider {
    const key = `${params.aggregator.toUpperCase()}_${params.service.toUpperCase()}`
    const provider = this.registry.get(key)

    if (!provider) {
      throw new Error(
        `No provider found for aggregator: ${params.aggregator}, service: ${params.service}. Available: ${Array.from(this.registry.keys()).join(', ')}`
      )
    }

    return provider
  }

  registerCustomProvider(
    aggregator: string,
    service: string,
    provider: AggregatorProvider,
  ) {
    const key = `${aggregator.toUpperCase()}_${service.toUpperCase()}`
    this.registry.set(key, provider)
  }

  listProviders(): Array<{ aggregator: string; service: string; provider: string }> {
    return Array.from(this.registry.entries()).map(([key, provider]) => {
      const [aggregator, service] = key.split('_')
      return {
        aggregator,
        service,
        provider: provider.constructor.name,
      }
    })
  }
}