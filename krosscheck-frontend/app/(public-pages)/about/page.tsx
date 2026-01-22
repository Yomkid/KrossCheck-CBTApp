// src/app/about/page.tsx
'use client';

import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Target,
  Eye,
  Heart,
  Users,
  Zap,
  Shield,
  Award,
  TrendingUp,
  CheckCircle,
  ArrowRight,
  Laptop,
  BookOpen,
  GraduationCap,
  Building2,
  Globe,
  Sparkles
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default function AboutPage() {
  const stats = [
    { value: '10,000+', label: 'Active Students', icon: Users },
    { value: '500+', label: 'Institutions', icon: Building2 },
    { value: '99.9%', label: 'Uptime', icon: Zap },
    { value: '1M+', label: 'Tests Completed', icon: Award },
  ];

  const values = [
    {
      icon: Target,
      title: 'Excellence',
      description: 'We strive for excellence in everything we do, delivering high-quality solutions that exceed expectations.',
      color: 'bg-blue-50 text-blue-600',
    },
    {
      icon: Heart,
      title: 'Student-Centric',
      description: 'Students are at the heart of our mission. Every feature is designed with their success in mind.',
      color: 'bg-red-50 text-red-600',
    },
    {
      icon: Shield,
      title: 'Integrity',
      description: 'We maintain the highest standards of integrity in all our operations and interactions.',
      color: 'bg-green-50 text-green-600',
    },
    {
      icon: Sparkles,
      title: 'Innovation',
      description: 'We continuously innovate to provide cutting-edge solutions for modern educational challenges.',
      color: 'bg-purple-50 text-purple-600',
    },
    {
      icon: Users,
      title: 'Collaboration',
      description: 'We believe in the power of collaboration between students, educators, and institutions.',
      color: 'bg-orange-50 text-orange-600',
    },
    {
      icon: TrendingUp,
      title: 'Growth',
      description: 'We are committed to continuous growth and improvement, both for our platform and our users.',
      color: 'bg-indigo-50 text-indigo-600',
    },
  ];

  const team = [
    {
      name: 'Leadership Team',
      description: 'Experienced educators and technologists driving innovation',
      icon: Users,
    },
    {
      name: 'Development Team',
      description: 'Skilled engineers building robust and scalable solutions',
      icon: Laptop,
    },
    {
      name: 'Support Team',
      description: 'Dedicated professionals ensuring smooth user experience',
      icon: Heart,
    },
  ];

  const milestones = [
    {
      year: '2020',
      title: 'Founded',
      description: 'KrossCheck was founded with a vision to revolutionize educational assessments in Nigeria.',
    },
    {
      year: '2021',
      title: 'First 100 Schools',
      description: 'Reached our first milestone of 100 educational institutions using our platform.',
    },
    {
      year: '2022',
      title: 'Multi-Tenant Launch',
      description: 'Launched our enterprise multi-tenant SaaS platform for organizations.',
    },
    {
      year: '2023',
      title: 'National Expansion',
      description: 'Expanded services nationwide with 500+ institutions and 10,000+ active users.',
    },
    {
      year: '2024',
      title: 'Innovation Award',
      description: 'Recognized as a leading EdTech platform in Nigeria with multiple awards.',
    },
    {
      year: '2025',
      title: 'International Growth',
      description: 'Expanding services across West Africa with new partnerships and features.',
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden bg-gradient-to-br from-blue-50 via-white to-slate-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-900 mb-6">
              Empowering Education Through{' '}
              <span className="text-blue-600">Technology</span>
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl text-slate-600 leading-relaxed mb-8">
              KrossCheck is a comprehensive multi-tenant SaaS platform revolutionizing 
              educational assessments and academic services across Nigeria.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild className="bg-blue-600 hover:bg-blue-700 text-white">
                <Link href="/register">
                  Get Started <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="border-2">
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 md:py-20 bg-white border-y border-slate-200">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-100 text-blue-600 mb-4">
                  <stat.icon className="h-6 w-6" />
                </div>
                <div className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
                  {stat.value}
                </div>
                <div className="text-sm md:text-base text-slate-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 md:py-24 bg-slate-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-2 gap-8 md:gap-12">
              {/* Mission */}
              <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white">
                <CardContent className="p-8 md:p-10">
                  <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center mb-6">
                    <Target className="h-8 w-8" />
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                    Our Mission
                  </h2>
                  <p className="text-slate-700 leading-relaxed text-base md:text-lg">
                    To revolutionize educational assessments in Nigeria by providing accessible, 
                    secure, and innovative computer-based testing solutions that empower students, 
                    educators, and institutions to achieve excellence.
                  </p>
                </CardContent>
              </Card>

              {/* Vision */}
              <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-white">
                <CardContent className="p-8 md:p-10">
                  <div className="w-16 h-16 rounded-2xl bg-purple-600 text-white flex items-center justify-center mb-6">
                    <Eye className="h-8 w-8" />
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                    Our Vision
                  </h2>
                  <p className="text-slate-700 leading-relaxed text-base md:text-lg">
                    To become Africa's leading educational technology platform, setting the 
                    standard for digital assessments and academic services while fostering 
                    a culture of continuous learning and innovation.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-16 md:py-24 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
                Our Story
              </h2>
              <p className="text-lg md:text-xl text-slate-600">
                A journey of innovation and impact in education
              </p>
            </div>

            <div className="prose prose-lg max-w-none">
              <p className="text-slate-700 leading-relaxed mb-6">
                KrossCheck was born from a simple observation: students across Nigeria were facing 
                unnecessary barriers in accessing quality educational assessments and academic services. 
                Traditional systems were outdated, inefficient, and often inaccessible.
              </p>
              <p className="text-slate-700 leading-relaxed mb-6">
                In 2020, our founders—a team of passionate educators and technologists—came together 
                with a vision to change this. We built KrossCheck as a comprehensive platform that would 
                not only provide computer-based testing but also offer a suite of services including 
                course eligibility checking, past questions, project materials, and JAMB PIN services.
              </p>
              <p className="text-slate-700 leading-relaxed mb-6">
                Today, KrossCheck serves over 500 educational institutions and 10,000+ students across 
                Nigeria. Our multi-tenant SaaS platform enables schools and organizations to deliver 
                secure, reliable, and efficient assessments while providing students with the tools they 
                need to succeed.
              </p>
              <p className="text-slate-700 leading-relaxed">
                But we're just getting started. With continuous innovation and a commitment to excellence, 
                we're expanding our reach and capabilities to serve the entire African continent.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="py-16 md:py-24 bg-slate-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
                Our Core Values
              </h2>
              <p className="text-lg md:text-xl text-slate-600">
                The principles that guide everything we do
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {values.map((value, index) => (
                <Card key={index} className="border-2 hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-6 md:p-8">
                    <div className={`w-14 h-14 rounded-xl ${value.color} flex items-center justify-center mb-4`}>
                      <value.icon className="h-7 w-7" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-3">
                      {value.title}
                    </h3>
                    <p className="text-slate-600 leading-relaxed">
                      {value.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Timeline/Milestones */}
      <section className="py-16 md:py-24 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
                Our Journey
              </h2>
              <p className="text-lg md:text-xl text-slate-600">
                Key milestones in our growth story
              </p>
            </div>

            <div className="relative">
              {/* Vertical line */}
              <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 h-full w-0.5 bg-slate-200"></div>

              <div className="space-y-8 md:space-y-12">
                {milestones.map((milestone, index) => (
                  <div
                    key={index}
                    className={`relative flex items-center ${
                      index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
                    }`}
                  >
                    {/* Content */}
                    <div className={`flex-1 ${index % 2 === 0 ? 'md:pr-12' : 'md:pl-12'}`}>
                      <Card className="border-2 hover:shadow-lg transition-all duration-300">
                        <CardContent className="p-6">
                          <div className="text-sm font-semibold text-blue-600 mb-2">
                            {milestone.year}
                          </div>
                          <h3 className="text-xl font-bold text-slate-900 mb-2">
                            {milestone.title}
                          </h3>
                          <p className="text-slate-600 leading-relaxed">
                            {milestone.description}
                          </p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Center dot */}
                    <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 w-4 h-4 rounded-full bg-blue-600 border-4 border-white shadow-lg"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16 md:py-24 bg-slate-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
                Meet Our Team
              </h2>
              <p className="text-lg md:text-xl text-slate-600">
                Passionate professionals dedicated to your success
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 md:gap-8">
              {team.map((member, index) => (
                <Card key={index} className="border-2 text-center hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-8">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-4">
                      <member.icon className="h-10 w-10 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">
                      {member.name}
                    </h3>
                    <p className="text-slate-600">
                      {member.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center mt-12">
              <p className="text-slate-600 mb-6">
                Want to join our team and make an impact in education?
              </p>
              <Button variant="outline" size="lg" asChild className="border-2">
                <Link href="/careers">
                  View Open Positions <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-blue-600 to-blue-700 text-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Ready to Transform Your Educational Experience?
            </h2>
            <p className="text-lg md:text-xl text-blue-100 mb-8">
              Join thousands of students and hundreds of institutions already using KrossCheck.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-white text-blue-600 hover:bg-slate-100"
                asChild
              >
                <Link href="/register">
                  Get Started Free <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-white text-white hover:bg-white hover:text-blue-600"
                asChild
              >
                <Link href="/contact">Schedule a Demo</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}