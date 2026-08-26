import type { Metadata, Viewport } from 'next';
import { getSectorById } from '@/lib/services/sectors';
import SectorDetailPage from './SectorDetailPage';

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

// Force dynamic rendering to ensure fresh data
export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: true,
  themeColor: '#0f172a',
  colorScheme: 'dark light',
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const sector = await getSectorById(id);

    // Image fallback
    let imageUrl =
      sector?.imageUrl || '/assets/img/krosscheck-og.jpg';

    // Convert relative image to absolute URL
    if (
      !imageUrl.startsWith('http://') &&
      !imageUrl.startsWith('https://')
    ) {
      imageUrl = imageUrl.startsWith('/')
        ? `${baseUrl}${imageUrl}`
        : `${baseUrl}/${imageUrl}`;
    }

    // Avoid unsupported image format
    if (imageUrl.toLowerCase().endsWith('.jfif')) {
      imageUrl = `${baseUrl}/assets/img/krosscheck-og.jpg`;
    }

    const pageUrl = `${baseUrl}/dashboard/sectors/${id}`;

    const keywords = [
      sector?.name,
      'CBT practice',
      'exam preparation',
      'online test',
      'KrossCheck',
      'post-utme',
      'practice exams',
      'academic success',
    ]
      .filter(Boolean)
      .join(', ');

    return {
      title: `${sector?.name || 'Sector'} | KrossCheck`,

      description:
        sector?.description ||
        'Practice exams, track your progress, and prepare for success on KrossCheck.',

      keywords,

      authors: [
        {
          name: 'KrossCheck',
          url: baseUrl,
        },
      ],

      creator: 'KrossCheck',
      publisher: 'KrossCheck',

      category: 'Education',

      openGraph: {
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        description:
          sector?.description ||
          'Practice exams and track your progress on KrossCheck.',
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

        siteName: 'KrossCheck',
        locale: 'en_US',
        countryName: 'Nigeria',
      },

      twitter: {
        card: 'summary_large_image',
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        description:
          sector?.description ||
          'Practice exams and track your progress on KrossCheck.',
        images: [imageUrl],
        site: '@krosscheckapp',
        creator: '@krosscheckapp',
      },

      robots: {
        index: true,
        follow: true,

        googleBot: {
          index: true,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },

      alternates: {
        canonical: pageUrl,

        languages: {
          'en-US': pageUrl,
        },
      },

      appleWebApp: {
        capable: true,
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        statusBarStyle: 'black-translucent',
      },

      other: {
        'article:published_time': sector?.createdAt || '',
        'article:modified_time': sector?.updatedAt || '',
        'article:section': 'Education',
        'article:author': 'KrossCheck',
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);

    const pageUrl = `${baseUrl}/dashboard/sectors/${id}`;

    return {
      title: 'Sector | KrossCheck',
      description:
        'Practice exams and track your progress on KrossCheck.',

      keywords:
        'CBT, exams, practice, KrossCheck, education',

      authors: [{ name: 'KrossCheck' }],

      openGraph: {
        title: 'Sector | KrossCheck',
        description:
          'Practice exams and track your progress on KrossCheck.',
        type: 'website',
        url: pageUrl,
        images: [
          {
            url: `${baseUrl}/assets/img/krosscheck-og.jpg`,
            width: 1200,
            height: 630,
            alt: 'KrossCheck Sector',
          },
        ],
        siteName: 'KrossCheck',
        locale: 'en_US',
      },

      twitter: {
        card: 'summary_large_image',
        title: 'Sector | KrossCheck',
        description:
          'Practice exams and track your progress on KrossCheck.',
        images: [`${baseUrl}/assets/img/krosscheck-og.jpg`],
        site: '@krosscheckapp',
      },

      robots: {
        index: true,
        follow: true,
      },

      alternates: {
        canonical: pageUrl,
      },
    };
  }
}

export default async function SectorPage({
  params,
}: PageProps) {
  await params;

  return <SectorDetailPage />;
}