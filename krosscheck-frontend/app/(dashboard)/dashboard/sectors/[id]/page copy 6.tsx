// app/dashboard/sectors/[id]/page.tsx
import type { Metadata, Viewport } from 'next';
import { getSectorById } from '@/lib/services/sectors';
import SectorDetailPage from './SectorDetailPage'; // Your existing client component


// Generate metadata dynamically based on the sector
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const sector = await getSectorById(id);

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';

    const imageUrl = sector?.imageUrl
      ? sector.imageUrl.startsWith('http')
        ? sector.imageUrl
        : `${baseUrl}${sector.imageUrl.startsWith('/') ? '' : '/'}${sector.imageUrl}`
      : `${baseUrl}/icons/icon-512x512.png`;

    const pageUrl = `${baseUrl}/dashboard/sectors/${id}`;

    return {
      title: `${sector?.name || 'Sector'} | KrossCheck`,
      description:
        sector?.description ||
        'Practice exams and track your progress on KrossCheck CBT.',

      openGraph: {
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        description:
          sector?.description ||
          'Practice exams and track your progress on KrossCheck CBT.',
        type: 'website',
        url: pageUrl,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: sector?.name || 'KrossCheck Sector',
          },
        ],
      },

      twitter: {
        card: 'summary_large_image',
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        description:
          sector?.description ||
          'Practice exams and track your progress on KrossCheck CBT.',
        images: [imageUrl],
      },

      alternates: {
        canonical: pageUrl,
        languages: {
          'en-US': pageUrl,
        },
      },

      other: {
        'application/ld+json': JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: sector?.name,
          description: sector?.description,
          url: pageUrl,
          image: imageUrl,
          offers: {
            '@type': 'Offer',
            availability: 'https://schema.org/InStock',
          },
        }),
      },
    };
  } catch {
    return {
      title: 'Sector | KrossCheck',
      description: 'Practice exams and track your progress on KrossCheck.',
    };
  }
}

// Server component that renders the client component
export default function SectorPage({ }: { params: { id: string } }) {
  return <SectorDetailPage />;
}