'use client'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { ArrowRight, Menu, X } from 'lucide-react'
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Navigation */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled
            ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-slate-200'
            : 'bg-transparent'
          }`}
      >
        <div className="container mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2 z-50">
            <Icons.logo />
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8">
            <Link
              href="#features"
              className="text-slate-600 hover:text-blue-600 transition-colors duration-200 font-medium"
            >
              Features
            </Link>
            <Link
              href="#pricing"
              className="text-slate-600 hover:text-blue-600 transition-colors duration-200 font-medium"
            >
              Pricing
            </Link>
            <Link
              href="#testimonials"
              className="text-slate-600 hover:text-blue-600 transition-colors duration-200 font-medium"
            >
              Testimonials
            </Link>
          </div>

          {/* Desktop Auth Buttons */}
          <div className="hidden lg:flex items-center space-x-4">
            <Button variant="ghost" asChild className="text-slate-600 hover:text-blue-600">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
              <Link href="/signup">
                Get Started <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors z-50"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          {/* Mobile Menu Overlay */}
          {isMobileMenuOpen && (
            <div
              className="lg:hidden fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          {/* Mobile Menu */}
          <div
            className={`lg:hidden fixed top-0 right-0 h-full w-80 max-w-full bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-40 ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
              }`}
          >
            <div className="flex flex-col h-full pt-20 pb-8 px-6">
              {/* Mobile Navigation Links */}
              <div className="flex flex-col space-y-6 mb-8">
                <Link
                  href="#features"
                  className="text-lg font-medium text-slate-800 hover:text-blue-600 transition-colors py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Features
                </Link>
                <Link
                  href="#pricing"
                  className="text-lg font-medium text-slate-800 hover:text-blue-600 transition-colors py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Pricing
                </Link>
                <Link
                  href="#testimonials"
                  className="text-lg font-medium text-slate-800 hover:text-blue-600 transition-colors py-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Testimonials
                </Link>
              </div>

              {/* Mobile Auth Buttons */}
              <div className="flex flex-col space-y-4 mt-auto">
                <Button variant="outline" asChild className="w-full">
                  <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>
                    Sign In
                  </Link>
                </Button>
                <Button asChild className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                  <Link href="/signup" onClick={() => setIsMobileMenuOpen(false)}>
                    Get Started <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 pb-16 md:pt-32 md:pb-24 lg:py-32">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center">
            {/* Hero Content */}
            <div className="lg:w-1/2 mb-12 lg:mb-0 text-center lg:text-left">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 leading-tight mb-6">
                Modern Computer-Based{' '}
                <span className="text-blue-600 bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
                  Testing Platform
                </span>
              </h1>
              <p className="text-lg md:text-xl text-slate-600 mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed">
                KrossCheck provides educators with powerful tools to create, administer, and analyze
                exams with ease. Transform your assessment process today.
              </p>
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 justify-center lg:justify-start">
                <Button size="lg" asChild className="bg-blue-600 hover:bg-blue-700 text-white px-8">
                  <Link href="/register">
                    Start Free Trial <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild className="px-8">
                  <Link href="#demo">Watch Demo</Link>
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="mt-12 flex flex-col sm:flex-row items-center justify-center lg:justify-start space-y-4 sm:space-y-0 sm:space-x-8 text-sm text-slate-500">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Free 14-day trial</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Setup in 5 minutes</span>
                </div>
              </div>
            </div>

            {/* Hero Image */}
            <div className="lg:w-1/2">
              <div className="relative max-w-2xl mx-auto">
                <div className="absolute -top-4 -left-4 -right-4 -bottom-4 rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-100 -z-10"></div>
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200 transform hover:scale-[1.02] transition-transform duration-300">
                  <Image
                    src="/assets/img/dashboard-preview.png"
                    alt="KrossCheck Dashboard Preview"
                    className="w-full h-auto"
                    width={600}
                    height={400}
                    priority
                  />
                </div>

                {/* Floating Elements */}
                <div className="absolute -bottom-6 -right-6 bg-white rounded-2xl shadow-lg p-4 border border-slate-200 hidden md:block">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                      <Icons.shield className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Secure Testing</p>
                      <p className="text-sm text-slate-600">Active proctoring</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted By Section */}
      <section className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
              Trusted by educators worldwide
            </p>
          </div>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12 opacity-60">
            {/* Add your trusted brand logos here */}
            <div className="text-slate-400 text-lg font-semibold">University Partners</div>
            <div className="text-slate-400 text-lg font-semibold">Education Centers</div>
            <div className="text-slate-400 text-lg font-semibold">Schools</div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 md:py-32 bg-white">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-16 max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 mb-6">
              Powerful Features for Modern Education
            </h2>
            <p className="text-lg md:text-xl text-slate-600 leading-relaxed">
              Everything you need to create, manage, and analyze computer-based tests with
              enterprise-grade security and ease of use.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {features.map((feature, index) => (
              <FeatureCard key={feature.title} {...feature} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-20 md:py-24">
        <div className="container mx-auto px-4 sm:px-6 text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6">
              Ready to transform your testing process?
            </h2>
            <p className="text-lg md:text-xl mb-8 opacity-90 leading-relaxed">
              Join thousands of educators using KrossCheck to save time and improve student outcomes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-white text-blue-600 hover:bg-slate-100 px-8 text-base font-semibold h-12"
                asChild
              >
                <Link href="/signup">
                  Get Started for Free <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-white text-white hover:bg-white/10 px-8 h-12"
                asChild
              >
                <Link href="#demo">Schedule a Demo</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-8 md:gap-12">
            <div className="lg:col-span-1">
              <div className="flex items-center space-x-3 mb-6">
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
              <p className="text-slate-400 leading-relaxed mb-6">
                The modern computer-based testing platform for educators and institutions worldwide.
              </p>
              <div className="flex space-x-4">
                {/* Add social media icons here */}
                <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center hover:bg-slate-700 transition-colors cursor-pointer">
                  <span className="text-white text-sm">f</span>
                </div>
                <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center hover:bg-slate-700 transition-colors cursor-pointer">
                  <span className="text-white text-sm">t</span>
                </div>
                <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center hover:bg-slate-700 transition-colors cursor-pointer">
                  <span className="text-white text-sm">in</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-white font-semibold text-lg mb-6">Product</h3>
              <ul className="space-y-4">
                {['Features', 'Pricing', 'Integrations', 'Updates'].map((item) => (
                  <li key={item}>
                    <Link href="#" className="hover:text-white transition-colors duration-200">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-white font-semibold text-lg mb-6">Resources</h3>
              <ul className="space-y-4">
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
              <h3 className="text-white font-semibold text-lg mb-6">Company</h3>
              <ul className="space-y-4">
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

          <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-slate-500 mb-4 md:mb-0">
              © 2024 KrossCheck. All rights reserved.
            </p>
            <div className="flex space-x-6 text-sm">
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

const features = [
  {
    title: 'Exam Creation',
    description: 'Easily create tests with multiple question types including multiple choice, true/false, and essays with our intuitive drag-and-drop interface.',
    icon: <Icons.exam className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Question Bank',
    description: 'Build a reusable library of questions to quickly assemble future exams. Organize by subject, difficulty, and learning objectives.',
    icon: <Icons.question className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Auto-Grading',
    description: 'Save time with automatic grading for objective questions and streamlined grading workflow for essays with AI-assisted scoring.',
    icon: <Icons.report className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Analytics Dashboard',
    description: 'Gain deep insights with detailed performance analytics at individual, class, and institutional levels with interactive reports.',
    icon: <Icons.dashboard className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Secure Testing',
    description: 'Maintain exam integrity with browser lockdown, live proctoring, and AI monitoring to prevent cheating during assessments.',
    icon: <Icons.shield className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'API Access',
    description: 'Integrate seamlessly with your existing systems using our developer-friendly REST API and webhook support.',
    icon: <Icons.code className="h-6 w-6 text-blue-600" />,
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
      className="group bg-white p-6 md:p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-blue-100 hover:-translate-y-2"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      <div className="w-14 h-14 rounded-2xl bg-blue-50 group-hover:bg-blue-100 flex items-center justify-center mb-6 transition-colors duration-300">
        {icon}
      </div>
      <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-4">{title}</h3>
      <p className="text-slate-600 leading-relaxed">{description}</p>
    </div>
  )
}