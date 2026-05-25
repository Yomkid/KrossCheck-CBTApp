// app/categories/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { courseCategoriesService, CategoryTreeItem } from '@/lib/services/course-categories.service'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import {
  Search, FolderTree, ChevronRight, Code,
  BarChart3, TrendingUp, Camera, Music,
  Briefcase, Heart, Globe, Palette,
} from 'lucide-react'
import Link from 'next/link'

const iconMap: Record<string, any> = {
  code: Code,
  chart: BarChart3,
  trending: TrendingUp,
  camera: Camera,
  music: Music,
  briefcase: Briefcase,
  heart: Heart,
  globe: Globe,
  palette: Palette,
}

function CategoryCard({ category }: { category: CategoryTreeItem }) {
  const Icon = category.icon ? iconMap[category.icon] || FolderTree : FolderTree
  return (
    <Link href={`/categories/${category.slug}`}>
      <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 h-full">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
              <Icon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900">{category.name}</h3>
              {category.description && (
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{category.description}</p>
              )}
              <p className="text-xs text-gray-400 mt-2">
                {category.courseCount} course{category.courseCount !== 1 ? 's' : ''}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-gray-300 shrink-0 mt-1" />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function CategoriesIndexPage() {
  const [categories, setCategories] = useState<CategoryTreeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const tree = await courseCategoriesService.listPublic()
        setCategories(tree)
      } catch (err) {
        console.error('Failed to load categories:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchCategories()
  }, [])

  const filtered = search
    ? categories.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.description?.toLowerCase().includes(search.toLowerCase())
      )
    : categories

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-4">Explore Categories</h1>
          <p className="text-blue-100 text-lg mb-8 max-w-xl mx-auto">
            Discover courses across various fields and find the perfect one for your career goals
          </p>
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-12 h-12 bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:bg-white/20"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(9)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <FolderTree className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <h2 className="text-xl font-medium">No categories found</h2>
            <p className="mt-2">Try a different search term</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}