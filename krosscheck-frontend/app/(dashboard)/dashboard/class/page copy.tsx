// app/web-dev-class/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Head from 'next/head';

export default function WebDevClass() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: false });
  const [registeredCount, setRegisteredCount] = useState(147);
  const [spotsLeft, setSpotsLeft] = useState(53);
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const classStart = new Date('November 15, 2025 10:00:00').getTime();
      const now = new Date().getTime();
      const distance = classStart - now;

      if (distance < 0) {
        return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
      }

      return {
        expired: false,
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000)
      };
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() < 0.3 && registeredCount < 200) {
        setRegisteredCount(prev => prev + 1);
        setSpotsLeft(prev => prev - 1);
      }
    }, 8000);

    return () => clearInterval(interval);
  }, [registeredCount]);

  const toggleFAQ = (index: number) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  const faqs = [
    {
      question: "Do I need any prior coding experience?",
      answer: "No! This class is designed for absolute beginners. We start from the very basics and build up step by step."
    },
    {
      question: "What if I miss a live session?",
      answer: "All sessions are recorded and available within 2 hours after the live class. You'll have lifetime access to all recordings."
    },
    {
      question: "What software do I need?",
      answer: "You'll need VS Code (free code editor), Google Chrome, and Discord. All are free to download and use."
    },
    {
      question: "Is the certificate recognized?",
      answer: "Yes! Our certificate is verified and can be used for job applications, freelancing profiles, and LinkedIn."
    },
    {
      question: "Can I pay in installments?",
      answer: "Yes! We offer payment plans for premium packages. You can pay ₦1,750 now and ₦1,750 in 30 days."
    }
  ];

  return (
    <>
      <Head>
        <title>21-Day Web Development Sprint - KrossCheck Academy</title>
        <meta name="description" content="Learn web development in 21 days. Build your portfolio website from scratch. FREE class with certificate options." />
      </Head>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-500 to-purple-600 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">21-Day Web Development Sprint</h1>
          <p className="text-xl md:text-2xl mb-4 opacity-90">Build Your Professional Portfolio Website from Scratch</p>
          <p className="text-lg mb-8">Starts: <strong>February 1, 2024</strong></p>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 max-w-2xl mx-auto mb-8">
            <h3 className="text-2xl font-semibold mb-6">Class Starts In:</h3>
            {timeLeft.expired ? (
              <div className="text-center">
                <h3 className="text-3xl font-bold mb-2">🎉 Class Has Started!</h3>
                <p className="text-lg">Late registrations may still be accepted</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center">
                  <div className="bg-white text-blue-600 text-3xl md:text-4xl font-bold rounded-xl p-4 mb-2">
                    {timeLeft.days.toString().padStart(2, '0')}
                  </div>
                  <div className="text-sm opacity-90">Days</div>
                </div>
                <div className="text-center">
                  <div className="bg-white text-blue-600 text-3xl md:text-4xl font-bold rounded-xl p-4 mb-2">
                    {timeLeft.hours.toString().padStart(2, '0')}
                  </div>
                  <div className="text-sm opacity-90">Hours</div>
                </div>
                <div className="text-center">
                  <div className="bg-white text-blue-600 text-3xl md:text-4xl font-bold rounded-xl p-4 mb-2">
                    {timeLeft.minutes.toString().padStart(2, '0')}
                  </div>
                  <div className="text-sm opacity-90">Minutes</div>
                </div>
                <div className="text-center">
                  <div className="bg-white text-blue-600 text-3xl md:text-4xl font-bold rounded-xl p-4 mb-2">
                    {timeLeft.seconds.toString().padStart(2, '0')}
                  </div>
                  <div className="text-sm opacity-90">Seconds</div>
                </div>
              </div>
            )}
            <p className="text-lg">Limited to 200 students only!</p>
          </div>

          <a 
            href="#register" 
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-full text-lg transition-all duration-300 hover:scale-105 hover:shadow-2xl inline-block"
          >
            Reserve Your Spot Now - FREE
          </a>
        </div>
      </section>

      {/* Registration Stats */}
      <section className="container mx-auto px-4 py-12">
        <div className="bg-gray-50 rounded-2xl p-8 text-center max-w-4xl mx-auto">
          <span className="text-5xl font-bold text-blue-600 block">{registeredCount}</span>
          <p className="text-xl mb-6">Students Already Registered</p>
          <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
            <div 
              className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-500"
              style={{ width: `${(registeredCount / 200) * 100}%` }}
            ></div>
          </div>
          <p className="text-lg">Only <strong>{spotsLeft}</strong> spots remaining!</p>
        </div>

        {/* Info Grid 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 my-12">
          <div className="bg-white rounded-2xl p-8 shadow-xl border-l-4 border-blue-500">
            <h3 className="text-2xl font-bold mb-6 flex items-center">
              <span className="text-2xl mr-3">📅</span>
              Class Schedule
            </h3>
            <p className="mb-3"><strong>Duration:</strong> 21 Days</p>
            <p className="mb-3"><strong>Daily Sessions:</strong> 3 sessions of 2 hours each</p>
            <p className="mb-3"><strong>Time:</strong></p>
            <ul className="list-disc list-inside mb-4 space-y-1">
              <li>Session 1: 10:00 AM - 12:00 PM</li>
              <li>Session 2: 2:00 PM - 4:00 PM</li>
              <li>Session 3: 6:00 PM - 8:00 PM</li>
            </ul>
            <p><strong>Platform:</strong> Discord + Live Streaming</p>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-xl border-l-4 border-green-500">
            <h3 className="text-2xl font-bold mb-6 flex items-center">
              <span className="text-2xl mr-3">🎯</span>
              What You'll Build
            </h3>
            <ul className="space-y-3">
              {[
                "Professional Portfolio Website",
                "Responsive Design (Mobile & Desktop)",
                "Interactive Contact Form",
                "Project Gallery with Filtering",
                "Dark/Light Mode Toggle",
                "Live Deployment"
              ].map((item, index) => (
                <li key={index} className="flex items-center">
                  <span className="text-green-500 mr-3">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-xl border-l-4 border-purple-500">
            <h3 className="text-2xl font-bold mb-6 flex items-center">
              <span className="text-2xl mr-3">💼</span>
              Career Outcomes
            </h3>
            <ul className="space-y-3">
              {[
                "Portfolio for Job Applications",
                "Freelance Web Development Skills",
                "Foundation for Advanced Learning",
                "Certificate of Completion",
                "Join Developer Community"
              ].map((item, index) => (
                <li key={index} className="flex items-center">
                  <span className="text-green-500 mr-3">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Info Grid 2 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 my-12">
          <div className="bg-white rounded-2xl p-8 shadow-xl border-l-4 border-orange-500">
            <h3 className="text-2xl font-bold mb-6 flex items-center">
              <span className="text-2xl mr-3">🛠️</span>
              Requirements
            </h3>
            <ul className="space-y-3">
              {[
                "Laptop or Computer",
                "Stable Internet Connection",
                "VS Code (Free Code Editor)",
                "Google Chrome Browser",
                "Discord Account",
                "Basic Computer Skills"
              ].map((item, index) => (
                <li key={index} className="flex items-center">
                  <span className="text-green-500 mr-3">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-xl border-l-4 border-blue-500">
            <h3 className="text-2xl font-bold mb-6 flex items-center">
              <span className="text-2xl mr-3">📚</span>
              What You'll Learn
            </h3>
            <ul className="space-y-3">
              {[
                "HTML5 & Semantic Web",
                "CSS3 & Modern Layouts (Grid/Flexbox)",
                "JavaScript Fundamentals",
                "Responsive Web Design",
                "Git & GitHub",
                "Website Deployment"
              ].map((item, index) => (
                <li key={index} className="flex items-center">
                  <span className="text-green-500 mr-3">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-xl border-l-4 border-pink-500">
            <h3 className="text-2xl font-bold mb-6 flex items-center">
              <span className="text-2xl mr-3">🎁</span>
              Bonus Materials
            </h3>
            <ul className="space-y-3">
              {[
                "Complete Project Source Code",
                "Cheat Sheets & Templates",
                "Lifetime Community Access",
                "Job Preparation Guide",
                "Freelance Setup Checklist"
              ].map((item, index) => (
                <li key={index} className="flex items-center">
                  <span className="text-green-500 mr-3">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="bg-gray-50 py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12">Certification & Premium Packages</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Basic Certificate */}
            <div className="bg-white rounded-2xl p-8 text-center border-2 border-gray-200 hover:border-blue-500 transition-all duration-300">
              <h3 className="text-2xl font-bold mb-4">🎓 Basic Certificate</h3>
              <div className="text-3xl font-bold text-blue-600 my-6">₦1,000</div>
              <ul className="space-y-3 mb-8">
                {["Digital Certificate", "Email Verification", "Completion Badge"].map((item, index) => (
                  <li key={index} className="flex items-center justify-center">
                    <span className="text-green-500 mr-2">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <button className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-full transition-colors duration-300">
                Get Certificate
              </button>
            </div>

            {/* Premium Package */}
            <div className="bg-white rounded-2xl p-8 text-center border-2 border-blue-500 transform scale-105 shadow-2xl relative">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-bold">
                  MOST POPULAR
                </span>
              </div>
              <h3 className="text-2xl font-bold mb-4">⭐ Premium Package</h3>
              <div className="text-3xl font-bold text-blue-600 my-6">₦3,500</div>
              <p className="text-sm text-gray-600 mb-4">₦15,000 Value - 76% OFF</p>
              <ul className="space-y-3 mb-8">
                {[
                  "Professional Certificate",
                  "Complete eBook",
                  "CBT Exam & Report",
                  "LinkedIn Verification",
                  "Student Profile"
                ].map((item, index) => (
                  <li key={index} className="flex items-center justify-center">
                    <span className="text-green-500 mr-2">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-3 px-6 rounded-full transition-all duration-300 hover:scale-105">
                Get Premium Package
              </button>
            </div>

            {/* eBook Only */}
            <div className="bg-white rounded-2xl p-8 text-center border-2 border-gray-200 hover:border-purple-500 transition-all duration-300">
              <h3 className="text-2xl font-bold mb-4">📚 eBook Only</h3>
              <div className="text-3xl font-bold text-purple-600 my-6">₦1,500</div>
              <ul className="space-y-3 mb-8">
                {[
                  "Complete Course eBook",
                  "Code Templates",
                  "Lifetime Updates",
                  "Printable Version"
                ].map((item, index) => (
                  <li key={index} className="flex items-center justify-center">
                    <span className="text-green-500 mr-2">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <button className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-full transition-colors duration-300">
                Get eBook
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Registration CTA */}
      <section id="register" className="py-16">
        <div className="container mx-auto px-4 text-center max-w-4xl">
          <h2 className="text-4xl font-bold mb-6">Ready to Start Your Web Development Journey?</h2>
          <p className="text-xl mb-8">Join {registeredCount}+ aspiring developers building their future</p>
          
          <div className="bg-gray-50 rounded-2xl p-8 mb-8">
            <h3 className="text-2xl font-bold mb-6">FREE Registration Includes:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
              {[
                "21 Days of Live Classes",
                "Daily Hands-on Projects",
                "Community Support",
                "Lifetime Discord Access",
                "All Learning Materials"
              ].map((item, index) => (
                <div key={index} className="flex items-center justify-center">
                  <span className="text-green-500 mr-3 text-xl">✓</span>
                  <span className="text-lg">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <a 
            href="/api/auth/register?type=web-dev" 
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-12 rounded-full text-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl inline-block"
          >
            🚀 Register FREE Now
          </a>
          
          <p className="mt-6 text-gray-600">
            Limited spots available. Registration closes when we reach 200 students.
          </p>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-gray-50 py-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-4xl font-bold text-center mb-12">Frequently Asked Questions</h2>
          
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-white rounded-2xl shadow-lg">
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full px-6 py-4 text-left flex justify-between items-center font-semibold text-lg hover:bg-gray-50 rounded-2xl transition-colors duration-200"
                >
                  {faq.question}
                  <span className="text-2xl">{openFAQ === index ? '−' : '+'}</span>
                </button>
                {openFAQ === index && (
                  <div className="px-6 pb-4">
                    <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}