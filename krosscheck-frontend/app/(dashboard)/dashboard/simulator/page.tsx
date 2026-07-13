// app/dashboard/simulator/page.tsx
import { Metadata } from 'next';
import SimulatorDashboardPage from './SimulatorDashboardPage';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';

export const metadata: Metadata = {
  title: 'Exam Simulator | KrossCheck - Practice CBT Exams',
  description: 'Take CBT practice exams, track your performance, and improve your test scores with KrossCheck\'s exam simulator. Realistic exam simulation with instant feedback.',
  
  keywords: [
    'exam simulator',
    'CBT practice',
    'exam practice',
    'test simulation',
    'mock exam',
    'KrossCheck simulator',
    'computer based test',
    'practice exams',
    'exam preparation',
    'test preparation',
    'Nigeria exams',
    'post-utme practice'
  ].join(', '),
  
  openGraph: {
    title: 'Exam Simulator | KrossCheck - Practice CBT Exams',
    description: 'Take realistic CBT practice exams, track your performance, and improve your test scores with KrossCheck\'s exam simulator. Perfect for exam preparation.',
    type: 'website',
    url: `${baseUrl}/dashboard/simulator`,
    images: [
      {
        url: '/assets/img/krosscheck-og.jpg',
        width: 1200,
        height: 630,
        alt: 'KrossCheck Exam Simulator - Practice CBT Exams',
        type: 'image/jpeg',
      },
    ],
    siteName: 'KrossCheck',
    locale: 'en_US',
  },
  
  twitter: {
    card: 'summary_large_image',
    title: 'Exam Simulator | KrossCheck - Practice CBT Exams',
    description: 'Take realistic CBT practice exams, track your performance, and improve your test scores with KrossCheck\'s exam simulator.',
    images: ['/assets/img/krosscheck-og.jpg'],
    site: '@krosscheckapp',
    creator: '@mayomi_odewaye',
  },
  
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },
  
  alternates: {
    canonical: `${baseUrl}/dashboard/simulator`,
  },
};

export default function SimulatorPage() {
  return <SimulatorDashboardPage />;
}