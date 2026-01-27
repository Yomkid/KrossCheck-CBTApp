// src/app/(dashboard)/wallet/layout.tsx
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Wallet - PeakPay | Manage Your Digital Wallet',
  description: 'Manage your PeakPay digital wallet. View balance, transaction history, fund your wallet, and make payments securely.',
  
  // Theme color for mobile browsers
  themeColor: '#0f172a', // slate-900
  
  // Additional meta
  applicationName: 'PeakPay',
  keywords: ['wallet', 'digital wallet', 'peakpay', 'money management', 'transactions', 'payments'],
  authors: [{ name: 'PeakPay Team' }],
  
  // Open Graph
  openGraph: {
    title: 'My Wallet - PeakPay',
    description: 'Manage your PeakPay digital wallet securely and easily.',
    url: 'https://krosscheckapp.com/dashboard/wallet',
    siteName: 'PeakPay',
    images: [
      {
        url: 'https://krosscheckapp.com/assets/wallet-og.png',
        width: 1200,
        height: 630,
        alt: 'PeakPay Wallet',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  
  // Twitter
  twitter: {
    card: 'summary_large_image',
    title: 'My Wallet - PeakPay',
    description: 'Manage your PeakPay digital wallet securely and easily.',
    images: ['https://krosscheckapp.com/assets/wallet-og.png'],
    creator: '@peakpay',
  },
  
  // Viewport
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
  },
  
  // Icons
  icons: {
    icon: '/assets/logos/favicon.ico',
    apple: '/assets/icons/icon-192x192.png',
  },
  
  // Manifest
  manifest: '/manifest.json',
};

export default function WalletLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}