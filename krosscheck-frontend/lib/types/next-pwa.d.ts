// types/next-pwa.d.ts
declare module 'next-pwa' {
  import type { NextConfig } from 'next';

  type RuntimeCaching = {
    urlPattern: RegExp | ((options: { url: URL; request: Request; sameOrigin: boolean }) => boolean);
    handler: string;
    options?: {
      cacheName?: string;
      expiration?: {
        maxEntries?: number;
        maxAgeSeconds?: number;
      };
      networkTimeoutSeconds?: number;
      backgroundSync?: {
        name: string;
        options?: {
          maxRetentionTime?: number;
        };
      };
      cacheableResponse?: {
        statuses?: number[];
      };
      [key: string]: any;
    };
  };

  interface PWAOptions {
    dest?: string;
    register?: boolean;
    skipWaiting?: boolean;
    disable?: boolean;
    runtimeCaching?: RuntimeCaching[];
    buildExcludes?: Array<string | RegExp>;
    fallbacks?: {
      document?: string;
      image?: string;
      font?: string;
      audio?: string;
      video?: string;
    };
    workboxOptions?: {
      maximumFileSizeToCacheInBytes?: number;
      cleanupOutdatedCaches?: boolean;
      clientsClaim?: boolean;
      [key: string]: any;
    };
    reloadOnOnline?: boolean;
    sw?: string;
    customWorkerDir?: string;
  }

  export default function withPWA(
    options?: PWAOptions
  ): (nextConfig: NextConfig) => NextConfig;
}