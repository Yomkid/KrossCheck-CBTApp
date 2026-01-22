// src/app/(marketing)/jamb/page.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  MessageCircle
} from 'lucide-react';
import Link from 'next/link';
import { XIcon } from 'lucide-react';

export default function JAMBLandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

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
      <header className="sticky top-0 z-50 bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <Link href="/" className="text-2xl font-bold text-primary">
            KrossCheck
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section 
        className="relative bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 text-white py-20 md:py-32 overflow-hidden"
        style={{
          backgroundImage: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.05"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
        }}
      >
        <div className="container mx-auto px-4 text-center relative z-10">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            Buy your JAMB ePIN<br />
            <span className="text-yellow-400">simply and quickly</span>
          </h1>
          <p className="text-lg md:text-xl max-w-2xl mx-auto mb-8 text-blue-100 leading-relaxed">
            Now you don't need to stress yourself, just buy an ePIN from the comfort of your home 
            or visit any of our authorized outlets across Nigeria.
          </p>
          <Link href="/services/purchase/jamb">
            <Button 
              size="lg" 
              className="bg-yellow-400 hover:bg-yellow-500 text-blue-900 font-bold text-lg px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all"
            >
              BUY JAMB EPIN NOW →
            </Button>
          </Link>
          <p className="mt-8 text-sm text-blue-200 max-w-3xl mx-auto">
            JAMB, powered by KrossCheck, has made UTME and Direct Entry (DE) electronic PIN 
            payments secure, simple and convenient.
          </p>
        </div>
        
        {/* Decorative gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-blue-900/50 to-transparent"></div>
      </section>

      {/* How to Register Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 text-gray-900">
            How to Register for UTME
          </h2>

          <div className="max-w-5xl mx-auto space-y-16">
            {/* Step 1 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="order-2 md:order-1">
                <div className="bg-primary text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold mb-4">
                  1
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  SMS your surname, first name and middle name to 55019
                </h3>
                <p className="text-gray-600 mb-4">
                  Maximum of 38 characters with 2 spaces
                </p>
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                  <p className="text-sm text-gray-700">
                    <strong>Example:</strong> Tinubu Adamu Odumegwu
                  </p>
                </div>
              </div>
              <div className="order-1 md:order-2 flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg">
                  <Smartphone className="h-32 w-32 text-primary mx-auto" />
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg">
                  <div className="bg-green-50 p-6 rounded-lg border-2 border-green-200">
                    <p className="text-sm text-gray-600 mb-2">Profile Code:</p>
                    <p className="text-2xl font-mono font-bold text-green-600">XXXXXXXXXX</p>
                  </div>
                </div>
              </div>
              <div>
                <div className="bg-primary text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold mb-4">
                  2
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  A 10-character Profile Code will be sent to your mobile phone
                </h3>
                <p className="text-gray-600">
                  Keep this code safe - you'll need it to complete your registration.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="order-2 md:order-1">
                <div className="bg-primary text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold mb-4">
                  3
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  Pay the registration fee of ₦4,700 for your ePIN
                </h3>
                
                <div className="space-y-4 mt-6">
                  <Card>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <CreditCard className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-bold mb-2">Online Payment</h4>
                          <p className="text-sm text-gray-600 mb-3">
                            Click the button below, enter your profile code and phone number
                          </p>
                          <Link href="/services/purchase/jamb">
                            <Button variant="outline" className="w-full">
                              Buy your JAMB ePIN now →
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <MapPin className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-bold mb-2">Offline Payment</h4>
                          <p className="text-sm text-gray-600">
                            Present your profile code at any authorized KrossCheck agent outlet near you
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
              <div className="order-1 md:order-2 flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-primary mb-2">₦4,700</div>
                    <p className="text-gray-600">Registration Fee</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center">
                <div className="bg-white p-8 rounded-2xl shadow-lg">
                  <CheckCircle className="h-32 w-32 text-green-500 mx-auto" />
                </div>
              </div>
              <div>
                <div className="bg-primary text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold mb-4">
                  4
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">
                  Present your ePIN and proof of payment
                </h3>
                <p className="text-gray-600">
                  at an accredited Computer Based Test center or JAMB office to complete your registration.
                </p>
              </div>
            </div>
          </div>

          {/* CTA Button */}
          <div className="text-center mt-16">
            <Link href="/services/purchase/jamb">
              <Button 
                size="lg" 
                className="bg-primary hover:bg-primary/90 text-white font-bold text-lg px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all"
              >
                BUY JAMB EPIN NOW →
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
              Frequently Asked Questions (FAQs)
            </h2>

            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <Card key={index} className="overflow-hidden">
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full text-left p-6 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex justify-between items-start gap-4">
                      <h3 className="font-semibold text-gray-900 flex-1">
                        {faq.question}
                      </h3>
                      {openFaq === index ? (
                        <ChevronUp className="h-5 w-5 text-gray-500 flex-shrink-0 mt-1" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-gray-500 flex-shrink-0 mt-1" />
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

            <div className="mt-8 p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-center text-sm text-gray-700">
                <strong>Important:</strong> UTME Registration will close soon, so hurry and register now.
              </p>
            </div>

            {/* CTA Button */}
            <div className="text-center mt-8">
              <Link href="/services/purchase/jamb">
                <Button 
                  size="lg" 
                  className="bg-primary hover:bg-primary/90 text-white font-bold text-lg px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all"
                >
                  BUY JAMB EPIN NOW →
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
            <div className="grid md:grid-cols-2 gap-8">
              {/* Payment Related */}
              <Card>
                <CardContent className="p-8">
                  <h3 className="text-xl font-bold mb-6 text-gray-900">
                    For payment related inquiries you can contact:
                  </h3>
                  <div className="space-y-4">
                    <a href="tel:09047407332" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors">
                      <Phone className="h-5 w-5" />
                      <span>09047407332</span>
                    </a>
                    <a href="mailto:support@krosscheckapp.com" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors">
                      <Mail className="h-5 w-5" />
                      <span>support@krosscheckapp.com</span>
                    </a>
                    <a href="https://krosscheckapp.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors">
                      <Globe className="h-5 w-5" />
                      <span>www.krosscheckapp.com</span>
                    </a>
                    <a href="https://x.com/krosscheckapp" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors">
                      <XIcon className="h-5 w-5" />
                      <span>@krosscheckapp</span>
                    </a>
                  </div>
                </CardContent>
              </Card>

              {/* JAMB Related */}
              <Card>
                <CardContent className="p-8">
                  <h3 className="text-xl font-bold mb-6 text-gray-900">
                    For JAMB related information:
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 text-gray-700">
                      <Phone className="h-5 w-5 mt-1 flex-shrink-0" />
                      <div className="space-y-1">
                        <a href="tel:07055520289" className="block hover:text-primary transition-colors">07055520289</a>
                        <a href="tel:08188840369" className="block hover:text-primary transition-colors">08188840369</a>
                        <a href="tel:08123658955" className="block hover:text-primary transition-colors">08123658955</a>
                      </div>
                    </div>
                    <a href="https://www.jamb.gov.ng" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors">
                      <Globe className="h-5 w-5" />
                      <span>www.jamb.gov.ng</span>
                    </a>
                    <a href="https://x.com/JAMBHQ" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors">
                      <XIcon className="h-5 w-5" />
                      <span>@JAMBHQ</span>
                    </a>
                    <a href="https://www.facebook.com/officialJAMB" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-700 hover:text-primary transition-colors">
                      <MessageCircle className="h-5 w-5" />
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
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
              <Link href="/" className="text-2xl font-bold">
                KrossCheck
              </Link>
              <p className="text-gray-400 text-sm mt-2">www.krosscheckapp.com</p>
            </div>
            <div className="flex gap-6 text-sm">
              <Link href="/support" className="text-gray-400 hover:text-white transition-colors">
                FAQ
              </Link>
              <Link href="/about" className="text-gray-400 hover:text-white transition-colors">
                About
              </Link>
              <Link href="/privacy" className="text-gray-400 hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link href="/contact" className="text-gray-400 hover:text-white transition-colors">
                Contact
              </Link>
            </div>
          </div>
          <div className="text-center mt-8 text-gray-400 text-sm">
            © 2026 KrossCheck. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}