// app/robots.ts
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';
  
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/_next/',
        '/static/',
        '/dashboard/settings/',
        '/dashboard/analytics/',
        '/admin/',
        '/profile/',
        '/wallet/',
        '/auth/reset-password/',
        '/auth/verify-email/',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}