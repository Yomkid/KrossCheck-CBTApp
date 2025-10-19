"use client";

import { motion } from "framer-motion";
import { Mail, MessageCircle, Phone, HelpCircle, BookOpen } from "lucide-react";
import Link from "next/link";

export default function HelpPage() {
  const faqs = [
    {
      question: "How do I create or join an exam?",
      answer:
        "Go to the Exams tab from your dashboard, click 'Create Exam' if you’re an instructor or 'Join Exam' if you’re a student. You’ll need your organization’s exam code or invite link.",
    },
    {
      question: "I forgot my password. What should I do?",
      answer:
        "Click the 'Forgot Password' link on the login page. Enter your registered email address, and we’ll send you a reset link.",
    },
    {
      question: "Can I use KrossCheck offline?",
      answer:
        "Currently, you need internet access to take or manage exams. However, we’re working on an offline mode for mobile and desktop users.",
    },
    {
      question: "Where can I view my results?",
      answer:
        "Once an exam ends, navigate to 'My Results' under your dashboard to see scores, attempts, and certificates if applicable.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 px-6 py-12 md:px-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-5xl mx-auto"
      >
        {/* Header Section */}
        <div className="text-center mb-10">
          <div className="flex justify-center mb-3">
            <HelpCircle className="w-12 h-12 text-indigo-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-2">
            Help & Support
          </h1>
          <p className="text-gray-600 text-lg">
            Need assistance? We’re here to guide you through every step.
          </p>
        </div>

        {/* Support Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="bg-white rounded-2xl shadow-md p-6 border border-gray-100"
          >
            <Mail className="w-10 h-10 text-indigo-500 mb-3" />
            <h3 className="font-semibold text-lg mb-2">Email Support</h3>
            <p className="text-sm text-gray-500 mb-3">
              Reach our support team for personalized help.
            </p>
            <Link
              href="mailto:support@krosscheck.com.ng"
              className="text-indigo-600 font-medium hover:underline"
            >
              support@krosscheck.com.ng
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.03 }}
            className="bg-white rounded-2xl shadow-md p-6 border border-gray-100"
          >
            <MessageCircle className="w-10 h-10 text-indigo-500 mb-3" />
            <h3 className="font-semibold text-lg mb-2">Live Chat</h3>
            <p className="text-sm text-gray-500 mb-3">
              Get quick answers from our support agents in real-time.
            </p>
            <Link
              href="#"
              className="text-indigo-600 font-medium hover:underline"
            >
              Start Chat
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.03 }}
            className="bg-white rounded-2xl shadow-md p-6 border border-gray-100"
          >
            <Phone className="w-10 h-10 text-indigo-500 mb-3" />
            <h3 className="font-semibold text-lg mb-2">Call Us</h3>
            <p className="text-sm text-gray-500 mb-3">
              Available Monday–Friday, 9 AM – 5 PM.
            </p>
            <Link
              href="tel:+2348000000000"
              className="text-indigo-600 font-medium hover:underline"
            >
              +234 800 000 0000
            </Link>
          </motion.div>
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-8">
          <div className="flex items-center gap-2 mb-6">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            <h2 className="text-2xl font-semibold text-gray-800">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-6">
            {faqs.map((faq, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="border-b border-gray-100 pb-4"
              >
                <h3 className="font-semibold text-gray-800 mb-2">
                  {faq.question}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {faq.answer}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center mt-10 text-sm text-gray-500">
          Need more help?{" "}
          <Link href="/contact" className="text-indigo-600 hover:underline">
            Contact our support team
          </Link>
          .
        </div>
      </motion.div>
    </div>
  );
}
