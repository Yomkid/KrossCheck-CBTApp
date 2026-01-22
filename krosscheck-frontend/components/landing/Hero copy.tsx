// src/components/landing/Hero.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  CheckCircle, 
  GraduationCap, 
  FileText, 
  Search, 
  Image as ImageIcon,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export function Hero() {
  const services = [
    {
      title: 'Course Eligibility Check',
      description: 'Verify your eligibility for courses instantly',
      icon: CheckCircle,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Personalized Course Suggestions',
      description: 'Get AI-powered course recommendations',
      icon: GraduationCap,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      title: 'Accurate Subject Combinations',
      description: 'Find the right subject mix for your goals',
      icon: BookOpen,
      color: 'bg-green-50 text-green-600',
    },
    {
      title: 'Image to PDF Conversion',
      description: 'Convert documents effortlessly',
      icon: ImageIcon,
      color: 'bg-orange-50 text-orange-600',
    },
    {
      title: 'Live Search for Cutoff Marks',
      description: 'Real-time cutoff information',
      icon: Search,
      color: 'bg-pink-50 text-pink-600',
    },
    {
      title: 'Past Questions with Live Search',
      description: 'Access extensive question banks',
      icon: FileText,
      color: 'bg-indigo-50 text-indigo-600',
    },
  ];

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
              Streamline Your Academic Journey with{' '}
              <span className="text-blue-600">KrossCheck</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-slate-700 mb-8 leading-relaxed max-w-2xl">
              Simplify admission processes, understand course eligibility, and convert 
              documents effortlessly with our comprehensive tools designed for students, 
              parents, and schools.
            </p>

            {/* CTA Button */}
            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <Button 
                size="lg" 
                asChild 
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
              >
                <Link href="/services">
                  Continue Checking <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>

            {/* Quick Stats */}
            <div className="flex flex-wrap gap-8 pt-6 border-t border-slate-200">
              <div>
                <div className="text-3xl font-bold text-blue-600">10K+</div>
                <div className="text-sm text-slate-600">Students Helped</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-blue-600">500+</div>
                <div className="text-sm text-slate-600">Institutions</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-blue-600">99%</div>
                <div className="text-sm text-slate-600">Accuracy Rate</div>
              </div>
            </div>
          </div>

          {/* Right Column - Services Grid */}
          <div className="order-1 lg:order-2">
            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search courses..."
                  className="w-full h-14 px-6 pr-12 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-base shadow-sm"
                />
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              </div>
            </div>

            {/* Services Grid */}
            <div className="grid sm:grid-cols-2 gap-4">
              {services.map((service, index) => (
                <Card 
                  key={index}
                  className="group hover:shadow-lg transition-all duration-300 border-2 border-slate-100 hover:border-blue-200 cursor-pointer"
                >
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-xl ${service.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                      <service.icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-2 text-base">
                      {service.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {service.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}