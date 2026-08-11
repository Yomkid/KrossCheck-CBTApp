// /src/components/projecthub/Header.tsx

'use client'

import Link from 'next/link'
import { Layers, Search, Bell, MessageSquare, Menu, Plus, User, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { useAuth } from '@/contexts/AuthContext'
import { Icons } from '../icons'

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-50  border-b border-slate-200">
      <div className="px-0 shadow-lg h-14 flex bg-white items-center justify-between">
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Menu className="h-5 w-5 text-slate-600" />
          </button>

          <Link href="/projecthub" className="flex items-center gap-2">
            {/* <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <Layers className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-900">ProjectHub</span> */}
            <span className="font-bold text-lg text-slate-900 pr-2 border-r"><Icons.projectHubLogo /></span><span className="font-bold">ProjectHub</span>
          </Link>
        </div>



        {/* Right */}
        <div className="flex items-center gap-2">

          <Button asChild size="sm" className="bg-white text-black border-0">
            <Link href="/projecthub/requests/new">
              <Plus className="h-4 w-4 mr-1.5" />
              Post request
            </Link>
          </Button>
          {user && (
            <Link href="/profile" className="hidden sm:block">
              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
                {user.firstName?.[0] || user.email?.[0] || 'U'}
              </div>
            </Link>
          )}
          {!user && (
            <Button asChild variant="outline" size="sm">
              <Link href="/login">
                <User className="h-4 w-4 mr-1.5" />
                Sign in
              </Link>
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 p-0 rounded-full hover:bg-slate-100"
          >
            <ShoppingCart className="h-5 w-5 text-slate-600" />
          </Button>

          {/* Center - Search */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search"
                className="w-full pl-9 h-9 border rounded-sm text-sm focus:bg-white"
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}