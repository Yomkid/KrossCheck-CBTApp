// src/app/page.tsx
import { Metadata } from 'next'
import { Navbar } from '@/components/landing/Navbar'
import { Launchpad } from '@/components/landing/launchpad'
import { Footer } from '@/components/landing/Footer'

export const metadata: Metadata = {
  title: '21-DAY FREE Web Development Launchpad | KrossCheck',
  description: 'Build and Launch Your First Website As a Beginner! Join our FREE 21-Day Web Development Launchpad powered by LearnXa. Limited to 20 slots. Live sessions, assignments, projects, and certificate of completion.',
  keywords: 'web development launchpad, free coding bootcamp, learn web development, HTML CSS JavaScript, beginner web development, KrossCheck, LearnXa, free web development course',
  authors: [{ name: 'KrossCheck', url: 'https://krosscheckapp.com' }],
  openGraph: {
    title: '21-DAY FREE Web Development Launchpad | KrossCheck',
    description: 'Build and Launch Your First Website As a Beginner! Join our FREE 21-Day Web Development Launchpad powered by LearnXa. Limited to 20 slots available.',
    siteName: 'KrossCheck',
    images: [
      {
        url: '/assets/img/launchpads/21daywebdevlaunchpad.jpg',
        width: 1200,
        height: 630,
        alt: '21-Day Web Development Launchpad powered by LearnXa',
      },
    ],
    url: 'https://krosscheckapp.com',
    type: 'website',
    locale: 'en_NG',
  },
  twitter: {
    card: 'summary_large_image',
    title: '21-DAY FREE Web Development Launchpad | KrossCheck',
    description: 'Build and Launch Your First Website As a Beginner! FREE 21-Day bootcamp powered by LearnXa. Limited slots!',
    images: ['/assets/img/launchpads/21daywebdevlaunchpad.jpg'],
    creator: '@krosscheckapp',
    site: '@krosscheckapp',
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
    canonical: 'https://krosscheckapp.com',
  },
  icons: {
    icon: '/assets/logos/favicon.ico',
    shortcut: '/assets/logos/favicon.ico',
    apple: '/assets/icons/icon-192x192.png',
  },
  other: {
    'application-ld+json': JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: '21-DAY FREE Web Development Launchpad',
      description: 'Build and Launch Your First Website As a Beginner! A free 21-day web development bootcamp with live sessions, projects, and certificate of completion.',
      provider: {
        '@type': 'Organization',
        name: 'KrossCheck',
        url: 'https://krosscheckapp.com',
        sameAs: [
          'https://x.com/krosscheckapp',
        ],
      },
      publisher: {
        '@type': 'Organization',
        name: 'LearnXa',
        description: 'E-Learning platform powering the launchpad',
      },
      educationalLevel: 'Beginner',
      timeRequired: 'P21D',
      teaches: ['HTML', 'CSS', 'JavaScript', 'Web Development', 'Responsive Design'],
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'NGN',
        availability: 'https://schema.org/LimitedAvailability',
        validThrough: '2026-05-30T23:59:59',
        description: 'FREE enrollment — limited to 200 slots',
      },
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'online',
        startDate: '2026-05-31',
        endDate: '2026-06-20',
        courseSchedule: {
          '@type': 'Schedule',
          byDay: ['https://schema.org/Sunday', 'https://schema.org/Monday', 'https://schema.org/Tuesday', 'https://schema.org/Wednesday', 'https://schema.org/Thursday', 'https://schema.org/Friday', 'https://schema.org/Saturday'],
          startTime: '20:00',
          endTime: '21:00',
          repeatFrequency: 'P1D',
        },
        instructor: {
          '@type': 'Person',
          name: 'KrossCheck Instructors',
          affiliation: {
            '@type': 'Organization',
            name: 'LearnXa',
          },
        },
      },
      audience: {
        '@type': 'EducationalAudience',
        educationalRole: 'Beginner',
        description: 'Complete beginners who want to learn web development',
      },
      educationalCredentialAwarded: {
        '@type': 'EducationalOccupationalCredential',
        name: 'Certificate of Completion - 21-Day Web Development Launchpad',
      },
    }),
  },
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Launchpad />
      <Footer />
    </div>
  )
}