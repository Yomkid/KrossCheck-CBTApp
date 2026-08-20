// /src/app/projects/page.tsx

'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
    Search,
    SlidersHorizontal,
    ChevronRight,
    ChevronLeft,
    Package,
    X,
    ArrowUpDown,
    FilePlus2,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Separator } from '@/components/system/separator'
import { InlineProjectCard } from '@/components/projecthub/InlineProjectCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubProject, ProjectType, ProjectQueryInput } from '@/lib/services/projecthub.service'
import { CompactProjectCard } from '@/components/projecthub/CompactProjectCard'

const CATEGORIES: { id: ProjectType | 'ALL'; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'ACADEMIC', label: 'Academic' },
    { id: 'PRACTICAL', label: 'Developer' },
    { id: 'HYBRID', label: 'Hybrid' },
]

const SORT_OPTIONS: {
    id: string
    label: string
    sortBy: ProjectQueryInput['sortBy']
    sortOrder: 'asc' | 'desc'
}[] = [
        { id: 'newest', label: 'Newest', sortBy: 'createdAt', sortOrder: 'desc' },
        { id: 'rating', label: 'Top rated', sortBy: 'rating', sortOrder: 'desc' },
        { id: 'sales', label: 'Best selling', sortBy: 'sales', sortOrder: 'desc' },
        { id: 'price_asc', label: 'Price: low to high', sortBy: 'price', sortOrder: 'asc' },
        { id: 'price_desc', label: 'Price: high to low', sortBy: 'price', sortOrder: 'desc' },
    ]

const LIMIT = 12

export default function ProjectsListingPage() {
    const [projects, setProjects] = useState<HubProject[]>([])
    const [total, setTotal] = useState(0)
    const [pages, setPages] = useState(1)
    const [page, setPage] = useState(1)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [searchInput, setSearchInput] = useState('')
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState<ProjectType | 'ALL'>('ALL')
    const [sortId, setSortId] = useState('newest')
    const [minPrice, setMinPrice] = useState('')
    const [maxPrice, setMaxPrice] = useState('')
    const [showFilters, setShowFilters] = useState(false)

    const activeSort = SORT_OPTIONS.find((s) => s.id === sortId) ?? SORT_OPTIONS[0]

    const fetchProjects = useCallback(async () => {
        try {
            setLoading(true)
            setError(null)

            const params: ProjectQueryInput = {
                status: 'PUBLISHED',
                page,
                limit: LIMIT,
                sortBy: activeSort.sortBy,
                sortOrder: activeSort.sortOrder,
            }
            if (search) params.search = search
            if (category !== 'ALL') params.category = category
            if (minPrice) params.minPrice = Number(minPrice)
            if (maxPrice) params.maxPrice = Number(maxPrice)

            const data = await projecthubService.projects.list(params)
            setProjects(data.items)
            setTotal(data.pagination.total)
            setPages(data.pagination.pages)
        } catch (err: any) {
            console.error('Failed to fetch projects:', err)
            setError(err.response?.data?.message || 'Failed to load projects')
        } finally {
            setLoading(false)
        }
    }, [page, search, category, activeSort, minPrice, maxPrice])

    useEffect(() => {
        fetchProjects()
    }, [fetchProjects])

    // Reset to page 1 whenever a filter changes
    useEffect(() => {
        setPage(1)
    }, [search, category, sortId, minPrice, maxPrice])

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setSearch(searchInput.trim())
    }

    const clearFilters = () => {
        setSearchInput('')
        setSearch('')
        setCategory('ALL')
        setSortId('newest')
        setMinPrice('')
        setMaxPrice('')
    }

    const hasActiveFilters = !!search || category !== 'ALL' || !!minPrice || !!maxPrice

    return (
        <div className="mx-auto w-full max-w-6xl pb-10">
            {/* Header */}
            <div className="mb-3">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">Projects</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Ready-made academic and developer work from verified creators
                </p>
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px] mt-3">


                {/* Results */}
                <main className="min-w-0">
                    {/* Search + sort */}
                    <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <form onSubmit={handleSearchSubmit} className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search projects, tags, tech stack..."
                                className="pl-9"
                            />
                        </form>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="rounded-full lg:hidden"
                                onClick={() => setShowFilters((v) => !v)}
                            >
                                <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" /> Filters
                            </Button>

                            <div className="relative">
                                <select
                                    value={sortId}
                                    onChange={(e) => setSortId(e.target.value)}
                                    className="h-9 appearance-none rounded-full border bg-card pl-3 pr-8 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                                >
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.id} value={opt.id}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <ArrowUpDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                            </div>
                        </div>
                    </div>

                    {/* Category pills */}
                    <div className="mb-3 flex flex-wrap gap-2">
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setCategory(cat.id)}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${category === cat.id
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                    {/* <div className="mb-3 text-xs text-muted-foreground">
                        {loading ? 'Loading...' : `${total} project${total === 1 ? '' : 's'} found`}
                    </div> */}
                    <Separator />


                    {loading ? (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="h-64 animate-pulse rounded-xl border bg-muted/40" />
                            ))}
                        </div>
                    ) : error ? (
                        <EmptyState icon={Package} title="Couldn't load projects" description={error} />
                    ) : projects.length === 0 ? (
                        <EmptyState
                            icon={Package}
                            title="No projects found"
                            description={
                                hasActiveFilters
                                    ? 'Try adjusting your search or filters.'
                                    : 'No projects have been published yet.'
                            }
                        />
                    ) : (
                        <>
                            <div className="mt-3 space-y-6">
                                {projects.map((project) => (
                                    <CompactProjectCard key={project.id} project={project} />
                                ))}
                            </div>

                            {pages > 1 && (
                                <div className="mt-6 flex items-center justify-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                        disabled={page <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    >
                                        <ChevronLeft className="h-3.5 w-3.5" />
                                    </Button>
                                    <span className="text-xs text-muted-foreground">
                                        Page {page} of {pages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="rounded-full"
                                        disabled={page >= pages}
                                        onClick={() => setPage((p) => Math.min(pages, p + 1))}
                                    >
                                        <ChevronRight className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </main>

                {/* Filter sidebar */}
                <aside className={`${showFilters ? 'block' : 'hidden'} lg:sticky lg:top-4 lg:block`}>
                    <div className="space-y-4 rounded-xl border bg-card p-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold text-foreground">Filters</h2>
                            {hasActiveFilters && (
                                <button
                                    onClick={clearFilters}
                                    className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-3 w-3" /> Clear
                                </button>
                            )}
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-medium text-foreground">Price range</p>
                            <div className="flex items-center gap-2">
                                <Input
                                    type="number"
                                    min={0}
                                    placeholder="Min"
                                    value={minPrice}
                                    onChange={(e) => setMinPrice(e.target.value)}
                                    className="h-8 text-xs"
                                />
                                <span className="text-xs text-muted-foreground">–</span>
                                <Input
                                    type="number"
                                    min={0}
                                    placeholder="Max"
                                    value={maxPrice}
                                    onChange={(e) => setMaxPrice(e.target.value)}
                                    className="h-8 text-xs"
                                />
                            </div>
                        </div>

                        <Separator />

                        <div>
                            <p className="mb-2 text-xs font-medium text-foreground">Category</p>
                            <div className="space-y-1">
                                {CATEGORIES.map((cat) => (
                                    <button
                                        key={cat.id}
                                        onClick={() => setCategory(cat.id)}
                                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium ${category === cat.id
                                            ? 'bg-muted text-foreground'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                            }`}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 rounded-xl border bg-muted/30 p-4">
                        <p className="text-sm font-semibold text-foreground">Can't find what you need?</p>
                        <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                            Post a request and let creators bid on your project.
                        </p>
                        <Button size="sm" className="mt-3 w-full rounded-full" asChild>
                            <Link href="/projecthub/requests/new">
                                <FilePlus2 className="mr-1.5 h-3.5 w-3.5" /> Post a request
                            </Link>
                        </Button>
                    </div>
                </aside>
            </div>
        </div>
    )
}