// src/components/landing/Footer.tsx
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Icons } from '@/components/icons';
import { Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin, Building2, Users, Award } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();

  const footerSections = [
    {
      title: 'Platform',
      links: [
        { label: 'Features', href: '/features' },
        { label: 'Pricing', href: '/pricing' },
        { label: 'Enterprise', href: '/enterprise' },
        { label: 'Integrations', href: '/integrations' },
      ],
    },
    {
      title: 'Services',
      links: [
        { label: 'CBT Exam', href: '/services/cbt-exam' },
        { label: 'Simulator', href: '/services/simulator' },
        { label: 'CrossCheck', href: '/services/crosscheck' },
        { label: 'Past Questions', href: '/services/past-questions' },
        { label: 'Project Materials', href: '/services/projects' },
        { label: 'JAMB PIN', href: '/services/jamb' },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Documentation', href: '/docs' },
        { label: 'API Reference', href: '/api-docs' },
        { label: 'FAQs', href: '/faqs' },
        { label: 'Blog', href: '/blog' },
        { label: 'Support Center', href: '/support' },
        { label: 'Status', href: '/status' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About Us', href: '/about' },
        { label: 'Careers', href: '/careers' },
        { label: 'Contact', href: '/contact' },
        { label: 'Partners', href: '/partners' },
        { label: 'Terms of Service', href: '/tos' },
        { label: 'Privacy Policy', href: '/privacy' },
        { label: 'Affiliate Program', href: '/affiliates' },
      ],
    },
  ];

  const socialLinks = [
    { icon: Facebook, href: 'https://facebook.com/krosscheck', label: 'Facebook' },
    { icon: Twitter, href: 'https://x.com/krosscheckapp', label: 'Twitter' },
    { icon: Instagram, href: 'https://instagram.com/krosscheck', label: 'Instagram' },
    { icon: Linkedin, href: 'https://linkedin.com/company/krosscheck', label: 'LinkedIn' },
  ];

  return (
    <footer className="bg-slate-900 text-slate-300">
      {/* Trust Badges Section */}
      <div className="border-b border-slate-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div className="flex flex-col items-center space-y-2">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                <Building2 className="h-6 w-6 text-white" />
              </div>
              <h4 className="font-semibold text-white text-sm">Multi-Tenant SaaS</h4>
              <p className="text-xs text-slate-400">Scalable infrastructure for institutions</p>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
                <Users className="h-6 w-6 text-white" />
              </div>
              <h4 className="font-semibold text-white text-sm">500+ Organizations</h4>
              <p className="text-xs text-slate-400">Trusted by schools nationwide</p>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
                <Award className="h-6 w-6 text-white" />
              </div>
              <h4 className="font-semibold text-white text-sm">99.9% Uptime</h4>
              <p className="text-xs text-slate-400">Enterprise-grade reliability</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8 md:gap-12">
          {/* Company Info */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center space-x-2 mb-6">
              <Icons.logo />
            </Link>
            <p className="text-slate-400 leading-relaxed mb-6 text-sm max-w-md">
              A comprehensive multi-tenant SaaS platform empowering educational institutions 
              with powerful tools for CBT exams, assessments, and academic services.
            </p>
            
            {/* Contact Info */}
            <div className="space-y-3 mb-6">
              <a 
                href="mailto:support@krosscheckapp.com" 
                className="flex items-center space-x-3 text-sm hover:text-white transition-colors"
              >
                <Mail className="h-4 w-4 flex-shrink-0" />
                <span>support@krosscheckapp.com</span>
              </a>
              <a 
                href="tel:09047407332" 
                className="flex items-center space-x-3 text-sm hover:text-white transition-colors"
              >
                <Phone className="h-4 w-4 flex-shrink-0" />
                <span>09047407332</span>
              </a>
              <div className="flex items-start space-x-3 text-sm">
                <MapPin className="h-4 w-4 flex-shrink-0 mt-1" />
                <span>Lagos, Nigeria</span>
              </div>
            </div>

            {/* Social Links */}
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-blue-600 flex items-center justify-center transition-colors"
                  aria-label={social.label}
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Footer Links */}
          {footerSections.map((section) => (
            <div key={section.title}>
              <h3 className="text-white font-semibold text-base mb-4">
                {section.title}
              </h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm hover:text-white transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center md:text-left">
              <p className="text-xs md:text-sm text-slate-500">
                © {currentYear} KrossCheck. All rights reserved.
              </p>
              <span className="hidden sm:inline text-slate-700">•</span>
              <p className="text-xs text-slate-500">
                Multi-tenant SaaS Platform
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-6 text-xs md:text-sm">
              <Link
                href="/privacy"
                className="text-slate-500 hover:text-white transition-colors duration-200"
              >
                Privacy Policy
              </Link>
              <Link
                href="tos"
                className="text-slate-500 hover:text-white transition-colors duration-200"
              >
                Terms of Service
              </Link>
              <Link
                href="/security"
                className="text-slate-500 hover:text-white transition-colors duration-200"
              >
                Security
              </Link>
              <Link
                href="/cookies"
                className="text-slate-500 hover:text-white transition-colors duration-200"
              >
                Cookie Policy
              </Link>
              <Link
                href="/compliance"
                className="text-slate-500 hover:text-white transition-colors duration-200"
              >
                Compliance
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}