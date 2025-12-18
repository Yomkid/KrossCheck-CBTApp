'use client'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { ArrowRight, Menu, X, CheckCircle2, Building2, Users, BarChart3, Lock, Zap, Globe } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect } from 'react'

export default function Home() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation - Same as before */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-white shadow-md'
            : 'bg-white/95 backdrop-blur-sm'
        }`}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2 z-50">
            <Icons.logo />
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-10">
            <Link
              href="#features"
              className="text-slate-700 hover:text-blue-600 transition-colors duration-200 font-medium text-sm"
            >
              Features
            </Link>
            <Link
              href="#business"
              className="text-slate-700 hover:text-blue-600 transition-colors duration-200 font-medium text-sm"
            >
              Business
            </Link>
            <Link
              href="#about"
              className="text-slate-700 hover:text-blue-600 transition-colors duration-200 font-medium text-sm"
            >
              About
            </Link>
          </div>

          {/* Desktop Auth Buttons */}
          <div className="hidden lg:flex items-center space-x-3">
            <Button variant="ghost" asChild className="text-slate-700 hover:text-blue-600 hover:bg-blue-50">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
              <Link href="/register">
                Register <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors z-50"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          {/* Mobile Menu Overlay */}
          {isMobileMenuOpen && (
            <div
              className="lg:hidden fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          {/* Mobile Menu */}
          <div
            className={`lg:hidden fixed top-0 right-0 h-full w-full max-w-sm bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-40 ${
              isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            <div className="flex flex-col h-full pt-20 pb-8 px-6">
              {/* Mobile Navigation Links */}
              <div className="flex flex-col space-y-1 mb-8">
                <Link
                  href="#features"
                  className="text-lg font-medium text-slate-800 hover:text-blue-600 hover:bg-blue-50 transition-colors py-3 px-4 rounded-lg"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Features
                </Link>
                <Link
                  href="#business"
                  className="text-lg font-medium text-slate-800 hover:text-blue-600 hover:bg-blue-50 transition-colors py-3 px-4 rounded-lg"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Business
                </Link>
                <Link
                  href="#about"
                  className="text-lg font-medium text-slate-800 hover:text-blue-600 hover:bg-blue-50 transition-colors py-3 px-4 rounded-lg"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  About
                </Link>
              </div>

              {/* Mobile Auth Buttons */}
              <div className="flex flex-col space-y-3 mt-auto">
                <Button variant="outline" asChild className="w-full h-12 text-base border-2">
                  <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>
                    Sign In
                  </Link>
                </Button>
                <Button asChild className="w-full h-12 text-base bg-blue-600 hover:bg-blue-700 text-white shadow-md">
                  <Link href="/register" onClick={() => setIsMobileMenuOpen(false)}>
                    Register <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Redesigned Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-24 md:pb-20 lg:pt-28 lg:pb-24 overflow-hidden min-h-[90vh] flex items-center">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/assets/img/dashboard-preview.png" // You'll need to add this image
            alt="Background"
            fill
            className="object-cover opacity-5"
            priority
          />
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 via-white to-slate-50/30"></div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center">
            {/* Left Column - Text Content */}
            <div className="order-2 lg:order-1">
              <div className="inline-flex items-center space-x-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <CheckCircle2 className="h-4 w-4" />
                <span>Modern Testing Platform</span>
              </div>
              
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-slate-900 leading-tight mb-6">
                Computer-Based Testing
                <span className="block text-blue-600 mt-2">Made Simple</span>
              </h1>
              
              <p className="text-lg sm:text-xl md:text-2xl text-slate-600 mb-8 md:mb-10 leading-relaxed max-w-2xl">
                KrossCheck empowers educators with powerful tools to create, administer, and analyze exams seamlessly.
              </p>

              {/* Key Features List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 md:mb-10">
                {[
                  'Auto-grading & instant feedback',
                  'Secure proctoring features',
                  'Detailed analytics dashboard',
                  'Question bank with 50K+ questions',
                  'Multi-language support',
                  '24/7 customer support'
                ].map((feature, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="text-slate-700 font-medium">{feature}</span>
                  </div>
                ))}
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg" 
                  asChild 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 sm:h-14 text-base sm:text-lg shadow-lg hover:shadow-xl transition-shadow w-full sm:w-auto"
                >
                  <Link href="/register">
                    Start Free Trial <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button 
                  variant="outline" 
                  size="lg" 
                  asChild 
                  className="px-8 h-12 sm:h-14 text-base sm:text-lg border-2 hover:bg-blue-50 hover:border-blue-300 w-full sm:w-auto"
                >
                  <Link href="#features">
                    Watch Demo
                  </Link>
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="mt-8 md:mt-12 pt-6 border-t border-slate-200">
                <p className="text-sm text-slate-500 mb-4">Trusted by educators worldwide</p>
                <div className="flex flex-wrap items-center gap-6">
                  <div className="text-center">
                    <div className="text-2xl md:text-3xl font-bold text-blue-600">50K+</div>
                    <div className="text-xs text-slate-600">Active Users</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl md:text-3xl font-bold text-blue-600">200+</div>
                    <div className="text-xs text-slate-600">Institutions</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl md:text-3xl font-bold text-blue-600">99.9%</div>
                    <div className="text-xs text-slate-600">Uptime</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Dashboard Image */}
            <div className="order-1 lg:order-2 relative">
              <div className="relative">
                {/* Main Dashboard Image */}
                <div className="relative rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl border-8 border-white transform lg:translate-x-8">
                  <Image
                    src="/assets/img/dashboard-preview.png"
                    alt="KrossCheck Dashboard Preview"
                    width={800}
                    height={600}
                    className="w-full h-auto"
                    priority
                  />
                </div>

                {/* Floating Stats Card */}
                <div className="absolute -bottom-4 -left-4 bg-white rounded-xl shadow-2xl p-4 md:p-6 max-w-[280px] border border-slate-200">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <BarChart3 className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-slate-900">85%</div>
                      <div className="text-sm text-slate-600">Average Score</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">Students show consistent improvement with KrossCheck analytics</p>
                </div>

                {/* Floating Notification */}
                <div className="absolute -top-4 -right-4 bg-blue-600 text-white rounded-xl shadow-2xl p-3 md:p-4 max-w-[220px]">
                  <div className="flex items-center space-x-2 mb-2">
                    <Zap className="h-4 w-4" />
                    <span className="text-sm font-semibold">Test Completed!</span>
                  </div>
                  <p className="text-xs opacity-90">Results ready in 2 minutes</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The rest of your sections remain the same */}
      {/* Stats Section */}
      <section className="py-12 md:py-16 bg-slate-50 border-y border-slate-200">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl md:text-4xl lg:text-5xl font-bold text-blue-600 mb-2">
                  {stat.value}
                </div>
                <div className="text-sm md:text-base text-slate-600 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 md:py-24 lg:py-32 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 md:mb-16 max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-4 md:mb-6">
              Everything You Need
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-slate-600 leading-relaxed">
              Powerful features designed for modern education with enterprise-grade security.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {features.map((feature, index) => (
              <FeatureCard key={feature.title} {...feature} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* Business Section */}
      <section id="business" className="py-16 md:py-24 lg:py-32 bg-slate-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-4 md:mb-6">
                Built for Organizations
              </h2>
              <p className="text-base sm:text-lg md:text-xl text-slate-600 leading-relaxed max-w-3xl mx-auto">
                Scale your testing infrastructure with enterprise features and dedicated support.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center mb-12 md:mb-16">
              <div>
                <div className="space-y-6">
                  {businessFeatures.map((feature) => (
                    <div key={feature.title} className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                        {feature.icon}
                      </div>
                      <div>
                        <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2">{feature.title}</h3>
                        <p className="text-slate-600 leading-relaxed">{feature.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 lg:p-10 border border-slate-200">
                <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6">Ready to Scale?</h3>
                <p className="text-slate-600 mb-8 leading-relaxed">
                  Register your organization and get access to advanced features, dedicated support, and custom integrations.
                </p>
                <ul className="space-y-4 mb-8">
                  {['Multi-user management', 'Advanced analytics', 'Priority support', 'Custom integrations', 'Training sessions'].map((item) => (
                    <li key={item} className="flex items-center space-x-3">
                      <CheckCircle2 className="h-5 w-5 text-blue-600 flex-shrink-0" />
                      <span className="text-slate-700">{item}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild className="w-full h-12 md:h-14 bg-blue-600 hover:bg-blue-700 text-white text-base md:text-lg shadow-lg">
                  <Link href="/organization/register">
                    Register Organization <Building2 className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 text-white py-16 md:py-20 lg:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 md:mb-6">
              Transform Your Testing Process
            </h2>
            <p className="text-lg sm:text-xl md:text-2xl mb-8 md:mb-10 opacity-95 leading-relaxed">
              Join educators using KrossCheck to save time and improve outcomes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-white text-blue-600 hover:bg-slate-100 px-8 h-12 md:h-14 text-base md:text-lg font-semibold shadow-xl w-full sm:w-auto"
                asChild
              >
                <Link href="/register">
                  Register Now <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-2 border-white text-white hover:bg-white hover:text-blue-600 px-8 h-12 md:h-14 text-base md:text-lg w-full sm:w-auto"
                asChild
              >
                <Link href="#features">Explore Features</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 md:py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center space-x-3 mb-4">
                <Image
                  src="/assets/logos/logo.png"
                  alt="KrossCheck Logo"
                  width={32}
                  height={32}
                  className="h-8 w-auto"
                  priority
                  unoptimized
                />
              </div>
              <p className="text-slate-400 leading-relaxed mb-6 text-sm">
                The modern computer-based testing platform for educators worldwide.
              </p>
            </div>

            <div>
              <h3 className="text-white font-semibold text-base mb-4">Product</h3>
              <ul className="space-y-3 text-sm">
                {['Features', 'Business', 'Security', 'Updates'].map((item) => (
                  <li key={item}>
                    <Link href="#" className="hover:text-white transition-colors duration-200">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-white font-semibold text-base mb-4">Resources</h3>
              <ul className="space-y-3 text-sm">
                {['Documentation', 'Guides', 'Blog', 'Support'].map((item) => (
                  <li key={item}>
                    <Link href="#" className="hover:text-white transition-colors duration-200">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-white font-semibold text-base mb-4">Company</h3>
              <ul className="space-y-3 text-sm">
                {['About', 'Careers', 'Contact', 'Partners'].map((item) => (
                  <li key={item}>
                    <Link href="#" className="hover:text-white transition-colors duration-200">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs md:text-sm text-slate-500">
              © 2024 KrossCheck. All rights reserved.
            </p>
            <div className="flex space-x-6 text-xs md:text-sm">
              {['Privacy', 'Terms', 'Cookies'].map((item) => (
                <Link
                  key={item}
                  href="#"
                  className="text-slate-500 hover:text-white transition-colors duration-200"
                >
                  {item}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

const stats = [
  { value: '50K+', label: 'Active Users' },
  { value: '1M+', label: 'Tests Created' },
  { value: '200+', label: 'Institutions' },
  { value: '99.9%', label: 'Uptime' },
]

const features = [
  {
    title: 'Exam Creation',
    description: 'Create tests with multiple question types using an intuitive interface. Build comprehensive assessments in minutes.',
    icon: <Icons.exam className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Question Bank',
    description: 'Build a reusable library of questions organized by subject, difficulty, and learning objectives.',
    icon: <Icons.question className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Auto-Grading',
    description: 'Save time with automatic grading for objective questions and streamlined workflows for essays.',
    icon: <Icons.report className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Analytics',
    description: 'Gain insights with detailed performance analytics at individual, class, and institutional levels.',
    icon: <BarChart3 className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Secure Testing',
    description: 'Maintain integrity with browser lockdown, live proctoring, and AI monitoring during assessments.',
    icon: <Lock className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'API Access',
    description: 'Integrate seamlessly with existing systems using our developer-friendly REST API.',
    icon: <Icons.code className="h-6 w-6 text-blue-600" />,
  },
]

const businessFeatures = [
  {
    title: 'Multi-User Management',
    description: 'Manage multiple administrators, educators, and departments from a single dashboard.',
    icon: <Users className="h-6 w-6 text-white" />,
  },
  {
    title: 'Advanced Analytics',
    description: 'Get comprehensive insights with custom reports and data exports for decision-making.',
    icon: <BarChart3 className="h-6 w-6 text-white" />,
  },
  {
    title: 'Global Infrastructure',
    description: 'Deploy worldwide with low-latency access and support for multiple languages.',
    icon: <Globe className="h-6 w-6 text-white" />,
  },
]

function FeatureCard({
  title,
  description,
  icon,
  index
}: {
  title: string
  description: string
  icon: React.ReactNode
  index: number
}) {
  return (
    <div
      className="group bg-white p-6 md:p-8 rounded-xl shadow-md hover:shadow-2xl transition-all duration-300 border border-slate-200 hover:border-blue-200 hover:-translate-y-1"
    >
      <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl bg-blue-50 group-hover:bg-blue-100 flex items-center justify-center mb-4 md:mb-6 transition-colors duration-300">
        {icon}
      </div>
      <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-3 md:mb-4">{title}</h3>
      <p className="text-sm md:text-base text-slate-600 leading-relaxed">{description}</p>
    </div>
  )
}