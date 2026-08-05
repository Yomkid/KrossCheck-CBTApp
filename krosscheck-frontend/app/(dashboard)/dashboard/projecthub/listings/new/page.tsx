// /src/app/projecthub/listings/new/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronRight, Plus, X, Upload, FileText,
  Code2, Package, CheckCircle2, Info, Eye,
  Loader2, AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/system/textarea'
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { cn, formatCurrency } from '@/lib/utils/projecthub'
import { LEVEL_OPTIONS } from '@/types/1projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import type { ProjectType, DeliverableType, LicenseType, CreateProjectInput } from '@/types/projecthub'

const STEPS = [
  { id: 1, label: 'Basic info' },
  { id: 2, label: 'Files & deliverables' },
  { id: 3, label: 'Pricing & publish' },
]

interface ProjectFile {
  id: string
  label: string
  fileUrl: string
  type: DeliverableType
  sizeBytes?: number
  isPreview: boolean
}

interface FormState {
  title: string
  shortDescription: string
  description: string
  category: ProjectType | ''
  tags: string[]
  institutionLevel: string
  techStack: string[]
  chapters: string
  pageCount: string
  language: string
  licenseType: LicenseType
  files: ProjectFile[]
  price: string
  originalPrice: string
  thumbnailUrl: string
  topicIds: string[]
}

const DELIVERABLE_TYPE_OPTIONS: { value: DeliverableType; label: string; icon: React.ElementType }[] = [
  { value: 'PDF', label: 'PDF document', icon: FileText },
  { value: 'DOCX', label: 'Word document (DOCX)', icon: FileText },
  { value: 'ZIP', label: 'Source code (ZIP)', icon: Package },
  { value: 'GITHUB_LINK', label: 'GitHub repository', icon: Code2 },
  { value: 'EXTERNAL_LINK', label: 'External link', icon: Code2 },
]

export default function NewListingPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/listings/new')
    }
  }, [isAuthenticated, isLoading, router])

  const [step, setStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [tagInput, setTagInput] = useState('')
  const [techInput, setTechInput] = useState('')
  const [apiError, setApiError] = useState<string | null>(null)

  const [form, setForm] = useState<FormState>({
    title: '',
    shortDescription: '',
    description: '',
    category: '',
    tags: [],
    institutionLevel: '',
    techStack: [],
    chapters: '',
    pageCount: '',
    language: 'en',
    licenseType: 'NON_EXCLUSIVE',
    files: [],
    price: '',
    originalPrice: '',
    thumbnailUrl: '',
    topicIds: [],
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Show loading state while checking auth
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(p => ({ ...p, [key]: value }))
    if (errors[key]) setErrors(p => { const e = { ...p }; delete e[key]; return e })
    setApiError(null)
  }

  function addTag() {
    const v = tagInput.trim()
    if (v && !form.tags.includes(v) && form.tags.length < 10) {
      setField('tags', [...form.tags, v])
    }
    setTagInput('')
  }

  function removeTag(t: string) { setField('tags', form.tags.filter(x => x !== t)) }

  function addTech() {
    const v = techInput.trim()
    if (v && !form.techStack.includes(v)) setField('techStack', [...form.techStack, v])
    setTechInput('')
  }

  function removeTech(t: string) { setField('techStack', form.techStack.filter(x => x !== t)) }

  function addFile() {
    const newFile: ProjectFile = {
      id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      label: '',
      fileUrl: '',
      type: 'PDF',
      isPreview: false,
    }
    setField('files', [...form.files, newFile])
  }

  function updateFile(id: string, key: keyof ProjectFile, value: any) {
    setField('files', form.files.map(f => f.id === id ? { ...f, [key]: value } : f))
  }

  function removeFile(id: string) { setField('files', form.files.filter(f => f.id !== id)) }

  function validateStep1() {
    const e: Record<string, string> = {}
    if (!form.title.trim() || form.title.length < 5) e.title = 'Title must be at least 5 characters.'
    if (!form.description.trim() || form.description.length < 50) e.description = 'Description must be at least 50 characters.'
    if (!form.category) e.category = 'Please select a project type.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function validateStep2() {
    const e: Record<string, string> = {}
    const nonPreview = form.files.filter(f => !f.isPreview)
    if (nonPreview.length === 0) e.files = 'Add at least one deliverable file.'
    if (form.files.some(f => !f.fileUrl.trim())) e.fileUrls = 'All files must have a URL.'
    if (form.files.some(f => !f.label.trim())) e.fileLabels = 'All files must have a label.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function validateStep3() {
    const e: Record<string, string> = {}
    if (!form.price || parseFloat(form.price) <= 0) e.price = 'Please set a price.'
    if (form.originalPrice && parseFloat(form.originalPrice) <= parseFloat(form.price)) {
      e.originalPrice = 'Original price must be higher than current price.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function nextStep() {
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    setStep(s => s + 1)
    setApiError(null)
  }

  // Build the payload for the API
  function buildPayload(): CreateProjectInput {
    const payload: CreateProjectInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      shortDescription: form.shortDescription.trim() || undefined,
      category: form.category as ProjectType,
      tags: form.tags,
      price: parseFloat(form.price),
      licenseType: form.licenseType,
      techStack: form.techStack,
      language: form.language,
    }

    if (form.originalPrice && parseFloat(form.originalPrice) > 0) {
      payload.originalPrice = parseFloat(form.originalPrice)
    }

    if (form.institutionLevel) {
      payload.institutionLevel = form.institutionLevel
    }

    if (form.chapters) {
      payload.chapters = parseInt(form.chapters)
    }

    if (form.pageCount) {
      payload.pageCount = parseInt(form.pageCount)
    }

    if (form.thumbnailUrl) {
      payload.thumbnailUrl = form.thumbnailUrl
    }

    if (form.files.length > 0) {
      payload.files = form.files.map(f => ({
        label: f.label,
        fileUrl: f.fileUrl,
        type: f.type,
        sizeBytes: f.sizeBytes,
        isPreview: f.isPreview,
      }))
    }

    if (form.topicIds.length > 0) {
      payload.topicIds = form.topicIds
    }

    return payload
  }

  async function publish() {
    if (!validateStep3()) return
    
    setSubmitting(true)
    setApiError(null)

    try {
      const payload = buildPayload()
      const result = await projecthubService.projects.create(payload)
      
      // Publish the project
      await projecthubService.projects.publish(result.id, true)
      
      router.push('/projecthub/listings?status=PUBLISHED')
    } catch (err: any) {
      console.error('Failed to create listing:', err)
      setApiError(err.response?.data?.message || 'Failed to create listing. Please try again.')
      setSubmitting(false)
    }
  }

  async function saveDraft() {
    setSubmitting(true)
    setApiError(null)

    try {
      const payload = buildPayload()
      const result = await projecthubService.projects.create(payload)
      
      // Project is created as DRAFT by default
      router.push('/projecthub/listings?status=DRAFT')
    } catch (err: any) {
      console.error('Failed to save draft:', err)
      setApiError(err.response?.data?.message || 'Failed to save draft. Please try again.')
      setSubmitting(false)
    }
  }

  const priceNum = parseFloat(form.price) || 0
  const earning = Math.round(priceNum * 0.8)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub/listings" className="hover:text-foreground">My listings</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">New listing</span>
      </nav>

      <div>
        <h1 className="text-xl font-bold text-foreground">Create a new listing</h1>
        <p className="text-sm text-muted-foreground mt-1">
          List your completed project for buyers to purchase instantly.
        </p>
      </div>

      {/* API Error */}
      {apiError && (
        <div className="flex items-start gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-4">
          <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-destructive">Error</p>
            <p className="text-sm text-destructive/80">{apiError}</p>
          </div>
        </div>
      )}

      {/* Stepper */}
      <div className="flex items-center gap-0">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all',
                step > s.id
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : step === s.id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground',
              )}>
                {step > s.id ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.id}
              </div>
              <span className={cn(
                'text-xs font-medium',
                step === s.id ? 'text-foreground' : 'text-muted-foreground',
              )}>
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn('flex-1 h-px mx-3', step > s.id ? 'bg-emerald-400' : 'bg-border')} />
            )}
          </div>
        ))}
      </div>

      {/* ── Step 1: Basic info ── */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="title">Project title <span className="text-destructive">*</span></Label>
            <Input
              id="title"
              placeholder="e.g. Face Recognition Attendance System with Full BSc Writeup"
              value={form.title}
              onChange={e => setField('title', e.target.value)}
              className={cn(errors.title && 'border-destructive')}
              maxLength={200}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
            <p className="text-xs text-muted-foreground">{form.title.length} / 200</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="short-desc">Short tagline</Label>
            <Input
              id="short-desc"
              placeholder="e.g. Complete FYP: Python + OpenCV system with full chapter 1–5 writeup"
              value={form.shortDescription}
              onChange={e => setField('shortDescription', e.target.value)}
              maxLength={300}
            />
            <p className="text-xs text-muted-foreground">{form.shortDescription.length} / 300</p>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label>Project type <span className="text-destructive">*</span></Label>
            <div className="grid grid-cols-3 gap-3">
              {(['ACADEMIC', 'PRACTICAL', 'HYBRID'] as ProjectType[]).map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setField('category', c)}
                  className={cn(
                    'rounded-xl border p-3 text-left transition-all',
                    form.category === c
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:border-foreground/30',
                  )}
                >
                  <CategoryBadge category={c} className="mb-1.5" />
                  <p className="text-[11px] text-muted-foreground">
                    {c === 'ACADEMIC' && 'Writeup / report only'}
                    {c === 'PRACTICAL' && 'Working software / app'}
                    {c === 'HYBRID' && 'Build + writeup together'}
                  </p>
                </button>
              ))}
            </div>
            {errors.category && <p className="text-xs text-destructive">{errors.category}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Full description <span className="text-destructive">*</span></Label>
            <Textarea
              id="description"
              placeholder="Describe the project in detail: what it does, how it was built, what's included, and what the buyer will receive..."
              rows={6}
              value={form.description}
              onChange={e => setField('description', e.target.value)}
              className={cn(errors.description && 'border-destructive')}
              maxLength={5000}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
            <p className="text-xs text-muted-foreground">{form.description.length} / 5000</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Institution level</Label>
              <Select value={form.institutionLevel || 'NONE'} onValueChange={v => setField('institutionLevel', v === 'NONE' ? '' : v)}>
                <SelectTrigger><SelectValue placeholder="e.g. BSc, HND" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not applicable</SelectItem>
                  {LEVEL_OPTIONS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>License type</Label>
              <Select value={form.licenseType} onValueChange={v => setField('licenseType', v as LicenseType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NON_EXCLUSIVE">Non-exclusive (can resell)</SelectItem>
                  <SelectItem value="EXCLUSIVE">Exclusive (one buyer only)</SelectItem>
                  <SelectItem value="PORTFOLIO">Portfolio (display only)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {(form.category === 'ACADEMIC' || form.category === 'HYBRID') && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Number of chapters</Label>
                <Input type="number" min={1} value={form.chapters} onChange={e => setField('chapters', e.target.value)} placeholder="e.g. 5" />
              </div>
              <div className="space-y-1.5">
                <Label>Page count</Label>
                <Input type="number" min={1} value={form.pageCount} onChange={e => setField('pageCount', e.target.value)} placeholder="e.g. 78" />
              </div>
            </div>
          )}

          {/* Tech stack */}
          <div className="space-y-1.5">
            <Label>Tech stack <span className="text-muted-foreground text-xs font-normal">(for practical/hybrid projects)</span></Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Python, React, MySQL…"
                value={techInput}
                onChange={e => setTechInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTech() } }}
              />
              <Button type="button" variant="outline" size="icon" onClick={addTech}><Plus className="h-4 w-4" /></Button>
            </div>
            {form.techStack.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.techStack.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5 text-xs">
                    {t}
                    <button type="button" onClick={() => removeTech(t)}><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <Label>Tags <span className="text-muted-foreground text-xs font-normal">(max 10)</span></Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. BSc, FYP, Python…"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
              />
              <Button type="button" variant="outline" size="icon" onClick={addTag}><Plus className="h-4 w-4" /></Button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.tags.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full border bg-primary/10 text-primary px-2.5 py-0.5 text-xs">
                    #{t}
                    <button type="button" onClick={() => removeTag(t)}><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <Button className="flex-1" onClick={nextStep}>Continue →</Button>
          </div>
        </div>
      )}

      {/* ── Step 2: Files & deliverables ── */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="rounded-xl bg-muted/50 border p-4 flex items-start gap-3">
            <Info className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong className="text-foreground">File requirements:</strong></p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Add at least one main deliverable (the file buyers receive)</li>
                <li>Optionally add preview files (sample pages, screenshots) buyers can see before buying</li>
                <li>Use cloud storage links (Google Drive, Dropbox, AWS S3)</li>
              </ul>
            </div>
          </div>

          {/* File list */}
          <div className="space-y-3">
            {form.files.map(file => {
              const Icon = DELIVERABLE_TYPE_OPTIONS.find(o => o.value === file.type)?.icon ?? FileText
              return (
                <div key={file.id} className="rounded-xl border bg-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-lg',
                        file.isPreview ? 'bg-amber-50' : 'bg-primary/10',
                      )}>
                        <Icon className={cn('h-4 w-4', file.isPreview ? 'text-amber-500' : 'text-primary')} />
                      </div>
                      <span className="text-xs font-medium text-foreground">
                        {file.isPreview ? 'Preview file' : 'Deliverable file'}
                      </span>
                    </div>
                    <button type="button" onClick={() => removeFile(file.id)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">File type</Label>
                      <Select value={file.type} onValueChange={v => updateFile(file.id, 'type', v as DeliverableType)}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {DELIVERABLE_TYPE_OPTIONS.map(o => (
                            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Label</Label>
                      <Input
                        className="h-8 text-xs"
                        placeholder="e.g. Chapter 1–5 Writeup"
                        value={file.label}
                        onChange={e => updateFile(file.id, 'label', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">File URL *</Label>
                    <Input
                      className="h-8 text-xs"
                      placeholder="https://drive.google.com/…"
                      value={file.fileUrl}
                      onChange={e => updateFile(file.id, 'fileUrl', e.target.value)}
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={file.isPreview}
                      onChange={e => updateFile(file.id, 'isPreview', e.target.checked)}
                      className="rounded"
                    />
                    <span className="text-xs text-muted-foreground">
                      This is a preview file (buyers can see it before purchasing)
                    </span>
                  </label>
                </div>
              )
            })}
          </div>

          {/* Add file */}
          <button
            type="button"
            onClick={addFile}
            className="w-full rounded-xl border-2 border-dashed border-border hover:border-primary/40 p-5 flex flex-col items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
          >
            <Upload className="h-6 w-6" />
            <span className="text-sm font-medium">Add a file</span>
            <span className="text-xs">PDF, DOCX, ZIP, or a link</span>
          </button>

          {errors.files && <p className="text-xs text-destructive">{errors.files}</p>}
          {errors.fileUrls && <p className="text-xs text-destructive">{errors.fileUrls}</p>}
          {errors.fileLabels && <p className="text-xs text-destructive">{errors.fileLabels}</p>}

          {/* Thumbnail */}
          <div className="space-y-1.5">
            <Label htmlFor="thumbnail">Thumbnail image URL <span className="text-muted-foreground text-xs font-normal">(optional)</span></Label>
            <Input
              id="thumbnail"
              placeholder="https://… (1200×630 recommended)"
              value={form.thumbnailUrl}
              onChange={e => setField('thumbnailUrl', e.target.value)}
            />
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(1)}>← Back</Button>
            <Button className="flex-1" onClick={nextStep}>Continue →</Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Pricing & publish ── */}
      {step === 3 && (
        <div className="space-y-5">
          {/* Price */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="price">Price (₦) <span className="text-destructive">*</span></Label>
              <Input
                id="price"
                type="number"
                min={0}
                placeholder="e.g. 18000"
                value={form.price}
                onChange={e => setField('price', e.target.value)}
                className={cn(errors.price && 'border-destructive')}
              />
              {errors.price && <p className="text-xs text-destructive">{errors.price}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="original-price">
                Original price (₦) <span className="text-muted-foreground text-xs font-normal">(for showing discount)</span>
              </Label>
              <Input
                id="original-price"
                type="number"
                min={0}
                placeholder="e.g. 24000"
                value={form.originalPrice}
                onChange={e => setField('originalPrice', e.target.value)}
                className={cn(errors.originalPrice && 'border-destructive')}
              />
              {errors.originalPrice && <p className="text-xs text-destructive">{errors.originalPrice}</p>}
            </div>
          </div>

          {/* Earning breakdown */}
          {priceNum > 0 && (
            <div className="rounded-xl bg-muted/50 border p-4">
              <p className="text-xs font-semibold text-foreground mb-3">Revenue breakdown</p>
              <div className="space-y-2">
                {[
                  { label: 'List price', value: formatCurrency(priceNum), highlight: false },
                  { label: 'Platform fee (20%)', value: `– ${formatCurrency(priceNum * 0.2)}`, highlight: false },
                  { label: "You'll earn per sale", value: formatCurrency(earning), highlight: true },
                ].map(r => (
                  <div key={r.label} className={cn('flex justify-between text-sm', r.highlight && 'font-semibold border-t pt-2 mt-2')}>
                    <span className={r.highlight ? 'text-foreground' : 'text-muted-foreground'}>{r.label}</span>
                    <span className={r.highlight ? 'text-emerald-600' : 'text-foreground'}>{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Summary */}
          <div className="rounded-xl border bg-card p-4 space-y-3">
            <p className="text-sm font-semibold text-foreground">Listing summary</p>
            <div className="grid grid-cols-2 gap-y-2 text-xs">
              <span className="text-muted-foreground">Title</span>
              <span className="text-foreground font-medium line-clamp-1">{form.title || '—'}</span>
              <span className="text-muted-foreground">Type</span>
              <span>{form.category ? <CategoryBadge category={form.category} /> : '—'}</span>
              <span className="text-muted-foreground">Level</span>
              <span className="text-foreground">{form.institutionLevel || 'Not specified'}</span>
              <span className="text-muted-foreground">Files</span>
              <span className="text-foreground">{form.files.filter(f => !f.isPreview).length} deliverable(s), {form.files.filter(f => f.isPreview).length} preview(s)</span>
              <span className="text-muted-foreground">License</span>
              <span className="text-foreground">{form.licenseType.replace('_', ' ').toLowerCase()}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(2)}>← Back</Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={saveDraft}
              disabled={submitting}
            >
              {submitting ? 'Saving…' : 'Save as draft'}
            </Button>
            <Button
              className="flex-1"
              onClick={publish}
              disabled={submitting || !form.price}
            >
              {submitting ? 'Publishing…' : 'Publish listing'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}