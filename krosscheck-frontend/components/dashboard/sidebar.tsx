// components/dashboard/sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  ClipboardList, 
  BookText, 
  FileQuestion,
  BarChart3,
  Users,
  Settings,
  HelpCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Icons } from '@/components/icons'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Exams', href: '/dashboard/exams', icon: ClipboardList },
  { name: 'Question Bank', href: '/dashboard/questions', icon: FileQuestion },
  { name: 'Content Library', href: '/dashboard/content', icon: BookText },
  { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
  { name: 'Students', href: '/dashboard/students', icon: Users },
]

export function DashboardSidebar() {
  const pathname = usePathname()

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
      {/* Sidebar component */}
      <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-slate-200 bg-white px-6 pb-4">
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <Icons.logo />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col">
          <ul role="list" className="flex flex-1 flex-col gap-y-7">
            <li>
              <ul role="list" className="-mx-2 space-y-1">
                {navigation.map((item) => {
                  const isActive = pathname === item.href
                  return (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        className={cn(
                          'group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold transition-colors',
                          isActive
                            ? 'bg-blue-50 text-blue-600'
                            : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                        )}
                      >
                        <item.icon
                          className={cn(
                            'h-6 w-6 shrink-0',
                            isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'
                          )}
                        />
                        {item.name}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </li>
            
            {/* Support section */}
            <li className="mt-auto">
              <ul role="list" className="-mx-2 space-y-1">
                <li>
                  <Link
                    href="/dashboard/settings"
                    className="group flex gap-x-3 rounded-md p-2 text-sm font-semibold leading-6 text-slate-700 hover:bg-slate-100 hover:text-blue-600"
                  >
                    <Settings className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                    Settings
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/help"
                    className="group flex gap-x-3 rounded-md p-2 text-sm font-semibold leading-6 text-slate-700 hover:bg-slate-100 hover:text-blue-600"
                  >
                    <HelpCircle className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                    Help & Support
                  </Link>
                </li>
              </ul>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  )
}