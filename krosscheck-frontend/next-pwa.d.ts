// next-pwa.d.ts
declare module 'next-pwa' {
  import type { NextConfig } from 'next';

  type RuntimeCaching = {
    urlPattern: RegExp;
    handler: string;
    options?: Record<string, any>;
  };

  interface PWAOptions {
    dest?: string;
    register?: boolean;
    skipWaiting?: boolean;
    disable?: boolean;
    runtimeCaching?: RuntimeCaching[];
    buildExcludes?: string[];
    fallbacks?: {
      document?: string;
      image?: string;
      font?: string;
    };
  }

  export default function withPWA(
    options?: PWAOptions
  ): (nextConfig: NextConfig) => NextConfig;
}
