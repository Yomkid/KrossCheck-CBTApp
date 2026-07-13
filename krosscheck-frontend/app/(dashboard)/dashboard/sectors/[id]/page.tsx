// app/dashboard/sectors/[id]/page.tsx
import { Metadata } from 'next';
import { getSectorById } from '@/lib/services/sectors';
import SectorDetailPage from './SectorDetailPage';

// Force dynamic rendering to ensure fresh data
export const dynamic = 'force-dynamic';
export const revalidate = 3600; // Revalidate every hour

export async function generateMetadata({ 
  params 
}: { 
  params: { id: string } 
}): Promise<Metadata> {
  try {
    const sector = await getSectorById(params.id);
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';
    
    // Handle image URL - if it's already absolute, use it as-is
    let imageUrl = sector?.imageUrl || '/assets/img/krosscheck-og.jpg';
    
    // Only prepend baseUrl if the image path is relative
    if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
      imageUrl = imageUrl.startsWith('/') 
        ? `${baseUrl}${imageUrl}`
        : `${baseUrl}/${imageUrl}`;
    }
    
    // Handle JFIF files - use fallback
    if (imageUrl.endsWith('.jfif')) {
      imageUrl = `${baseUrl}/assets/img/krosscheck-og.jpg`;
    }
    
    // Generate keywords from sector name
    const keywords = [
      sector?.name,
      'CBT practice',
      'exam preparation',
      'online test',
      'KrossCheck',
      'post-utme',
      'practice exams',
      'academic success'
    ].filter(Boolean).join(', ');
    
    // Structured data for rich search results
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: sector?.name,
      description: sector?.description,
      url: `${baseUrl}/dashboard/sectors/${params.id}`,
      image: imageUrl,
      offers: {
        '@type': 'Offer',
        category: 'Exam Practice',
        availability: 'https://schema.org/InStock',
        price: '0',
        priceCurrency: 'USD',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.5',
        reviewCount: '100',
      },
    };

    return {
      // Basic SEO
      title: `${sector?.name || 'Sector'} | KrossCheck - Exam Practice Platform`,
      description: sector?.description || 'Practice exams, track your progress, and ace your tests on KrossCheck CBT platform.',
      keywords: keywords,
      authors: [{ name: 'KrossCheck', url: 'https://krosscheckapp.com' }],
      creator: 'KrossCheck',
      publisher: 'KrossCheck',
      category: 'Education',
      classification: 'Exam Preparation',
      
      // Open Graph / Social Media Sharing
      openGraph: {
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        description: sector?.description || 'Practice exams and track your progress on KrossCheck CBT.',
        type: 'website',
        url: `${baseUrl}/dashboard/sectors/${params.id}`,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: sector?.name || 'KrossCheck Sector',
            type: imageUrl.endsWith('.png') ? 'image/png' : 'image/jpeg',
          },
        ],
        siteName: 'KrossCheck',
        locale: 'en_US',
        determiner: 'the',
        emails: ['support@krosscheckapp.com'],
        phoneNumbers: ['+234-800-KROSSCHECK'],
        countryName: 'Nigeria',
      },
      
      // Twitter Card
      twitter: {
        card: 'summary_large_image',
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        description: sector?.description || 'Practice exams and track your progress on KrossCheck CBT.',
        images: [imageUrl],
        site: '@krosscheckapp',
        creator: '@krosscheckapp',
      },
      
      // Robots & Crawlers
      robots: {
        index: true,
        follow: true,
        nocache: false,
        googleBot: {
          index: true,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
      
      // Canonical URL
      alternates: {
        canonical: `${baseUrl}/dashboard/sectors/${params.id}`,
        languages: {
          'en-US': `${baseUrl}/dashboard/sectors/${params.id}`,
        },
      },
      
      // Verification (add your Google Search Console code)
      verification: {
        // google: 'your-google-verification-code',
      },
      
      // Other meta tags
      viewport: {
        width: 'device-width',
        initialScale: 1,
        maximumScale: 1,
        userScalable: true,
      },
      
      themeColor: '#0f172a',
      colorScheme: 'dark light',
      
      // Apple-specific tags
      appleWebApp: {
        capable: true,
        title: `${sector?.name || 'Sector'} | KrossCheck`,
        statusBarStyle: 'black-translucent',
      },
      
      // Open Graph additional properties (Facebook specific)
      other: {
        'og:image:alt': sector?.name || 'KrossCheck Sector',
        'og:image:secure_url': imageUrl,
        'og:updated_time': new Date().toISOString(),
        'article:published_time': sector?.createdAt || new Date().toISOString(),
        'article:modified_time': sector?.updatedAt || new Date().toISOString(),
        'article:author': 'KrossCheck',
        'article:section': 'Education',
        'fb:app_id': 'your-facebook-app-id', // Add if you have a Facebook app
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    
    // Return default metadata if sector not found
    return {
      title: 'Sector | KrossCheck - Exam Practice Platform',
      description: 'Practice exams and track your progress on KrossCheck CBT.',
      keywords: 'CBT, exams, practice, KrossCheck, education',
      authors: [{ name: 'KrossCheck' }],
      openGraph: {
        title: 'Sector | KrossCheck',
        description: 'Practice exams and track your progress on KrossCheck CBT.',
        type: 'website',
        url: `https://krosscheckapp.com/dashboard/sectors/${params.id}`,
        images: [
          {
            url: 'https://krosscheckapp.com/assets/img/krosscheck-og.jpg',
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
        description: 'Practice exams and track your progress on KrossCheck CBT.',
        images: ['https://krosscheckapp.com/assets/img/krosscheck-og.jpg'],
        site: '@krosscheckapp',
        creator: '@krosscheckapp',
      },
      robots: {
        index: true,
        follow: true,
      },
      alternates: {
        canonical: `https://krosscheckapp.com/dashboard/sectors/${params.id}`,
      },
    };
  }
}

// Server component that renders the client component
export default function SectorPage({ params }: { params: { id: string } }) {
  return <SectorDetailPage />;
}