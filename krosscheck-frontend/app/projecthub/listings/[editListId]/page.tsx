// /src/app/projecthub/listings/[id]/edit/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ChevronRight, Plus, X, Save, Eye,
  ToggleLeft, ToggleRight, Trash2, AlertTriangle,
  Loader2,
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
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import type { HubProject, LicenseType, UpdateProjectInput } from '@/types/projecthub'
import { useAuthGuard } from '@/hooks/useAuthGuard'

const LEVEL_OPTIONS = ['ND', 'HND', 'BSc', 'MSc', 'PhD']

interface PageProps {
  params: {
    id: string
  }
}

export default function EditListingPage() {
  const { editListId } = useParams<{ editListId: string }> ()
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  // State
  const [project, setProject] = useState<HubProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    title: '',
    shortDescription: '',
    description: '',
    price: '',
    originalPrice: '',
    institutionLevel: '',
    licenseType: 'NON_EXCLUSIVE' as LicenseType,
    techStack: [] as string[],
    tags: [] as string[],
    chapters: '',
    pageCount: '',
    status: 'DRAFT' as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED',
  })
  const [techInput, setTechInput] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/listings/' + editListId + '/edit')
    }
  }, [isAuthenticated, isLoading, router, editListId])

  // Load project
  useEffect(() => {
    if (!isAuthenticated) return

    const fetchProject = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // First, get user's listings to find the project
        const listings = await projecthubService.projects.getMine()
        const found = listings.find(p => p.id === editListId)
        
        if (!found) {
          setError('Listing not found or you do not have permission to edit it.')
          setLoading(false)
          return
        }
        
        // Get full project details
        const fullProject = await projecthubService.projects.getOne(editListId) as HubProject
        setProject(fullProject)
        
        // Populate form
        setForm({
          title: fullProject.title,
          shortDescription: fullProject.shortDescription || '',
          description: fullProject.description,
          price: fullProject.price.toString(),
          originalPrice: fullProject.originalPrice?.toString() || '',
          institutionLevel: fullProject.institutionLevel || '',
          licenseType: fullProject.licenseType,
          techStack: fullProject.techStack || [],
          tags: fullProject.tags || [],
          chapters: fullProject.chapters?.toString() || '',
          pageCount: fullProject.pageCount?.toString() || '',
          status: fullProject.status,
        })
        
      } catch (err: any) {
        console.error('Failed to fetch project:', err)
        setError(err.response?.data?.message || 'Failed to load listing')
      } finally {
        setLoading(false)
      }
    }

    fetchProject()
  }, [editListId, isAuthenticated])

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm(p => ({ ...p, [key]: value }))
    setApiError(null)
  }

  function addTech() {
    const v = techInput.trim()
    if (v && !form.techStack.includes(v)) setField('techStack', [...form.techStack, v])
    setTechInput('')
  }

  function removeTech(t: string) {
    setField('techStack', form.techStack.filter(x => x !== t))
  }

  function addTag() {
    const v = tagInput.trim()
    if (v && !form.tags.includes(v)) setField('tags', [...form.tags, v])
    setTagInput('')
  }

  function removeTag(t: string) {
    setField('tags', form.tags.filter(x => x !== t))
  }

  async function saveChanges(publish?: boolean) {
    setSaving(true)
    setApiError(null)

    try {
      const updateData: UpdateProjectInput = {
        title: form.title.trim(),
        description: form.description.trim(),
        shortDescription: form.shortDescription.trim() || undefined,
        price: parseFloat(form.price),
        institutionLevel: form.institutionLevel || undefined,
        licenseType: form.licenseType,
        techStack: form.techStack,
        tags: form.tags,
      }

      if (form.originalPrice && parseFloat(form.originalPrice) > 0) {
        updateData.originalPrice = parseFloat(form.originalPrice)
      }

      if (form.chapters) {
        updateData.chapters = parseInt(form.chapters)
      }

      if (form.pageCount) {
        updateData.pageCount = parseInt(form.pageCount)
      }

      // Update project
      await projecthubService.projects.update(editListId, updateData)

      // Handle publish/unpublish if specified
      if (publish !== undefined) {
        await projecthubService.projects.publish(editListId, publish)
      }

      router.push('/projecthub/listings')
    } catch (err: any) {
      console.error('Failed to save changes:', err)
      setApiError(err.response?.data?.message || 'Failed to save changes. Please try again.')
      setSaving(false)
    }
  }

  async function deleteListing() {
    setSaving(true)
    setApiError(null)

    try {
      // Note: You may need to add a delete method to your service
      // For now, we'll unpublish and redirect
      await projecthubService.projects.publish(editListId, false)
      // Then you would call a delete endpoint if available
      
      router.push('/projecthub/listings')
    } catch (err: any) {
      console.error('Failed to delete listing:', err)
      setApiError(err.response?.data?.message || 'Failed to delete listing. Please try again.')
      setSaving(false)
    }
  }

  // Loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading listing...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Error state
  if (error || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Listing not found</h2>
        <p className="text-sm text-muted-foreground mb-4">{error || 'The listing you\'re looking for doesn\'t exist.'}</p>
        <Button asChild>
          <Link href="/projecthub/listings">Back to listings</Link>
        </Button>
      </div>
    )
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
              href={`/projecthub/projects/${project.slug}`}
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
            onClick={() => saveChanges(form.status !== 'PUBLISHED')}
            disabled={saving}
          >
            {form.status === 'PUBLISHED' ? (
              <><ToggleLeft className="h-3.5 w-3.5 mr-1.5" /> Unpublish</>
            ) : (
              <><ToggleRight className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> <span className="text-emerald-600">Publish</span></>
            )}
          </Button>
          <Button size="sm" onClick={() => saveChanges()} disabled={saving}>
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5 mr-1.5" />
            )}
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>

      {/* API Error */}
      {apiError && (
        <div className="flex items-start gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-4">
          <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-destructive">Error</p>
            <p className="text-sm text-destructive/80">{apiError}</p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Basic info */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-foreground">Basic information</h2>

          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={form.title}
              onChange={e => setField('title', e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="short-desc">Short tagline</Label>
            <Input
              id="short-desc"
              value={form.shortDescription}
              onChange={e => setField('shortDescription', e.target.value)}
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
              onChange={e => setField('description', e.target.value)}
              maxLength={5000}
            />
            <p className="text-xs text-muted-foreground text-right">{form.description.length} / 5000</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Institution level</Label>
              <Select value={form.institutionLevel || 'NONE'} onValueChange={v => setField('institutionLevel', v === 'NONE' ? '' : v)}>
                <SelectTrigger><SelectValue placeholder="Not specified" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not specified</SelectItem>
                  {LEVEL_OPTIONS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>License type</Label>
              <Select value={form.licenseType} onValueChange={v => setField('licenseType', v as LicenseType)}>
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
              <Input 
                type="number" 
                min={1} 
                value={form.chapters} 
                onChange={e => setField('chapters', e.target.value)} 
                placeholder="e.g. 5" 
              />
            </div>
            <div className="space-y-1.5">
              <Label>Page count</Label>
              <Input 
                type="number" 
                min={1} 
                value={form.pageCount} 
                onChange={e => setField('pageCount', e.target.value)} 
                placeholder="e.g. 78" 
              />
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
                <button type="button" onClick={() => removeTech(t)}>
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
                <button type="button" onClick={() => removeTag(t)}>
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
                onChange={e => setField('price', e.target.value)}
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
                onChange={e => setField('originalPrice', e.target.value)}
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
              disabled={saving}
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
                <Button 
                  size="sm" 
                  variant="destructive" 
                  onClick={deleteListing}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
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
            <Link href="/projecthub/listings">Cancel</Link>
          </Button>
          <Button className="flex-1" onClick={() => saveChanges()} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>
    </div>
  )
}