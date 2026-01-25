// src/app/(marketing)/jamb/page.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ChevronDown,
  ChevronUp,
  Smartphone,
  CreditCard,
  MapPin,
  CheckCircle,
  Phone,
  Mail,
  Globe,
  MessageCircle,
  GraduationCap,
  Users,
  BookOpen,
  Zap,
  Shield,
  Clock,
  ComputerIcon
} from 'lucide-react';
import Link from 'next/link';
import { XIcon } from 'lucide-react';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { FindPurchaseSearch } from '@/components/FindPurchaseReceipt';

export default function JAMBLandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const features = [
    {
      icon: Zap,
      title: 'Instant Delivery',
      description: 'Get your ePIN immediately after payment',
    },
    {
      icon: Shield,
      title: 'Secure Payment',
      description: 'Bank-grade security for all transactions',
    },
    {
      icon: Users,
      title: 'Agent Network',
      description: 'Visit any of our agents nationwide',
    },
    {
      icon: Clock,
      title: '24/7 Support',
      description: 'Always here to help you succeed',
    },
  ];

  const faqs = [
    {
      question: "Can I register multiple people from one mobile phone number?",
      answer: "Only one mobile phone number can be assigned to a candidate. This number will be tied to the candidate's name and will be used for all communication related to their Application/Examination."
    },
    {
      question: "What if I misplace my profile code?",
      answer: "To retrieve a lost profile code, SMS RESEND to 55019 from the number that was used to register."
    },
    {
      question: "What if I made a mistake with the candidate's name?",
      answer: "To correct this, SMS CORRECT Surname First-name Middle-name to 55019. For example: CORRECT Salako Tofunmi Fathia"
    },
    {
      question: "What if I lose my ePIN or it isn't sent to me?",
      answer: "SMS UTMEPIN or DEPIN to 55019 for Unified Tertiary Matriculation Exam (UTME) or Direct Entry (DE) respectively from the number used to register."
    },
    {
      question: "Where can I find accredited Computer Based Test centers?",
      answer: "The full list of accredited centers can be found at www.jamb.gov.ng/FAQs"
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <Navbar />

      {/* Hero Section - Left Aligned with Background Image */}
      <section className="relative bg-blue-950 text-white py-16 md:py-20 lg:py-24 overflow-hidden">
        {/* Background Image with Gradient Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: "url('/assets/img/jamb-hero.jpg')",
          }}
        >
          {/* Gradient overlay - strong on left, fades to right */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-950 via-blue-950/5 to-blue-950/1"></div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-2xl">
            {/* Badge */}
            <Badge className="mb-4 bg-yellow-400/20 text-yellow-300 border-yellow-400/30 px-4 py-1.5 text-xs font-medium inline-flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-yellow-400"></span>
              </span>
              JAMB 2026 Registration Now Open
            </Badge>

            <h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold mb-4 leading-tight">
              Get Your JAMB ePIN
              <span className="block text-yellow-400 mt-2">
                In Minutes
              </span>
            </h1>

            <p className="text-base md:text-lg text-blue-100 mb-6 leading-relaxed max-w-xl">
              Purchase your JAMB ePIN online instantly or visit any of our authorized agents nationwide. Fast, secure, and hassle-free.
            </p>

            {/* Price Range */}
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2 mb-6">
              <span className="text-sm text-blue-200">From</span>
              <span className="text-xl font-bold text-yellow-400">₦5,700</span>
              <span className="text-sm text-blue-200">to</span>
              <span className="text-xl font-bold text-yellow-400">₦8,700</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <Link href="/jamb/checkout">
                <Button
                  size="lg"
                  className="bg-yellow-400 hover:bg-yellow-500 text-blue-950 font-bold px-8 py-6 rounded-lg shadow-lg hover:shadow-xl transition-all"
                >
                  <CreditCard className="mr-2 h-5 w-5" />
                  Buy ePIN Now
                </Button>
              </Link>
              <Link href="/dashboard/sectors/1eb40424-ac95-433f-9afa-915bbcd7e364">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-white/40 hover:text-white hover:bg-white/10 font-semibold px-8 py-6 rounded-lg backdrop-blur-sm"
                >
                  <BookOpen className="mr-2 h-5 w-5" />
                  Practice JAMB Questions
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-blue-200">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <span>Secure Payment</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                <span>Instant Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>24/7 Support</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      {/* <section className="py-12 md:py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {features.map((feature, index) => (
              <Card key={index} className="border-none shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-bold mb-2 text-gray-900">{feature.title}</h3>
                  <p className="text-sm text-gray-600">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section> */}

      {/* How to Register Section */}
      <section className="py-5 md:py-5 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 text-gray-900">
            How to Register for JAMB UTME
          </h2>

          <div className="max-w-5xl mx-auto space-y-12">
            {/* Step 1 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="order-2 md:order-1">
                <div className="bg-primary text-white rounded-full w-14 h-14 flex items-center justify-center text-xl font-bold mb-4 shadow-lg">
                  1
                </div>
                <h3 className="text-2xl font-bold mb-3 text-gray-900">
                  SMS your name to 55019
                </h3>
                <p className="text-gray-600 mb-4">
                  Send your surname, first name and middle name (maximum 38 characters with 2 spaces)
                </p>
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <strong>Example:</strong> Salako Tofunmi Fathia
                  </p>
                </div>
              </div>
              <div className="order-1 md:order-2 flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg">
                  <Smartphone className="h-28 w-28 text-primary mx-auto" />
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-lg border-2 border-green-200">
                    <p className="text-sm text-gray-600 mb-2">Profile Code:</p>
                    <p className="text-2xl font-mono font-bold text-green-600">XXXXXXXXXX</p>
                  </div>
                </div>
              </div>
              <div>
                <div className="bg-primary text-white rounded-full w-14 h-14 flex items-center justify-center text-xl font-bold mb-4 shadow-lg">
                  2
                </div>
                <h3 className="text-2xl font-bold mb-3 text-gray-900">
                  Receive your Profile Code
                </h3>
                <p className="text-gray-600">
                  A 10-character code will be sent to your phone. Keep it safe - you'll need it to purchase your ePIN.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="order-2 md:order-1">
                <div className="bg-primary text-white rounded-full w-14 h-14 flex items-center justify-center text-xl font-bold mb-4 shadow-lg">
                  3
                </div>
                <h3 className="text-2xl font-bold mb-3 text-gray-900">
                  Purchase Your ePIN
                </h3>
                <p className="text-gray-600 mb-6">
                  Choose from ₦5,700 to ₦8,700 depending on your exam type (DE, UTME, or UTME with Mock)
                </p>

                <div className="space-y-3">
                  <Card className="border-2 border-primary/20 hover:border-primary/40 transition-colors">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <CreditCard className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-bold mb-2">Buy Online (Instant)</h4>
                          <p className="text-sm text-gray-600 mb-3">
                            Enter your profile code and pay with card - get ePIN immediately
                          </p>
                          <Link href="/jamb/checkout">
                            <Button className="w-full bg-primary hover:bg-primary/90">
                              Buy ePIN Online →
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <MapPin className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-bold mb-2">Visit Our Agents</h4>
                          <p className="text-sm text-gray-600 mb-3">
                            Find a KrossCheck agent near you with your profile code
                          </p>
                          <Link href="#agents">
                            <Button variant="outline" className="w-full">
                              Find Agent Near You
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
              <div className="order-1 md:order-2 flex justify-center">
                <div className="bg-gradient-to-br from-primary/5 to-blue-50 p-8 rounded-2xl shadow-lg border-2 border-primary/20">
                  <div className="text-center">
                    <div className="text-sm text-gray-600 mb-2">Pricing Range</div>
                    <div className="text-4xl font-bold text-primary mb-1">
                      ₦5,700
                    </div>
                    <div className="text-gray-500 text-sm mb-2">to</div>
                    <div className="text-4xl font-bold text-primary">
                      ₦8,700
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg">
                  <CheckCircle className="h-28 w-28 text-green-500 mx-auto" />
                </div>
              </div>
              <div>
                <div className="bg-primary text-white rounded-full w-14 h-14 flex items-center justify-center text-xl font-bold mb-4 shadow-lg">
                  4
                </div>
                <h3 className="text-2xl font-bold mb-3 text-gray-900">
                  Complete Registration
                </h3>
                <p className="text-gray-600 mb-4">
                  Visit an accredited CBT center or JAMB office with your ePIN and proof of payment to finalize your registration.
                </p>
                <Link href="https://www.jamb.gov.ng/FAQs" target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="gap-2">
                    <Globe className="h-4 w-4" />
                    Find CBT Centers
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-12">
            <Link href="/jamb/checkout">
              <Button
                size="lg"
                className="bg-primary hover:bg-primary/90 text-white font-bold px-10 py-6 rounded-lg shadow-lg"
              >
                <CreditCard className="mr-2 h-5 w-5" />
                Buy JAMB ePIN Now
              </Button>
            </Link>
            <Link href="/dashboard/sectors/1eb40424-ac95-433f-9afa-915bbcd7e364">
              <Button
                size="lg"
                variant="outline"
                className="font-semibold px-10 py-6 rounded-lg"
              >
                <ComputerIcon className="mr-2 h-5 w-5" />
                Practice Exam to Pass
              </Button>
            </Link>
            {/* <Link href="/agents">
              <Button
                size="lg"
                variant="outline"
                className="font-semibold px-10 py-6 rounded-lg"
              >
                <MapPin className="mr-2 h-5 w-5" />
                Find Agent Near You
              </Button>
            </Link> */}
          </div>

          <section className="py-16 bg-gray-50">
            <div className="container mx-auto px-4 max-w-2xl">
              <FindPurchaseSearch />
            </div>
          </section>
        </div>
      </section>

      {/* Practice Section */}
      <section id="practice" className="py-16 md:py-20 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="bg-primary w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <BookOpen className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
              Practice JAMB 2026 Questions
            </h2>
            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
              Prepare for success with our comprehensive question bank. Practice past questions and track your progress.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 mb-8">
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary mb-2">5000+</div>
                  <div className="text-sm text-gray-600">Past Questions</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary mb-2">All Subjects</div>
                  <div className="text-sm text-gray-600">Available</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary mb-2">Free</div>
                  <div className="text-sm text-gray-600">Access</div>
                </CardContent>
              </Card>
            </div>
            <Link href="/dashboard/sectors/1eb40424-ac95-433f-9afa-915bbcd7e364">
              <Button
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-indigo-600 hover:to-purple-600 text-white font-bold px-10 py-6 rounded-lg shadow-lg"
              >
                <BookOpen className="mr-2 h-5 w-5" />
                Start Practicing Now
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 md:py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 text-gray-900">
              Frequently Asked Questions
            </h2>

            <div className="space-y-3">
              {faqs.map((faq, index) => (
                <Card key={index} className="overflow-hidden hover:shadow-md transition-shadow">
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full text-left p-5 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex justify-between items-start gap-4">
                      <h3 className="font-semibold text-gray-900 flex-1">
                        {faq.question}
                      </h3>
                      {openFaq === index ? (
                        <ChevronUp className="h-5 w-5 text-primary flex-shrink-0 mt-1" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-gray-400 flex-shrink-0 mt-1" />
                      )}
                    </div>
                  </button>
                  {openFaq === index && (
                    <div className="px-5 pb-5">
                      <p className="text-gray-600 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </Card>
              ))}
            </div>

            <div className="mt-8 p-5 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-lg">
              <p className="text-center text-gray-800 font-semibold text-sm">
                <strong>Important:</strong> UTME Registration deadline approaching. Register now!
              </p>
            </div>

            {/* CTA Button */}
            <div className="text-center mt-8">
              <Link href="/jamb/checkout">
                <Button
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-white font-bold px-10 py-6 rounded-lg shadow-lg"
                >
                  <CreditCard className="mr-2 h-5 w-5" />
                  Buy JAMB ePIN Now
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 md:py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 text-gray-900">
              Need Help? We're Here for You
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Payment Related */}
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                    <CreditCard className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold mb-4 text-gray-900">
                    Payment & ePIN Support
                  </h3>
                  <div className="space-y-3">
                    <a href="tel:09047407332" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Phone className="h-4 w-4 group-hover:scale-110 transition-transform" />
                      <span className="font-medium">09047407332</span>
                    </a>
                    <a href="mailto:support@krosscheckapp.com" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Mail className="h-4 w-4 group-hover:scale-110 transition-transform" />
                      <span className="text-sm">support@krosscheckapp.com</span>
                    </a>
                    <a href="https://krosscheckapp.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Globe className="h-4 w-4 group-hover:scale-110 transition-transform" />
                      <span className="text-sm">www.krosscheckapp.com</span>
                    </a>
                    <a href="https://x.com/krosscheckapp" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <XIcon className="h-4 w-4 group-hover:scale-110 transition-transform" />
                      <span className="text-sm">@krosscheckapp</span>
                    </a>
                  </div>
                </CardContent>
              </Card>

              {/* JAMB Related */}
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                    <GraduationCap className="h-6 w-6 text-green-600" />
                  </div>
                  <h3 className="text-lg font-bold mb-4 text-gray-900">
                    JAMB Registration Info
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 text-gray-700">
                      <Phone className="h-4 w-4 mt-1 flex-shrink-0" />
                      <div className="space-y-1">
                        <a href="tel:07055520289" className="block hover:text-primary transition-colors font-medium text-sm">07055520289</a>
                        <a href="tel:08188840369" className="block hover:text-primary transition-colors font-medium text-sm">08188840369</a>
                        <a href="tel:08123658955" className="block hover:text-primary transition-colors font-medium text-sm">08123658955</a>
                      </div>
                    </div>
                    <a href="https://www.jamb.gov.ng" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Globe className="h-4 w-4 group-hover:scale-110 transition-transform" />
                      <span className="text-sm">www.jamb.gov.ng</span>
                    </a>
                    <a href="https://x.com/JAMBHQ" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <XIcon className="h-4 w-4 group-hover:scale-110 transition-transform" />
                      <span className="text-sm">@JAMBHQ</span>
                    </a>
                    <a href="https://www.facebook.com/officialJAMB" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <MessageCircle className="h-4 w-4 group-hover:scale-110 transition-transform" />
                      <span className="text-sm">facebook.com/officialJAMB</span>
                    </a>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}