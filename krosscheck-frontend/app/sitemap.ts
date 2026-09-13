// app/sitemap.ts

import { MetadataRoute } from 'next';
import { getSectors } from '@/lib/services/sectors';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://krosscheckapp.com';

  const now = new Date();

  /* ─────────────────────────────────────────────
     Fetch sectors safely
  ───────────────────────────────────────────── */

  let sectors: any[] = [];

  try {
    const result = await getSectors();

    if (Array.isArray(result)) {
      sectors = result;
    } else {
      console.error(
        '[SITEMAP] Expected sectors array but received:',
        typeof result,
        result
      );

      sectors = [];
    }
  } catch (error) {
    console.error(
      '[SITEMAP] Error fetching sectors:',
      error
    );

    sectors = [];
  }

  /* ─────────────────────────────────────────────
     Static routes
  ───────────────────────────────────────────── */

  const routes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/dashboard`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/dashboard/sectors`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/dashboard/simulator`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/dashboard/services`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/dashboard/discussions`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/e-learning`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/dashboard/crosscheck`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/dashboard/academic-records`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/dashboard/wallet`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/dashboard/analytics`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ];

  /* ─────────────────────────────────────────────
     Dynamic sector routes
  ───────────────────────────────────────────── */

  const sectorRoutes: MetadataRoute.Sitemap =
    sectors
      .filter(
        (sector) =>
          sector &&
          typeof sector.id === 'string'
      )
      .map((sector) => ({
        url: `${baseUrl}/dashboard/sectors/${sector.id}`,

        lastModified: sector.updatedAt
          ? new Date(sector.updatedAt)
          : now,

        changeFrequency: 'weekly' as const,

        priority: 0.8,
      }));

  /* ─────────────────────────────────────────────
     Final sitemap
  ───────────────────────────────────────────── */

  return [
    ...routes,
    ...sectorRoutes,
  ];
}