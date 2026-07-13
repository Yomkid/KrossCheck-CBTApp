// app/dashboard/exams/page.tsx
import { Metadata } from 'next';
import ExamsPage from './ExamsPage';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';

export const metadata: Metadata = {
  title: 'CBT Practice Exams | KrossCheck - Exam Categories',
  description: 'Browse and access all CBT practice exam categories on KrossCheck. Find exam simulators, practice tests, and assessment materials for your academic preparation.',
  
  keywords: [
    'CBT practice exams',
    'exam categories',
    'practice tests',
    'exam preparation',
    'KrossCheck exams',
    'computer based test',
    'post-utme practice',
    'academic exams',
    'test preparation',
    'Nigeria exams',
    'online practice tests',
    'exam simulator'
  ].join(', '),
  
  openGraph: {
    title: 'CBT Practice Exams | KrossCheck - Exam Categories',
    description: 'Browse and access all CBT practice exam categories on KrossCheck. Find exam simulators, practice tests, and assessment materials for your academic preparation.',
    type: 'website',
    url: `${baseUrl}/dashboard/exams`,
    images: [
      {
        url: '/assets/img/krosscheck-og.jpg',
        width: 1200,
        height: 630,
        alt: 'KrossCheck CBT Practice Exams - Exam Categories',
        type: 'image/jpeg',
      },
    ],
    siteName: 'KrossCheck',
    locale: 'en_US',
  },
  
  twitter: {
    card: 'summary_large_image',
    title: 'CBT Practice Exams | KrossCheck - Exam Categories',
    description: 'Browse and access all CBT practice exam categories on KrossCheck. Find exam simulators, practice tests, and assessment materials.',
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
    canonical: `${baseUrl}/dashboard/exams`,
  },
};

export default function ExamsPageWrapper() {
  return <ExamsPage />;
}