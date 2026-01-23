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
  Award,
  Zap,
  Shield,
  Clock
} from 'lucide-react';
import Link from 'next/link';
import { XIcon } from 'lucide-react';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';

export default function JAMBLandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const pricingOptions = [
    {
      name: 'Direct Entry (DE)',
      price: '5,700',
      description: 'For candidates with A-Level, OND, NCE or equivalent',
      icon: BookOpen,
      color: 'bg-blue-500',
    },
    {
      name: 'UTME (Without Mock)',
      price: '7,200',
      description: 'Standard UTME registration',
      icon: GraduationCap,
      color: 'bg-green-500',
      popular: true,
    },
    {
      name: 'UTME (With Mock)',
      price: '8,700',
      description: 'Includes mock examination practice',
      icon: Award,
      color: 'bg-purple-500',
    },
  ];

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
      answer: "To correct this, SMS CORRECT Surname First-name Middle-name to 55019. For example: CORRECT Tinubu Adamu Odumegwu"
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

      {/* Hero Section - Enhanced Background */}
      <section
        className="relative bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-900 text-white py-24 md:py-32 lg:py-40 overflow-hidden"
        style={{
          backgroundImage: `
            linear-gradient(135deg, rgba(30, 58, 138, 0.95) 0%, rgba(49, 46, 129, 0.9) 100%),
            url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.08'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")
          `,
          backgroundSize: 'cover, 60px 60px',
        }}
      >
        {/* Animated gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-blue-950/60 via-transparent to-transparent"></div>

        {/* Floating decorative elements */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-yellow-400/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl animate-pulse delay-1000"></div>

        <div className="container mx-auto px-4 text-center relative z-10">
          {/* Badge */}
          <Badge className="mb-6 bg-yellow-400/20 text-yellow-300 border-yellow-400/30 px-4 py-2 text-sm font-medium">
            JAMB 2026 Registration Now Open
          </Badge>

          <h1 className="text-4xl md:text-5xl lg:text-7xl font-extrabold mb-6 leading-tight tracking-tight">
            Buy Your JAMB ePIN<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-400 to-yellow-500">
              Quick, Simple & Secure
            </span>
          </h1>

          <p className="text-lg md:text-xl lg:text-2xl max-w-3xl mx-auto mb-4 text-blue-100 leading-relaxed font-light">
            No stress, no queues. Purchase your JAMB ePIN from the comfort of your home
            or visit any of our authorized agents nationwide.
          </p>

          {/* Price Range */}
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-6 py-3 mb-8">
            <span className="text-sm text-blue-200">From</span>
            <span className="text-2xl font-bold text-yellow-400">₦5,700</span>
            <span className="text-sm text-blue-200">to</span>
            <span className="text-2xl font-bold text-yellow-400">₦8,700</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
            <Link href="/jamb/checkout">
              <Button
                size="lg"
                className="bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-blue-950 font-bold text-lg px-10 py-7 rounded-full shadow-2xl hover:shadow-yellow-400/50 transition-all transform hover:scale-105"
              >
                <CreditCard className="mr-2 h-5 w-5" />
                BUY JAMB ePIN NOW
              </Button>
            </Link>
            <Link href="https://krosscheckapp.com/dashboard/sectors/1eb40424-ac95-433f-9afa-915bbcd7e364">
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-white/30 text-blue-600 hover:bg-white/10 font-semibold text-lg px-10 py-7 rounded-full backdrop-blur-sm transition-all"
              >
                <BookOpen className="mr-2 h-5 w-5" />
                Practice Questions
              </Button>
            </Link>
          </div>

          <p className="text-sm text-blue-200/80 max-w-3xl mx-auto leading-relaxed">
            Powered by KrossCheck • Secure payments • Instant delivery via Email & SMS
          </p>
        </div>
      </section>

      {/* Pricing Options Section */}
      <section className="py-16 md:py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
              Choose Your Registration Type
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Select the option that matches your qualification level
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {pricingOptions.map((option, index) => (
              <Card
                key={index}
                className={`relative overflow-hidden transition-all hover:shadow-xl ${option.popular ? 'ring-2 ring-primary shadow-lg scale-105' : ''
                  }`}
              >
                {option.popular && (
                  <div className="absolute top-0 right-0 bg-primary text-white px-4 py-1 text-xs font-bold rounded-bl-lg">
                    MOST POPULAR
                  </div>
                )}
                <CardContent className="p-6">
                  <div className={`${option.color} w-12 h-12 rounded-lg flex items-center justify-center mb-4`}>
                    <option.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-2 text-gray-900">{option.name}</h3>
                  <div className="mb-4">
                    <span className="text-4xl font-bold text-primary">₦{option.price}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-6">{option.description}</p>
                  <Link href="/jamb/checkout">
                    <Button className="w-full" variant={option.popular ? "default" : "outline"}>
                      Select {option.name}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {features.map((feature, index) => (
              <Card key={index} className="border-none shadow-md hover:shadow-lg transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4">
                    <feature.icon className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="font-bold mb-2 text-gray-900">{feature.title}</h3>
                  <p className="text-sm text-gray-600">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How to Register Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 text-gray-900">
            How to Register for JAMB UTME
          </h2>

          <div className="max-w-5xl mx-auto space-y-16">
            {/* Step 1 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="order-2 md:order-1">
                <div className="bg-gradient-to-r from-primary to-blue-600 text-white rounded-full w-16 h-16 flex items-center justify-center text-2xl font-bold mb-4 shadow-lg">
                  1
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  SMS your surname, first name and middle name to 55019
                </h3>
                <p className="text-gray-600 mb-4">
                  Maximum of 38 characters with 2 spaces
                </p>
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <strong>Example:</strong> Salako Tofunmi Fathia
                  </p>
                </div>
              </div>
              <div className="order-1 md:order-2 flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-xl">
                  <Smartphone className="h-32 w-32 text-primary mx-auto" />
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-xl">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-lg border-2 border-green-200">
                    <p className="text-sm text-gray-600 mb-2">Profile Code:</p>
                    <p className="text-2xl font-mono font-bold text-green-600">XXXXXXXXXX</p>
                  </div>
                </div>
              </div>
              <div>
                <div className="bg-gradient-to-r from-primary to-blue-600 text-white rounded-full w-16 h-16 flex items-center justify-center text-2xl font-bold mb-4 shadow-lg">
                  2
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  Receive your 10-character Profile Code
                </h3>
                <p className="text-gray-600">
                  Keep this code safe - you'll need it to complete your registration and purchase your ePIN.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="order-2 md:order-1">
                <div className="bg-gradient-to-r from-primary to-blue-600 text-white rounded-full w-16 h-16 flex items-center justify-center text-2xl font-bold mb-4 shadow-lg">
                  3
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  Purchase Your JAMB ePIN
                </h3>
                <p className="text-gray-600 mb-6">
                  Choose from ₦5,700 to ₦8,700 depending on your registration type
                </p>

                <div className="space-y-4">
                  <Card className="border-2 border-primary/20 hover:border-primary/40 transition-colors">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <CreditCard className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-bold mb-2">Online Payment (Instant)</h4>
                          <p className="text-sm text-gray-600 mb-3">
                            Enter your profile code and complete payment instantly
                          </p>
                          <Link href="/jamb/checkout">
                            <Button className="w-full bg-gradient-to-r from-primary to-blue-600 hover:from-blue-600 hover:to-primary">
                              Buy ePIN Online →
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <MapPin className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-bold mb-2">Visit Our Agents Nationwide</h4>
                          <p className="text-sm text-gray-600 mb-3">
                            Present your profile code at any authorized KrossCheck agent outlet
                          </p>
                          <Link href="/agents">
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
                <div className="bg-gradient-to-br from-primary/5 to-blue-50 p-8 rounded-2xl shadow-xl border-2 border-primary/20">
                  <div className="text-center">
                    <div className="text-sm text-gray-600 mb-2">Registration Fee</div>
                    <div className="text-5xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent mb-1">
                      ₦5,700
                    </div>
                    <div className="text-gray-500 text-sm mb-2">to</div>
                    <div className="text-5xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                      ₦8,700
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-xl">
                  <CheckCircle className="h-32 w-32 text-green-500 mx-auto" />
                </div>
              </div>
              <div>
                <div className="bg-gradient-to-r from-primary to-blue-600 text-white rounded-full w-16 h-16 flex items-center justify-center text-2xl font-bold mb-4 shadow-lg">
                  4
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  Complete Your Registration
                </h3>
                <p className="text-gray-600 mb-4">
                  Present your ePIN and proof of payment at an accredited Computer Based Test (CBT) center or JAMB office.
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
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-16">
            <Link href="/jamb/checkout">
              <Button
                size="lg"
                className="bg-gradient-to-r from-primary to-blue-600 hover:from-blue-600 hover:to-primary text-white font-bold text-lg px-10 py-6 rounded-full shadow-lg hover:shadow-xl transition-all"
              >
                <CreditCard className="mr-2 h-5 w-5" />
                BUY JAMB ePIN NOW
              </Button>
            </Link>
            <Link href="/agents">
              <Button
                size="lg"
                variant="outline"
                className="font-bold text-lg px-10 py-6 rounded-full"
              >
                <MapPin className="mr-2 h-5 w-5" />
                Find Agent Near You
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Practice Section */}
      <section id="practice" className="py-16 md:py-24 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="bg-gradient-to-r from-primary to-blue-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
              <BookOpen className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
              Practice JAMB 2026 Questions
            </h2>
            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
              Prepare for success with our comprehensive question bank. Practice past questions,
              take mock exams, and track your progress.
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
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-lg px-10 py-6 rounded-full shadow-lg"
              >
                <BookOpen className="mr-2 h-5 w-5" />
                Start Practicing Now
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 md:py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 text-gray-900">
              Frequently Asked Questions
            </h2>

            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <Card key={index} className="overflow-hidden hover:shadow-md transition-shadow">
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full text-left p-6 hover:bg-gray-50 transition-colors"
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
                    <div className="px-6 pb-6">
                      <p className="text-gray-600 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </Card>
              ))}
            </div>

            <div className="mt-8 p-6 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-xl shadow-md">
              <p className="text-center text-gray-800 font-semibold">
                ⏰ <strong>Important:</strong> UTME Registration deadline is approaching. Register now to avoid last-minute rush!
              </p>
            </div>

            {/* CTA Button */}
            <div className="text-center mt-8">
              <Link href="/jamb/checkout">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-primary to-blue-600 hover:from-blue-600 hover:to-primary text-white font-bold text-lg px-10 py-6 rounded-full shadow-lg hover:shadow-xl transition-all"
                >
                  <CreditCard className="mr-2 h-5 w-5" />
                  BUY JAMB ePIN NOW
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 text-gray-900">
              Need Help? We're Here for You
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              {/* Payment Related */}
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                    <CreditCard className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-6 text-gray-900">
                    For Payment & ePIN Inquiries
                  </h3>
                  <div className="space-y-4">
                    <a href="tel:09047407332" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Phone className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      <span className="font-medium">09047407332</span>
                    </a>
                    <a href="mailto:support@krosscheckapp.com" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Mail className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      <span>support@krosscheckapp.com</span>
                    </a>
                    <a href="https://krosscheckapp.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Globe className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      <span>www.krosscheckapp.com</span>
                    </a>
                    <a href="https://x.com/krosscheckapp" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <XIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      <span>@krosscheckapp</span>
                    </a>
                  </div>
                </CardContent>
              </Card>

              {/* JAMB Related */}
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-8">
                  <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                    <GraduationCap className="h-6 w-6 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold mb-6 text-gray-900">
                    For JAMB Registration Info
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 text-gray-700">
                      <Phone className="h-5 w-5 mt-1 flex-shrink-0" />
                      <div className="space-y-1">
                        <a href="tel:07055520289" className="block hover:text-primary transition-colors font-medium">07055520289</a>
                        <a href="tel:08188840369" className="block hover:text-primary transition-colors font-medium">08188840369</a>
                        <a href="tel:08123658955" className="block hover:text-primary transition-colors font-medium">08123658955</a>
                      </div>
                    </div>
                    <a href="https://www.jamb.gov.ng" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <Globe className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      <span>www.jamb.gov.ng</span>
                    </a>
                    <a href="https://x.com/JAMBHQ" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <XIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      <span>@JAMBHQ</span>
                    </a>
                    <a href="https://www.facebook.com/officialJAMB" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors group">
                      <MessageCircle className="h-5 w-5 group-hover:scale-110 transition-transform" />
                      <span>facebook.com/officialJAMB</span>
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