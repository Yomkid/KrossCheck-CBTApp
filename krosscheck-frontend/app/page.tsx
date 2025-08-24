import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Image
            src="/assets/logos/logo.png"
            alt="KrossCheck Logo"
            width={32}
            height={32}
            className="h-8 w-auto"
          />
        </div>
        <div className="hidden md:flex items-center space-x-8">
          <Link href="#features" className="text-slate-600 hover:text-blue-600 transition-colors">
            Features
          </Link>
          <Link href="#pricing" className="text-slate-600 hover:text-blue-600 transition-colors">
            Pricing
          </Link>
          <Link
            href="#testimonials"
            className="text-slate-600 hover:text-blue-600 transition-colors"
          >
            Testimonials
          </Link>
        </div>
        <div className="flex items-center space-x-4">
          <Button variant="ghost" asChild>
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">
              Get Started <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20 md:py-32">
        <div className="flex flex-col md:flex-row items-center">
          <div className="md:w-1/2 mb-12 md:mb-0">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-800 leading-tight mb-6">
              Modern Computer-Based Testing <span className="text-blue-600">Platform</span>
            </h1>
            <p className="text-lg text-slate-600 mb-8 max-w-lg">
              KrossCheck provides educators with powerful tools to create, administer, and analyze
              exams with ease. Transform your assessment process today.
            </p>
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Start Free Trial <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="#demo">Watch Demo</Link>
              </Button>
            </div>
          </div>
          <div className="md:w-1/2">
            <div className="relative">
              <div className="absolute -top-6 -left-6 w-full h-full rounded-2xl bg-blue-100 -z-10"></div>
              <div className="relative rounded-2xl overflow-hidden shadow-xl border border-slate-200">
                <Image
                  src="/assets/img/dashboard-preview.png"
                  alt="KrossCheck Dashboard Preview"
                  className="w-full h-auto"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted By Section */}
      <section className="bg-slate-50 py-12">
        <div className="container mx-auto px-6">
          <p className="text-center text-slate-500 mb-8">
            Trusted by educational institutions worldwide
          </p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16">
            {['university1', 'university2', 'school1', 'academy1', 'institute1'].map((logo) => (
              <Image
                key={logo}
                src={`/logos/${logo}.png`}
                alt={`${logo} logo`}
                className="h-8 opacity-60 hover:opacity-100 transition-opacity"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-6 py-20 md:py-32">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">Powerful Features</h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Everything you need to create, manage, and analyze computer-based tests
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 text-white py-20">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to transform your testing process?
          </h2>
          <p className="text-lg mb-8 max-w-2xl mx-auto opacity-90">
            Join thousands of educators using KrossCheck to save time and improve student outcomes.
          </p>
          <Button size="lg" variant="default" asChild>
            <Link href="/signup">
              Get Started for Free <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Image
                  src="/assets/logos/logo.png"
                  alt="KrossCheck Logo"
                  width={32}
                  height={32}
                  className="h-8 w-auto"
                />
              </div>
              <p className="text-sm">
                The modern computer-based testing platform for educators and institutions.
              </p>
            </div>
            <div>
              <h3 className="text-white font-medium mb-4">Product</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="#features" className="hover:text-white transition-colors">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href="#pricing" className="hover:text-white transition-colors">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Integrations
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-white font-medium mb-4">Resources</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Documentation
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Guides
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Blog
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-white font-medium mb-4">Company</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Careers
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm">© 2023 KrossCheck. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Link href="#" className="hover:text-white transition-colors">
                Privacy
              </Link>
              <Link href="#" className="hover:text-white transition-colors">
                Terms
              </Link>
              <Link href="#" className="hover:text-white transition-colors">
                Cookies
              </Link>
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
    description:
      'Easily create tests with multiple question types including multiple choice, true/false, and essays.',
    icon: <Icons.exam className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Question Bank',
    description: 'Build a reusable library of questions to quickly assemble future exams.',
    icon: <Icons.question className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Auto-Grading',
    description:
      'Save time with automatic grading for objective questions and streamlined grading for essays.',
    icon: <Icons.report className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Analytics Dashboard',
    description:
      'Gain insights with detailed performance analytics at both individual and class levels.',
    icon: <Icons.dashboard className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'Secure Testing',
    description: 'Browser lockdown and proctoring tools to maintain exam integrity.',
    icon: <Icons.shield className="h-6 w-6 text-blue-600" />,
  },
  {
    title: 'API Access',
    description: 'Integrate with your existing systems using our developer-friendly API.',
    icon: <Icons.code className="h-6 w-6 text-blue-600" />,
  },
]

function FeatureCard({
  title,
  description,
  icon,
}: {
  title: string
  description: string
  icon: React.ReactNode
}) {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-slate-100">
      <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-slate-800 mb-2">{title}</h3>
      <p className="text-slate-600">{description}</p>
    </div>
  )
}
