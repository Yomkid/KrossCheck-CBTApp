// src/app/page.tsx
import { Navbar } from '@/components/landing/Navbar';
import { Launchpad } from '@/components/landing/launchpad';
import { Footer } from '@/components/landing/Footer';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Launchpad />
    </div>
  );
}