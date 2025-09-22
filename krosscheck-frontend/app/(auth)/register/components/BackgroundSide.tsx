'use client'

import Link from 'next/link'
import { Icons } from '@/components/icons'

export default function BackgroundSide() {
  return (
    <div className="hidden lg:flex lg:flex-1 relative bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[url('/assets/img/dashboard-preview.png')] bg-cover bg-center mix-blend-overlay opacity-20"></div>
      
      {/* Animated Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-purple-600/20 to-pink-600/20 animate-gradient-x"></div>
      
      {/* Content */}
      <div className="relative z-10 flex flex-col justify-between h-full p-12 text-white">
        {/* Logo and Brand */}
        <div className="flex items-center space-x-3">
          <div className="p-2">
            <Icons.logo/>
          </div>
        </div>

        {/* Main Content */}
        <div className="space-y-8 max-w-md">
          <div>
            <h1 className="text-5xl font-bold leading-tight mb-4">
              Join Thousands of{' '}
              <span className="bg-gradient-to-r from-blue-200 to-purple-200 bg-clip-text text-transparent">
                Educators
              </span>
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed">
              Transform your assessment process with our powerful CBT platform. 
              Create, manage, and analyze exams with ease.
            </p>
          </div>

          {/* Features List */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-blue-100">AI-Powered Question Generation</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-blue-100">Real-time Analytics Dashboard</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-blue-100">Secure & Scalable Infrastructure</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-white/20 pt-6">
          <p className="text-sm text-blue-200">
            Trusted by 500+ educational institutions worldwide
          </p>
        </div>
      </div>

      {/* Floating Elements */}
      <div className="absolute top-20 right-20 w-32 h-32 bg-blue-500/10 rounded-full blur-xl animate-float"></div>
      <div className="absolute bottom-40 left-16 w-24 h-24 bg-purple-500/10 rounded-full blur-xl animate-float animation-delay-2000"></div>
      <div className="absolute top-1/2 right-40 w-16 h-16 bg-pink-500/10 rounded-full blur-lg animate-float animation-delay-4000"></div>
    </div>
  )
}