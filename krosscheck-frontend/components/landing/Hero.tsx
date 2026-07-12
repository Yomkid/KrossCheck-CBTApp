// src/components/landing/Hero.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  CheckCircle, 
  GraduationCap, 
  FileText, 
  Search, 
  BookOpen,
  ArrowRight,
  Laptop,
  FolderOpen,
  CreditCard
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext'

export function Hero() {
  // Use your actual AuthContext
  const { user } = useAuth();
  const isAuthenticated = !!user;

  const services = [
    {
      title: 'CBT Exams',
      description: 'Take secure computer-based exams and practice tests.',
      icon: Laptop,
      color: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
      href: '/dashboard/sectors',
    },
    {
      title: 'Exam Simulator',
      description: 'Experience the real JAMB, WAEC, NECO & Post-UTME environment.',
      icon: GraduationCap,
      color: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
      href: '/dashboard/simulator',
    },
    {
      title: 'CrossCheck',
      description: 'Verify course eligibility, subject combinations and admission chances.',
      icon: CheckCircle,
      color: 'bg-green-50 text-green-600 hover:bg-green-100',
      href: '/dashboard/crosscheck',
    },
    {
      title: 'Past Questions',
      description: 'Practice thousands of past questions with explanations.',
      icon: FileText,
      color: 'bg-orange-50 text-orange-600 hover:bg-orange-100',
      href: '#past-questions',
    },
    {
      // title: 'Project Materials',
      title: 'Project Hub',
      description: 'Upload, discover and download quality academic project materials.',
      icon: FolderOpen,
      color: 'bg-pink-50 text-pink-600 hover:bg-pink-100',
      href: '#projects',
    },
    {
      title: 'E-Learning (LearnXa)',
      description: 'Learn digital skills and earn certificates through online courses.',
      icon: CreditCard,
      color: 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100',
      // href: '/services/jamb',
      href: '/e-learning',
      hasCustomIcon: true, // Flag for using JAMB image
    },
    // {
    //   title: 'JAMB PIN',
    //   description: 'Purchase JAMB e-PIN instantly',
    //   icon: CreditCard,
    //   color: 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100',
    //   // href: '/services/jamb',
    //   href: '/jamb',
    //   hasCustomIcon: true, // Flag for using JAMB image
    // },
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

            {/* CTA Buttons - Conditional based on auth state */}
            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              {isAuthenticated ? (
                <Button 
                  size="lg" 
                  asChild 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
                >
                  <Link href="/dashboard">
                    Continue Checking <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button 
                    size="lg" 
                    asChild 
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
                  >
                    <Link href="/register">
                      Get Started <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button 
                    variant="outline" 
                    size="lg" 
                    asChild 
                    className="border-2 px-8 h-12 sm:h-14 text-base sm:text-lg hover:bg-blue-50 hover:border-blue-300"
                  >
                    <Link href="/login">
                      Login
                    </Link>
                  </Button>
                </>
              )}
            </div>

            {/* Quick Stats */}
            {/* <div className="flex flex-wrap gap-8 pt-6 border-t border-slate-200">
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
            </div> */}
          </div>

          {/* Right Column - Services Grid */}
          <div className="order-1 lg:order-2">
            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search services..."
                  className="w-full h-12 sm:h-14 px-5 pr-12 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-base shadow-sm transition-colors"
                />
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              </div>
            </div>

            {/* Services Grid - 3 columns on desktop, 2 on mobile */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {services.map((service, index) => (
                <Link key={index} href={service.href}>
                  <Card 
                    className="group hover:shadow-lg transition-all duration-300 border-2 border-slate-100 hover:border-blue-200 cursor-pointer h-full"
                  >
                    <CardContent className="p-4 sm:p-5 flex flex-col h-full">
                      {/* Icon */}
                      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg ${service.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300`}>
                        {service.hasCustomIcon && service.title === 'JAMB PIN' ? (
                          <Image
                            src="/assets/img/services/jamb.png"
                            alt="JAMB"
                            width={24}
                            height={24}
                            className="h-5 w-5 sm:h-6 sm:w-6 object-contain"
                            onError={(e) => {
                              // Fallback to icon if image fails to load
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.nextElementSibling?.classList.remove('hidden');
                            }}
                          />
                        ) : null}
                        <service.icon className={`h-5 w-5 sm:h-6 sm:w-6 ${service.hasCustomIcon ? 'hidden' : ''}`} />
                      </div>
                      
                      {/* Title */}
                      <h3 className="font-bold text-slate-900 mb-1.5 text-sm sm:text-base leading-tight">
                        {service.title}
                      </h3>
                      
                      {/* Description */}
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">
                        {service.description}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Call to Action below cards */}
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl text-center">
              <p className="text-sm text-slate-700 mb-2">
                <span className="font-semibold">Multi-tenant SaaS Platform</span> - Perfect for schools and organizations
              </p>
              <Link href="/pricing" className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center">
                View Pricing <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}