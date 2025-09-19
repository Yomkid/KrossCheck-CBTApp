// components/dashboard/header.tsx
'use client'

import { Bell, Search, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserMenu } from '@/components/dashboard/user-menu'
import { User } from '@/types/auth'
import  NotificationBell from '@/components/dashboard/NotificationBell'


interface DashboardHeaderProps {
  onMenuClick: () => void
  user: User | null
}

export function DashboardHeader({ onMenuClick, user }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-slate-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
      {/* Mobile menu button */}
      <Button variant="ghost" className="-m-2.5 p-2.5 lg:hidden" onClick={onMenuClick}>
        <Menu className="h-6 w-6" />
      </Button>

      {/* Separator */}
      <div className="h-6 w-px bg-slate-200 lg:hidden" />

      {/* Search */}
      <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
        <div className="relative flex flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <Input
            type="text"
            placeholder="Search..."
            className="pl-10 pr-3 py-2 border-slate-300 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-x-4 lg:gap-x-6">
        {/* Notifications */}
        {/* <Button variant="ghost" className="relative p-2">
          <Bell className="h-5 w-5 text-slate-600" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
            3
          </span>
        </Button> */}
        <NotificationBell />

        {/* Separator */}
        <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-slate-200" />

        {/* User menu */}
        <UserMenu user={user} />
      </div>
    </header>
  )
}
