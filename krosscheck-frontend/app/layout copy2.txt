import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/contexts/AuthContext'
import { Toaster } from '@/components/ui/toaster'
import InstallPWAButton from '@/components/InstallPWAButton'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

// Metadata for PWA
export const metadata: Metadata = {
  title: 'KrossCheck | Streamline Your Academic Journey',
  description:
    "KrossCheck is a modern computer-based testing platform designed to empower educators and institutions with seamless exam creation, secure administration, and insightful analytics. Whether you're managing classroom quizzes or large-scale assessments, KrossCheck simplifies the entire process—from building question banks to auto-grading and performance tracking.",
  applicationName: 'KrossCheck',
  appleWebApp: {
    capable: true,
    title: 'KrossCheck',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: 'website',
    siteName: 'KrossCheck',
    title: 'KrossCheck | Streamline Your Academic Journey',
    description: 'Modern computer-based testing platform for educators and institutions',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KrossCheck | Streamline Your Academic Journey',
    description: 'Modern computer-based testing platform for educators and institutions',
  },
  manifest: '/manifest.json',
}

// Viewport configuration for PWA
export const viewport: Viewport = {
  themeColor: '#0f172a', // Your theme color from manifest
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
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
        
        {/* Splash Screens for iOS */}
        <link 
          rel="apple-touch-startup-image" 
          href="/splashscreens/apple-splash-dark.png"
          media="(prefers-color-scheme: dark) and (device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
        />
        <link 
          rel="apple-touch-startup-image" 
          href="/splashscreens/apple-splash-light.png"
          media="(prefers-color-scheme: light) and (device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
        />
        
        {/* Favicon */}
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icons/icon-16x16.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        
        {/* Manifest should be auto-injected by Next.js with the metadata config */}
        
        {/* Additional PWA optimization */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      </head>
      <body className={`${geistSans.variable} antialiased`}>
        <AuthProvider>{children}</AuthProvider>
        <Toaster />
        <InstallPWAButton />
      </body>
    </html>
  )
}