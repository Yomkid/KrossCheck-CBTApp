'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { ShoppingBag, Lightbulb, Briefcase } from 'lucide-react'
import { cn } from '@/lib/utils/projecthub'
import type { MarketplaceTab } from '@/types/projecthub'

const TABS: { value: MarketplaceTab; label: string; icon: React.ElementType; description: string }[] = [
  {
    value: 'store',
    label: 'Project store',
    icon: ShoppingBag,
    description: 'Buy ready-made projects',
  },
  {
    value: 'topics',
    label: 'Topic ideas',
    icon: Lightbulb,
    description: 'Browse project ideas',
  },
  {
    value: 'requests',
    label: 'Open requests',
    icon: Briefcase,
    description: 'Request a custom project',
  },
]

interface MarketplaceTabsProps {
  activeTab: MarketplaceTab
}

export function MarketplaceTabs({ activeTab }: MarketplaceTabsProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function switchTab(tab: MarketplaceTab) {
    const params = new URLSearchParams()
    params.set('tab', tab)
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="flex items-center gap-1 rounded-xl bg-muted p-1 w-fit mb-4">
      {TABS.map(tab => {
        const Icon = tab.icon
        const isActive = activeTab === tab.value
        return (
          <button
            key={tab.value}
            onClick={() => switchTab(tab.value)}
            className={cn(
              'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all',
              isActive
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}