// /src/components/projecthub/MarketplaceFilters.tsx

'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { LEVEL_OPTIONS } from '@/types/projecthub'
import type { ProjectType } from '@/types/projecthub'

const CATEGORIES: { value: ProjectType | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All types' },
  { value: 'ACADEMIC', label: 'Academic' },
  { value: 'PRACTICAL', label: 'Practical' },
  { value: 'HYBRID', label: 'Hybrid' },
]

const SORT_OPTIONS = [
  { value: 'createdAt_desc', label: 'Newest' },
  { value: 'sales_desc', label: 'Best selling' },
  { value: 'rating_desc', label: 'Top rated' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
]

interface MarketplaceFiltersProps {
  tab: 'store' | 'topics' | 'requests'
}

export function MarketplaceFilters({ tab }: MarketplaceFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString())
      if (!value || value === 'ALL') {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      params.delete('page')
      router.push(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [router, pathname, searchParams],
  )

  const search = searchParams.get('search') ?? ''
  const category = searchParams.get('category') ?? 'ALL'
  const level = searchParams.get('level') ?? ''
  const sort = searchParams.get('sort') ?? ''
  const hasFilters = !!(searchParams.get('category') || searchParams.get('level') || searchParams.get('search') || searchParams.get('sort'))

  function clearAll() {
    router.push(pathname, { scroll: false })
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Row 1: Search + Clear */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            className="pl-8 h-9 text-sm w-full"
            placeholder={
              tab === 'store'
                ? 'Search projects, tech stack, keywords…'
                : tab === 'topics'
                  ? 'Search topic ideas…'
                  : 'Search open requests…'
            }
            defaultValue={search}
            onChange={e => {
              const v = e.target.value
              const params = new URLSearchParams(searchParams.toString())
              if (v) params.set('search', v)
              else params.delete('search')
              params.delete('page')
              router.push(`${pathname}?${params.toString()}`, { scroll: false })
            }}
          />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="h-9 gap-1 text-muted-foreground whitespace-nowrap">
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      {/* Row 2: All filter chips together */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Category chips */}
        {CATEGORIES.map(c => (
          <button
            key={c.value}
            onClick={() => setParam('category', c.value)}
            className={cn(
              'h-9 rounded-full border px-3 text-xs font-medium transition-colors whitespace-nowrap',
              category === c.value || (c.value === 'ALL' && !searchParams.get('category'))
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border hover:border-foreground/40',
            )}
          >
            {c.label}
          </button>
        ))}

        <div className="h-4 w-px bg-border mx-1" />
        <div className="flex gap-3">
          {/* Institution level */}
          <Select value={level || 'ALL'} onValueChange={v => setParam('level', v)}>
            <SelectTrigger className="h-9 w-[110px] text-xs rounded-full">
              <SelectValue placeholder="Level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All levels</SelectItem>
              {LEVEL_OPTIONS.map(l => (
                <SelectItem key={l} value={l}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort — only for store */}
          {tab === 'store' && (
            <Select value={sort || 'createdAt_desc'} onValueChange={v => setParam('sort', v)}>
              <SelectTrigger className="h-9 w-[130px] text-xs rounded-full">
                <SlidersHorizontal className="h-3 w-3 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map(o => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

        </div>

        {/* Budget range — only for requests */}
        {tab === 'requests' && (
          <>
            <div className="h-4 w-px bg-border mx-1" />
            {[
              { label: 'Under ₦10k', value: 'under10k' },
              { label: '₦10k–₦30k', value: '10k_30k' },
              { label: '₦30k+', value: 'above30k' },
            ].map(b => (
              <button
                key={b.value}
                onClick={() => setParam('budget', b.value)}
                className={cn(
                  'h-9 rounded-full border px-3 text-xs font-medium transition-colors whitespace-nowrap',
                  searchParams.get('budget') === b.value
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-transparent text-muted-foreground border-border hover:border-foreground/40',
                )}
              >
                {b.label}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  )
}