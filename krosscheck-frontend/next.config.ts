import withPWA from 'next-pwa';
import { type NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      // YouTube thumbnails
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
        port: '',
        pathname: '/vi/**',
        search: '',
      },
      // Twitter/X image CDN
      {
        protocol: 'https',
        hostname: 'pbs.twimg.com',
        port: '',
        pathname: '/media/**',
        search: '',
      },
      // Your own uploads domain
      {
        protocol: 'https',
        hostname: 'krosscheckapp.com',
        port: '',
        pathname: '/uploads/**',
        search: '',
      },
      // Your API/backend domain
      {
        protocol: 'https',
        hostname: 'srv.krosscheckapp.com',
        port: '',
        pathname: '/uploads/**',
        search: '',
      },
      // Local development
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5000',
        pathname: '/uploads/**',
        search: '',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
        pathname: '/uploads/**',
        search: '',
      },
      // Vimeo thumbnails
      {
        protocol: 'https',
        hostname: 'i.vimeocdn.com',
        port: '',
        pathname: '/video/**',
        search: '',
      },
      // Google user avatars
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/**',
        search: '',
      },
      // Gravatar avatars
      {
        protocol: 'https',
        hostname: 'www.gravatar.com',
        port: '',
        pathname: '/avatar/**',
        search: '',
      },
    ],
    domains: [
      'img.youtube.com',
      'pbs.twimg.com',
      'krosscheckapp.com',
      'srv.krosscheckapp.com',
      'localhost',
      'i.vimeocdn.com',
      'lh3.googleusercontent.com',
      'www.gravatar.com',
    ],
  },
};

export default withPWA({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  reloadOnOnline: true,
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/fonts\.(?:googlesrvs|gstatic)\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts',
        expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico|css|js|woff|woff2|ttf)$/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'static-assets',
        expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
      },
    },
    {
      urlPattern: /\/srv\/.*$/i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'srv-cache',
        networkTimeoutSeconds: 10,
        expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 },
        backgroundSync: { name: 'srv-queue', options: { maxRetentionTime: 24 * 60 } },
      },
    },
    {
      urlPattern: /^https?.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'html-pages',
        networkTimeoutSeconds: 10,
        expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 7 },
      },
    },
    {
      urlPattern: /^https:\/\/srv\./i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'external-srv',
        networkTimeoutSeconds: 10,
        expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 6 },
      },
    },
  ],
  fallbacks: {
    document: '/_offline',
    image: '/icons/icon-192x192.png',
  },
  buildExcludes: ['middleware-manifest.json', '_buildManifest.js', '_ssgManifest.js'],
})(nextConfig);