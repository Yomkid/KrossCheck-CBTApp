// src/components/landing/Hero.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  CheckCircle, 
  GraduationCap, 
  FileText, 
  BookOpen,
  ArrowRight,
  Laptop,
  FolderOpen,
  CreditCard
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext'

export function Launchpad() {
  // Use your actual AuthContext
  const { user } = useAuth();
  const isAuthenticated = !!user;

  return (
    <section className="relative pt-20 min-h-screen flex items-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/assets/img/dashboard-preview.png"
          alt="Students studying background"
          fill
          className="object-cover object-center"
          priority
          quality={100}
        />
        {/* Gradient overlay for better text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/90 to-white/70"></div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 items-center">
          {/* Left Column - Text Content */}
          <div className="order-2 lg:order-1">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-900 leading-tight mb-6">
              <span className="text-blue-600">21-DAY</span> FREE Web Development Launchpad<span className="bg-blue-600 text-white text-sm p-1">1.0</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-blue-700 mb-8 leading-relaxed max-w-2xl">
              Build and Launch Your First Website As a Beginner!
            </p>

            {/* CTA Button - ENROLL button */}
            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <Button 
                size="lg" 
                asChild 
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
              >
                <Link href="/e-learning/course/web-development-launchpad">
                  ENROLL NOW!<ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>

          </div>

          {/* Right Column - Image */}
          <div className="order-1 lg:order-2">
            {/* Image placeholder */}
            <div className="relative w-full aspect-video bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl overflow-hidden shadow-xl">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <Image
                    src="/assets/img/launchpads/21DayWebDev.png"
                    alt="Course preview"
                    width={600}
                    height={600}
                    className="w-full h-auto object-cover"
                  />
                  <p className="mt-4 text-slate-600 font-medium">Course Image</p>
                </div>
              </div>
            </div>

            {/* Call to Action below image */}
            {/* <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl text-center">
              <p className="text-sm text-slate-700 mb-2">
                <span className="font-semibold">Start your web development journey today!</span> - Perfect for beginners
              </p>
              <Link href="/e-learning/course/web-development-launchpad" className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center">
                Learn More <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </div> */}
          </div>
        </div>
      </div>
    </section>
  );
}