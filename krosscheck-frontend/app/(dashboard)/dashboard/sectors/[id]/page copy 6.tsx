// app/dashboard/sectors/[id]/page.tsx
import { Metadata } from 'next';
import { getSectorById } from '@/lib/services/sectors';
import SectorDetailPage from './SectorDetailPage'; // Your existing client component

// Generate metadata dynamically based on the sector
export async function generateMetadata({
  params
}: {
  params: { id: string }
}): Promise<Metadata> {
  try {
    const sector = await getSectorById(params.id);

    return {
      title: `${sector?.name || 'Exam'} | KrossCheck App`,
      description: sector?.description || 'Practice exams and track your progress',
      openGraph: {
        title: `${sector?.name || 'Exam'} | KrossCheck App`,
        description: sector?.description || 'Practice exams and track your progress',
        type: 'website',
        images: [
          {
            url: sector?.imageUrl || '/og-image-default.jpg',
            width: 1200,
            height: 630,
            alt: sector?.name || 'Exam',
          },
        ],
        siteName: 'KrossCheck',
        locale: 'en_US',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${sector?.name || 'Exam'} | KrossCheck App`,
        description: sector?.description || 'Practice exams and track your progress on KrossCheck CBT',
        images: [sector?.imageUrl || '/og-image-default.jpg'],
        site: 'https://x.com/krosscheckapp',
      },
      robots: 'index, follow',
      alternates: {
        canonical: `https://krosscheckapp.com/dashboard/sectors/${params.id}`,
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    // Return default metadata if sector not found
    return {
      title: 'Sector | KrossCheck CBT',
      description: 'Practice exams and track your progress on KrossCheck CBT',
      openGraph: {
        title: 'Sector | KrossCheck CBT',
        description: 'Practice exams and track your progress on KrossCheck CBT',
        type: 'website',
        images: [
          {
            url: 'https://your-domain.com/og-image-default.jpg',
            width: 1200,
            height: 630,
          },
        ],
      },
    };
  }
}

// Server component that renders the client component
export default function SectorPage({ params }: { params: { id: string } }) {
  return <SectorDetailPage />;
}