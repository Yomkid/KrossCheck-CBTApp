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
  CreditCard,
  Video,
  ClipboardList,
  BarChart3,
  Target,
  MessageCircle,
  FolderKanban,
  Award,
  Calendar,
  Clock,
  Users,
  Share2
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext'

export function Launchpad() {
  // Use your actual AuthContext
  const { user } = useAuth();
  const isAuthenticated = !!user;

  const courseFeatures = [
    { title: 'Live Sessions', icon: Video, color: 'bg-blue-50 text-blue-600' },
    { title: 'Assignments', icon: ClipboardList, color: 'bg-green-50 text-green-600' },
    { title: 'Exams', icon: FileText, color: 'bg-purple-50 text-purple-600' },
    { title: 'Progress tracking', icon: BarChart3, color: 'bg-orange-50 text-orange-600' },
    { title: 'Accountability', icon: Target, color: 'bg-red-50 text-red-600' },
    { title: 'Discussion Forum | Threads', icon: MessageCircle, color: 'bg-indigo-50 text-indigo-600' },
    { title: 'Projects', icon: FolderKanban, color: 'bg-pink-50 text-pink-600' },
    { title: 'Certificate of Completion', icon: Award, color: 'bg-yellow-50 text-yellow-600' },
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
        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 items-start">
          {/* Left Column - Text Content */}
          <div className="order-1 lg:order-1">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-900 leading-tight mb-6">
              <span className="text-blue-600">21-DAY</span> FREE Web Development Launchpad<span className="bg-blue-600 text-white text-sm p-1 ml-2 align-top">1.0</span>
            </h1>

            <p className="text-lg sm:text-xl text-blue-600 mb-8 leading-relaxed max-w-2xl">
              Build and Launch Your First Website As a Beginner!
            </p>





            {/* CTA Button - ENROLL button */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                size="lg"
                asChild
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
              >
                <Link href="/dashboard/elearning/courses/aafa4381-c9cc-405e-91c9-ca652dc6ddc6">
                  ENROLL NOW! <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Right Column - Image */}
          <div className="order-2 lg:order-2">
            {/* Course Features Grid */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">What's Inside:</h2>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-2 gap-3">
                {courseFeatures.map((feature, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg ${feature.color} flex items-center justify-center flex-shrink-0`}>
                      <feature.icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm text-slate-700 font-medium">{feature.title}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Course Details */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 mb-6 border border-blue-200">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Laptop className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">Venue:</span>
                    <span className="text-slate-700 ml-2">KrossCheck E-Learning platform (Online)</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">Date:</span>
                    <span className="text-slate-700 ml-2">Sunday May 31, 2026 to Saturday June 20, 2026.</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">Time:</span>
                    <span className="text-slate-700 ml-2">8PM - 9PM WAT (Live Session Everyday)</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-red-600">Only 20 Slots Available</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Media Requirement */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6">
              <div className="flex items-start gap-3">
                <Share2 className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-slate-800 font-semibold mb-1">IMPORTANT:</p>
                  <p className="text-sm text-slate-700">
                    Post daily progress on your social media networks and tag <span className="font-semibold text-blue-600">@krosscheckapp</span> and <span className="font-semibold text-blue-600">@learnxa</span> with your daily results, progress and photos and what you learn each day using hashtag <span className="font-semibold text-amber-700">#21DayWebDevLaunchpad</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}