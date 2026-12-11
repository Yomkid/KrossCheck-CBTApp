import { Geist } from "next/font/google";

const geist = Geist({ subsets: ["latin"] });

// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';
import InstallPWAButton from '@/components/InstallPWAButton';
import TawkToChat from '@/components/TawkToChat';
import { ReferralCapture } from '@/components/referral/ReferralCapture'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://krosscheckapp.com';

// Complete Founder Information
const FOUNDER = {
  name: 'Odewaye Mayomi Peter',
  title: 'Founder & CEO',
  email: 'mayomi@krosscheckapp.com',
  linkedin: 'https://linkedin.com/in/mayomi-odewaye',
  twitter: '@OPMayomi',
  github: 'https://github.com/mayomi',
  website: 'https://mayomi.dev',

  // Companies founded
  companies: {
    krosscheck: { name: 'KrossCheck', year: 2024, role: 'Founder & CEO' },
    learnxa: { name: 'LearnXa', year: 2023, role: 'Founder' },
    omppeak: { name: 'OMPPEAK TECHNOLOGY Inc.', year: 2020, role: 'Founder & CEO' },
  },

  // Other ventures
  ventures: [
    'PeakPay Wallet',
    'Sparrow AI',
    'FPI Updates',
    'MallKet',
    'The Peak Circle (Mentorship Platform)',
  ],

  // Education
  education: {
    school: 'Federal Polytechnic Ilaro (now Federal University of Technology Ilaro)',
    degree: 'Computer Engineering',
    year: '2024',
  },

  // Bio
  bio: `Odewaye Mayomi is a dynamic and accomplished Software Developer, Data Analyst, and Project Manager who has made significant contributions to the fields of Python programming, Machine Learning, Web Development, and PHP. 
  
  With a strong passion for teaching and mentorship, Mayomi has taken to the online realm to provide tutorials and guidance that help individuals navigate the complexities of software development. His tutorials cater to a diverse audience, making technical subjects more accessible and understandable to newcomers and seasoned developers alike.
  
  Mayomi's commitment to mentorship has led him to become a guiding light for numerous students seeking to establish themselves in the realm of software development. Through patient guidance and insightful advice, he empowers aspiring developers to unlock their potential and excel in their chosen paths.`,
};

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),

  title: {
    default: 'KrossCheck | Modern CBT & EdTech Platform',
    template: '%s | KrossCheck',
  },

  description:
    'KrossCheck is a comprehensive educational technology platform founded by Odewaye Mayomi. Offering CBT practice, exam simulators, e-learning courses, project collaboration, community forums, school verification, and course eligibility checks.',

  keywords: [
    'KrossCheck',
    'CBT practice',
    'exam simulator',
    'e-learning',
    'edtech',
    'Odewaye Mayomi',
    'Mayomi Odewaye',
    'OMPPEAK TECHNOLOGY',
    'LearnXa',
    'project collaboration',
    'online forum',
    'school verification',
    'course eligibility',
    'academic platform',
    'computer based test',
    'online learning',
    'educational technology',
    'Nigeria education',
    'post-utme practice',
    'Federal University of Technology Ilaro'
  ].join(', '),

  authors: [
    {
      name: 'Odewaye Mayomi Peter',
      url: 'https://mayomi.dev'
    },
    {
      name: 'KrossCheck Team',
      url: baseUrl
    }
  ],

  creator: 'Odewaye Mayomi Peter',
  publisher: 'OMPPEAK TECHNOLOGY Inc.',

  applicationName: 'KrossCheck',

  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },

  appleWebApp: {
    capable: true,
    title: 'KrossCheck',
    statusBarStyle: 'black-translucent',
  },

  openGraph: {
    type: 'website',
    siteName: 'KrossCheck',
    title: 'KrossCheck | Modern CBT & EdTech Platform by Odewaye Mayomi',
    description:
      'Comprehensive EdTech platform founded by Odewaye Mayomi, offering CBT practice, exam simulators, e-learning, project collaboration, forums, school verification, and course eligibility checks.',
    url: baseUrl,
    images: [
      {
        url: '/assets/img/krosscheck-og.jpg',
        width: 1200,
        height: 630,
        alt: 'KrossCheck - Modern CBT & EdTech Platform by Odewaye Mayomi',
        type: 'image/jpeg',
      },
    ],
    locale: 'en_US',
    determiner: 'the',
    emails: ['support@krosscheckapp.com', FOUNDER.email],
  },

  twitter: {
    card: 'summary_large_image',
    title: 'KrossCheck | Modern CBT & EdTech Platform by Odewaye Mayomi',
    description:
      'Comprehensive EdTech platform founded by Odewaye Mayomi, offering CBT practice, exam simulators, e-learning, project collaboration, forums, school verification, and course eligibility checks.',
    images: ['/assets/img/krosscheck-og.jpg'],
    site: '@krosscheckapp',
    creator: '@OPMayomi',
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
    canonical: baseUrl,
    languages: {
      'en-US': baseUrl,
    },
  },

  manifest: '/manifest.json',
  category: 'Education',
  classification: 'Educational Technology | CBT Platform',
};

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Preconnect for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* PWA Meta Tags */}
        <meta name="application-name" content="KrossCheck" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="KrossCheck" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileColor" content="#0f172a" />
        <meta name="msapplication-tap-highlight" content="no" />

        {/* Apple Touch Icons */}
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <link rel="apple-touch-icon" sizes="152x152" href="/icons/icon-152x152.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/icon-192x192.png" />
        <link rel="apple-touch-icon" sizes="167x167" href="/icons/icon-192x192.png" />

        {/* Favicon */}
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icons/icon-16x16.png" />
        <link rel="shortcut icon" href="/favicon.ico" />

        {/* Meta tags */}
        <meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />

        {/* Enhanced OG tags */}
        <meta property="og:image:secure_url" content="https://krosscheckapp.com/assets/img/krosscheck-og.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="KrossCheck - Founded by Odewaye Mayomi" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:locale" content="en_US" />
        <meta property="og:site_name" content="KrossCheck" />

        {/* Twitter additional tags */}
        <meta name="twitter:image:alt" content="KrossCheck - Founded by Odewaye Mayomi" />
        <meta name="twitter:site" content="@krosscheckapp" />
        <meta name="twitter:creator" content="@OPMayomi" />

        {/* JSON-LD Structured Data with Founder Info */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: 'KrossCheck',
              description: 'Modern computer-based testing and educational technology platform founded by Odewaye Mayomi.',
              url: baseUrl,
              logo: `${baseUrl}/assets/img/krosscheck-og.jpg`,
              founder: {
                '@type': 'Person',
                name: 'Odewaye Mayomi Peter',
                jobTitle: 'Founder & CEO',
                url: 'https://mayomi.dev',
                email: 'mayomi@krosscheckapp.com',
                sameAs: [
                  'https://linkedin.com/in/mayomi-odewaye',
                  'https://twitter.com/OPMayomi',
                  'https://github.com/mayomi',
                ],
                alumniOf: {
                  '@type': 'CollegeOrUniversity',
                  name: 'Federal University of Technology Ilaro',
                  formerName: 'Federal Polytechnic Ilaro',
                },
                knowsAbout: [
                  'Software Development',
                  'Python',
                  'Machine Learning',
                  'Web Development',
                  'PHP',
                  'Data Analysis',
                  'Project Management',
                  'Educational Technology'
                ],
                worksFor: [
                  {
                    '@type': 'Organization',
                    name: 'OMPPEAK TECHNOLOGY Inc.',
                    role: 'Founder & CEO',
                    startDate: '2020',
                  },
                  {
                    '@type': 'Organization',
                    name: 'KrossCheck',
                    role: 'Founder & CEO',
                    startDate: '2024',
                  },
                  {
                    '@type': 'Organization',
                    name: 'LearnXa',
                    role: 'Founder',
                    startDate: '2023',
                  }
                ],
              },
              founders: [
                {
                  '@type': 'Person',
                  name: 'Odewaye Mayomi Peter',
                  jobTitle: 'Founder & CEO',
                }
              ],
              parentOrganization: {
                '@type': 'Organization',
                name: 'OMPPEAK TECHNOLOGY Inc.',
                foundingDate: '2020',
                founder: {
                  '@type': 'Person',
                  name: 'Odewaye Mayomi Peter',
                },
              },
              sameAs: [
                'https://x.com/krosscheckapp',
                'https://linkedin.com/company/krosscheck',
                'https://instagram.com/krosscheck',
              ],
              contactPoint: {
                '@type': 'ContactPoint',
                email: 'support@krosscheckapp.com',
                contactType: 'Customer Support',
                availableLanguage: ['English'],
              },
            }),
          }}
        />
      </head>
      <body className={`${geistSans.variable} antialiased`}>
        <AuthProvider>
          <ReferralCapture />
          {children}
          <TawkToChat />
        </AuthProvider>
        <Toaster />
        <InstallPWAButton />
      </body>
    </html>
  );
}