import withPWA from 'next-pwa';
import { type NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  // Optional: Enable image optimization
  images: {
    domains: [], // Add your image domains here if needed
    formats: ['image/avif', 'image/webp'],
  },
};

export default withPWA({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  // Reload on new service worker version
  reloadOnOnline: true,
  // Customize workbox options
  workboxOptions: {
    maximumFileSizeToCacheInBytes: 10 * 1024 * 1024, // 10MB
    cleanupOutdatedCaches: true,
    clientsClaim: true,
  },
  // Runtime caching for optimal performance
  runtimeCaching: [
    {
      // Google Fonts
      urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts',
        expiration: {
          maxEntries: 30,
          maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    {
      // Static assets (images, CSS, JS)
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico|css|js|woff|woff2|ttf)$/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'static-assets',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
        },
      },
    },
    {
      // API responses
      urlPattern: /\/api\/.*$/i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-cache',
        networkTimeoutSeconds: 10,
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 60 * 60 * 24, // 24 hours
        },
        backgroundSync: {
          name: 'api-queue',
          options: {
            maxRetentionTime: 24 * 60, // retry for 24 hours
          },
        },
      },
    },
    {
      // HTML pages
      urlPattern: /^https?.*/, // Matches all HTML page requests
      handler: 'NetworkFirst',
      options: {
        cacheName: 'html-pages',
        networkTimeoutSeconds: 10,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
        },
      },
    },
    {
      // External API calls
      urlPattern: /^https:\/\/api\./i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'external-api',
        networkTimeoutSeconds: 10,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 6, // 6 hours
        },
      },
    },
  ],
  // Fallback pages for offline
  fallbacks: {
    document: '/_offline',
    image: '/icons/icon-192x192.png',
    font: undefined,
  },
  // Exclude files from precaching
  buildExcludes: ['middleware-manifest.json', '_buildManifest.js', '_ssgManifest.js'],
})(nextConfig);