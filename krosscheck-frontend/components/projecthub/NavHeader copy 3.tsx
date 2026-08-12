'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
House,
FolderKanban,
BriefcaseBusiness,
Lightbulb,
Users,
X,
ChevronRight,
} from 'lucide-react'

interface NavHeaderProps {
isOpen: boolean
onClose: () => void
}

const navItems = [
{
label: 'Home',
href: '/projecthub',
icon: House,
},
{
label: 'Projects',
href: '/projecthub/projects',
icon: FolderKanban,
},
{
label: 'Jobs',
href: '/projecthub/requests/feed',
icon: BriefcaseBusiness,
},
{
label: 'Topics',
href: '/projecthub/topics',
icon: Lightbulb,
},
{
label: 'Creators',
href: '/projecthub/creators',
icon: Users,
},
]

export function NavHeader({
isOpen,
onClose,
}: NavHeaderProps) {
const pathname = usePathname()
const searchParams = useSearchParams()
const tab = searchParams.get('tab')

const isActive = (label: string) => {
if (label === 'Home') {
return pathname === '/projecthub' && !tab
}


if (label === 'Projects') {
  return pathname === '/projecthub' && tab === 'store'
}

if (label === 'Topics') {
  return pathname === '/projecthub' && tab === 'topics'
}

const item = navItems.find(
  (navItem) => navItem.label === label
)

return item
  ? pathname.startsWith(item.href.split('?')[0])
  : false


}

return (
<>
{/* =========================================
DESKTOP SECOND NAV
========================================== */} <nav className="hidden h-12 w-full border-b border-slate-200 bg-white lg:block"> <div className="h-full px-0"> <div className="flex h-full items-stretch">


        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.label)

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`
                flex h-full items-center gap-2 px-5
                border-b-2
                text-[13px] font-semibold
                tracking-[-0.01em]
                transition-colors duration-150
                ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 text-blue-700'
                    : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950'
                }
              `}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          )
        })}

      </div>
    </div>
  </nav>

  {/* =========================================
      MOBILE OVERLAY
  ========================================== */}
  <div
    className={`
      fixed inset-0 z-[60] bg-black/40
      transition-opacity duration-300
      lg:hidden
      ${
        isOpen
          ? 'pointer-events-auto opacity-100'
          : 'pointer-events-none opacity-0'
      }
    `}
    onClick={onClose}
  />

  {/* =========================================
      MOBILE RIGHT DRAWER
  ========================================== */}
  <aside
    className={`
      fixed right-0 top-0 z-[70]
      h-dvh w-[85%] max-w-[380px]
      overflow-y-auto
      bg-white shadow-2xl
      transition-transform duration-300 ease-out
      lg:hidden
      ${
        isOpen
          ? 'translate-x-0'
          : 'translate-x-full'
      }
    `}
  >

    {/* Drawer Header */}
    <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
      <span className="text-[17px] font-bold tracking-[-0.02em] text-slate-900">
        ProjectHub
      </span>

      <button
        type="button"
        onClick={onClose}
        className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        aria-label="Close menu"
      >
        <X className="h-5 w-5" />
      </button>
    </div>

    {/* Menu */}
    <nav className="p-3">

      <p className="mb-2 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
        Explore
      </p>

      <div className="space-y-1">

        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.label)

          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onClose}
              className={`
                flex min-h-12 items-center gap-3 rounded-xl px-3
                text-sm font-semibold
                transition-colors
                ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }
              `}
            >
              <span
                className={`
                  flex h-9 w-9 shrink-0 items-center justify-center rounded-lg
                  ${
                    active
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-slate-100 text-slate-500'
                  }
                `}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>

              <span className="flex-1">
                {item.label}
              </span>

              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          )
        })}

      </div>
    </nav>
  </aside>
</>
)
}
