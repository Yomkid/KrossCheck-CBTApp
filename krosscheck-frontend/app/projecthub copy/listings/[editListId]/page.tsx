'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronRight, Plus, X, Save, Eye,
  ToggleLeft, ToggleRight, Trash2, AlertTriangle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/system/separator'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { formatCurrency, cn } from '@/lib/utils/projecthub'
import { MOCK_PROJECTS } from '@/lib/api/mock-data'
import type { LicenseType } from '@/types/1projecthub'

const LEVEL_OPTIONS = Array.from(
  new Set(
    MOCK_PROJECTS
      .map(project => project.institutionLevel)
      .filter((level): level is string => Boolean(level))
  )
)

export default function EditListingPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const base = MOCK_PROJECTS.find(p => p.id === params.id) ?? MOCK_PROJECTS[0]

  const [form, setForm] = useState({
    title: base.title,
    shortDescription: base.shortDescription ?? '',
    description: base.description,
    price: base.price.toString(),
    originalPrice: base.originalPrice?.toString() ?? '',
    institutionLevel: base.institutionLevel ?? '',
    licenseType: base.licenseType as LicenseType,
    techStack: [...base.techStack],
    tags: [...base.tags],
    chapters: base.chapters?.toString() ?? '',
    pageCount: base.pageCount?.toString() ?? '',
    status: base.status,
  })

  const [techInput, setTechInput] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm(p => ({ ...p, [key]: value }))
  }

  function addTech() {
    const v = techInput.trim()
    if (v && !form.techStack.includes(v)) set('techStack', [...form.techStack, v])
    setTechInput('')
  }

  function addTag() {
    const v = tagInput.trim()
    if (v && !form.tags.includes(v)) set('tags', [...form.tags, v])
    setTagInput('')
  }

  async function save(publish?: boolean) {
    setSaving(true)
    await new Promise(r => setTimeout(r, 1000))
    if (publish !== undefined) set('status', publish ? 'PUBLISHED' : 'DRAFT')
    setSaving(false)
    router.push('/projecthub/listings')
  }

  const priceNum = parseFloat(form.price) || 0
  const earning = Math.round(priceNum * 0.8)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub/listings" className="hover:text-foreground">My listings</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground line-clamp-1">Edit listing</span>
      </nav>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Edit listing</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className={cn(
              'text-xs font-medium border rounded-full px-2.5 py-0.5',
              form.status === 'PUBLISHED'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200',
            )}>
              {form.status === 'PUBLISHED' ? 'Published' : 'Draft'}
            </span>
            <Link
              href={`/projecthub/projects/${base.slug}`}
              className="text-xs text-primary hover:underline flex items-center gap-0.5"
              target="_blank"
            >
              <Eye className="h-3 w-3" /> View public page
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => save(form.status !== 'PUBLISHED')}
            disabled={saving}
          >
            {form.status === 'PUBLISHED' ? (
              <><ToggleLeft className="h-3.5 w-3.5 mr-1.5" /> Unpublish</>
            ) : (
              <><ToggleRight className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> <span className="text-emerald-600">Publish</span></>
            )}
          </Button>
          <Button size="sm" onClick={() => save()} disabled={saving}>
            <Save className="h-3.5 w-3.5 mr-1.5" />
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        {/* Basic info */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-foreground">Basic information</h2>

          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={form.title}
              onChange={e => set('title', e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="short-desc">Short tagline</Label>
            <Input
              id="short-desc"
              value={form.shortDescription}
              onChange={e => set('shortDescription', e.target.value)}
              placeholder="One-line summary for cards and previews"
              maxLength={300}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={6}
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
            <p className="text-xs text-muted-foreground text-right">{form.description.length} / 5000</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Institution level</Label>
              <Select value={form.institutionLevel || 'NONE'} onValueChange={v => set('institutionLevel', v === 'NONE' ? '' : v)}>
                <SelectTrigger><SelectValue placeholder="Not specified" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not specified</SelectItem>
                  {LEVEL_OPTIONS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>License type</Label>
              <Select value={form.licenseType} onValueChange={v => set('licenseType', v as LicenseType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NON_EXCLUSIVE">Non-exclusive</SelectItem>
                  <SelectItem value="EXCLUSIVE">Exclusive</SelectItem>
                  <SelectItem value="PORTFOLIO">Portfolio</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Chapters</Label>
              <Input type="number" min={1} value={form.chapters} onChange={e => set('chapters', e.target.value)} placeholder="e.g. 5" />
            </div>
            <div className="space-y-1.5">
              <Label>Page count</Label>
              <Input type="number" min={1} value={form.pageCount} onChange={e => set('pageCount', e.target.value)} placeholder="e.g. 78" />
            </div>
          </div>
        </section>

        <Separator />

        {/* Tech stack */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Tech stack</h2>
          <div className="flex gap-2">
            <Input
              placeholder="Add technology…"
              value={techInput}
              onChange={e => setTechInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTech() } }}
            />
            <Button type="button" variant="outline" size="icon" onClick={addTech}><Plus className="h-4 w-4" /></Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {form.techStack.map(t => (
              <span key={t} className="inline-flex items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5 text-xs">
                {t}
                <button type="button" onClick={() => set('techStack', form.techStack.filter(x => x !== t))}>
                  <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                </button>
              </span>
            ))}
          </div>
        </section>

        <Separator />

        {/* Tags */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Tags</h2>
          <div className="flex gap-2">
            <Input
              placeholder="Add tag…"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
            />
            <Button type="button" variant="outline" size="icon" onClick={addTag}><Plus className="h-4 w-4" /></Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {form.tags.map(t => (
              <span key={t} className="inline-flex items-center gap-1 rounded-full border bg-primary/10 text-primary px-2.5 py-0.5 text-xs">
                #{t}
                <button type="button" onClick={() => set('tags', form.tags.filter(x => x !== t))}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </section>

        <Separator />

        {/* Pricing */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-foreground">Pricing</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="price">Price (₦)</Label>
              <Input
                id="price"
                type="number"
                min={0}
                value={form.price}
                onChange={e => set('price', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="orig-price">
                Original price (₦) <span className="text-muted-foreground text-xs">(optional discount)</span>
              </Label>
              <Input
                id="orig-price"
                type="number"
                min={0}
                value={form.originalPrice}
                onChange={e => set('originalPrice', e.target.value)}
              />
            </div>
          </div>

          {priceNum > 0 && (
            <div className="rounded-xl bg-muted/40 border p-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Your earnings per sale (80%)</span>
              <span className="font-semibold text-emerald-600">{formatCurrency(earning)}</span>
            </div>
          )}
        </section>

        <Separator />

        {/* Danger zone */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Danger zone</h2>
          {!showDeleteConfirm ? (
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" /> Delete listing
            </Button>
          ) : (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">
                  Are you sure? This will permanently delete this listing and all its files. This cannot be undone.
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="destructive" onClick={() => router.push('/projecthub/listings')}>
                  Yes, delete listing
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </section>

        {/* Bottom save */}
        <div className="flex gap-3 pt-4 border-t">
          <Button variant="outline" asChild className="flex-shrink-0">
            <Link href="/projecthub/listings">Discard</Link>
          </Button>
          <Button className="flex-1" onClick={() => save()} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>
    </div>
  )
}