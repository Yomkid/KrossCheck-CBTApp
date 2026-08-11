// /src/components/projecthub/Header.tsx

'use client'

import Link from 'next/link'
import { Layers, Search, Bell, MessageSquare, Menu, Plus, User, Home } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { useAuth } from '@/contexts/AuthContext'
import { Icons } from '../icons'

interface HeaderProps {
  onMenuClick: () => void
}

export function NavHeader({ onMenuClick }: HeaderProps) {
  const { user } = useAuth()

  return (
    <header className="sticky top-10 z-50 bg-slate-800 border-b border-slate-200">
      <div className="px-24 h-10 flex items-center justify-between">
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Menu className="h-5 w-5 text-slate-600" />
          </button>
          <Link href="/projecthub" className="flex items-center gap-2 text-white">
              <Home className="h-4 w-4 text-white" />
            HOME
          </Link>
          <Link href="/projecthub" className="flex items-center gap-2 text-white">
              <Home className="h-4 w-4 text-white" />
            PROJECTS STORE
          </Link>
          <Link href="/projecthub" className="flex items-center gap-2 text-white">
              <Home className="h-4 w-4 text-white" />
            JOBS
          </Link>
          <Link href="/projecthub" className="flex items-center gap-2 text-white">
              <Home className="h-4 w-4 text-white" />
            TOPICS
          </Link>
          <Link href="/projecthub" className="flex items-center gap-2 text-white">
              <Home className="h-4 w-4 text-white" />
            CREATORS
          </Link>
        </div>

      </div>
    </header>
  )
}