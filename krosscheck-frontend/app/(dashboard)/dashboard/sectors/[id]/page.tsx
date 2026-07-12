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
  const sector = await getSectorById(params.id);
  
  return {
    title: `${sector?.name || 'Exam'} | KrossCheck CBT`,
    description: sector?.description || 'Practice exams and track your progress',
    openGraph: {
      title: `${sector?.name || 'Exam'} | KrossCheck CBT`,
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
      siteName: 'KrossCheck CBT',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${sector?.name || 'Exam'} | KrossCheck CBT`,
      description: sector?.description || 'Practice exams and track your progress',
      images: [sector?.imageUrl || '/og-image-default.jpg'],
    },
  };
}

// Server component that renders the client component
export default function SectorPage({ params }: { params: { id: string } }) {
  return <SectorDetailPage />;
}