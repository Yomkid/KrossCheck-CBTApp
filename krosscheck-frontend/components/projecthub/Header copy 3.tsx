'use client'

import Link from 'next/link'
import {
  Search,
  Menu,
  ShoppingCart,
  User,
} from 'lucide-react'

import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { useAuth } from '@/contexts/AuthContext'
import { Icons } from '../icons'

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const { user } = useAuth()

  const userInitial =
    user?.firstName?.[0]?.toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    'U'

  return (<header className="w-full border-b border-slate-200 bg-white"> <div className="mx-auto flex h-16 w-full items-center px-4 sm:px-6 lg:px-0">


    {/* Logo */}
    <Link
      href="/projecthub"
      className="flex shrink-0 items-center gap-2.5"
    >
      <span className="flex items-center justify-center">
        <Icons.projectHubLogo />
      </span>

      <span className="border-l border-slate-200 pl-2.5 text-[18px] font-bold tracking-[-0.03em] text-slate-900 sm:text-[20px]">
        ProjectHub
      </span>
    </Link>

    {/* Desktop Search */}
    <div className="mx-6 hidden min-w-0 flex-1 md:block lg:mx-10">
      <div className="mx-auto w-full max-w-xl">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <Input
            placeholder="Search projects, topics, creators..."
            className="h-10 w-full shadow-0 bg-slate-50 pl-10 pr-4 text-sm placeholder:text-slate-400 focus:bg-white"
          />
        </div>
      </div>
    </div>

    {/* Right Actions */}
    <div className="ml-auto flex items-center gap-1 sm:gap-2">

      {/* Mobile Search */}
      <Button
        variant="ghost"
        size="sm"
        className="h-10 w-10 p-0 md:hidden"
        aria-label="Search"
      >
        <Search className="h-5 w-5 text-slate-600" />
      </Button>

      {/* Desktop Post Request */}
      <Button
        asChild
        size="sm"
        className="hidden h-9 rounded-lg px-4 lg:inline-flex"
      >
        <Link href="/projecthub/requests/new">
          Post request
        </Link>
      </Button>

      {/* Cart */}
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="h-10 w-10 rounded-lg p-0 hover:bg-slate-100"
        aria-label="Shopping cart"
      >
        <Link href="/projecthub/cart">
          <ShoppingCart className="h-5 w-5 text-slate-600" />
        </Link>
      </Button>

      {/* User */}
      {user ? (
        <Link
          href="/profile"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700"
        >
          {userInitial}
        </Link>
      ) : (
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-10 w-10 rounded-full p-0"
          aria-label="Sign in"
        >
          <Link href="/login">
            <User className="h-5 w-5 text-slate-600" />
          </Link>
        </Button>
      )}

      {/* Mobile Menu — RIGHT SIDE */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onMenuClick}
        className="h-10 w-10 rounded-lg p-0 lg:hidden"
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5 text-slate-600" />
      </Button>

    </div>
  </div>
  </header>


  )
}
