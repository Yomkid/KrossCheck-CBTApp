'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, Info, Plus, X } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/system/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { cn, formatCurrency } from '@/lib/utils/projecthub'
import { LEVEL_OPTIONS } from '@/types/1projecthub'
import type { ProjectType, DeliverableType } from '@/types/1projecthub'

const DELIVERABLE_OPTIONS: { value: DeliverableType; label: string }[] = [
  { value: 'PDF', label: 'PDF writeup' },
  { value: 'DOCX', label: 'Word document (DOCX)' },
  { value: 'ZIP', label: 'Source code (ZIP)' },
  { value: 'GITHUB_LINK', label: 'GitHub repository link' },
]

export default function PostRequestPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const prefillTopic = searchParams.get('topic') ?? ''

  const [form, setForm] = useState({
    title: prefillTopic,
    description: '',
    requirements: '',
    budget: '',
    deadline: '',
    category: '' as ProjectType | '',
    institutionLevel: '',
    techStack: [] as string[],
    deliverableTypes: [] as DeliverableType[],
    isPrivate: false,
  })
  const [techInput, setTechInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors(prev => { const e = { ...prev }; delete e[key]; return e })
  }

  function addTech() {
    const v = techInput.trim()
    if (v && !form.techStack.includes(v)) {
      set('techStack', [...form.techStack, v])
    }
    setTechInput('')
  }

  function removeTech(t: string) {
    set('techStack', form.techStack.filter(x => x !== t))
  }

  function toggleDeliverable(d: DeliverableType) {
    if (form.deliverableTypes.includes(d)) {
      set('deliverableTypes', form.deliverableTypes.filter(x => x !== d))
    } else {
      set('deliverableTypes', [...form.deliverableTypes, d])
    }
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!form.title.trim() || form.title.length < 5) e.title = 'Title must be at least 5 characters.'
    if (!form.description.trim() || form.description.length < 20) e.description = 'Description must be at least 20 characters.'
    if (!form.category) e.category = 'Please select a project type.'
    if (!form.budget || parseFloat(form.budget) < 500) e.budget = 'Minimum budget is ₦500.'
    if (!form.deadline) e.deadline = 'Please set a deadline.'
    else if (new Date(form.deadline) <= new Date()) e.deadline = 'Deadline must be in the future.'
    if (form.deliverableTypes.length === 0) e.deliverableTypes = 'Select at least one expected deliverable.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    // TODO: call projecthubService.requests.create(form)
    await new Promise(r => setTimeout(r, 1200))
    router.push('/projecthub?tab=requests')
  }

  const budgetNum = parseFloat(form.budget) || 0
  const platformNote = budgetNum > 0
    ? `Creator receives ${formatCurrency(Math.round(budgetNum * 0.8))} after 20% platform fee.`
    : null

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">Post a request</span>
      </nav>

      <div>
        <h1 className="text-xl font-bold text-foreground">Post a project request</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Verified creators will see your request and submit proposals. You only pay when you accept a bid.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Title */}
        <div className="space-y-1.5">
          <Label htmlFor="title">Project title <span className="text-destructive">*</span></Label>
          <Input
            id="title"
            placeholder="e.g. Final Year Project: Face Recognition Attendance System (BSc CS)"
            value={form.title}
            onChange={e => set('title', e.target.value)}
            className={cn(errors.title && 'border-destructive')}
          />
          {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          <p className="text-xs text-muted-foreground">{form.title.length} / 200</p>
        </div>

        {/* Category */}
        <div className="space-y-1.5">
          <Label>Project type <span className="text-destructive">*</span></Label>
          <div className="flex gap-2">
            {(['ACADEMIC', 'PRACTICAL', 'HYBRID'] as ProjectType[]).map(c => (
              <button
                key={c}
                type="button"
                onClick={() => set('category', c)}
                className={cn(
                  'flex-1 rounded-xl border p-3 text-left transition-all',
                  form.category === c
                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                    : 'border-border hover:border-foreground/30',
                )}
              >
                <CategoryBadge category={c} className="mb-1.5" />
                <p className="text-xs text-muted-foreground">
                  {c === 'ACADEMIC' && 'Writeup / thesis / report only'}
                  {c === 'PRACTICAL' && 'Working software / app / system'}
                  {c === 'HYBRID' && 'Both build + academic writeup'}
                </p>
              </button>
            ))}
          </div>
          {errors.category && <p className="text-xs text-destructive">{errors.category}</p>}
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <Label htmlFor="description">Description <span className="text-destructive">*</span></Label>
          <Textarea
            id="description"
            placeholder="Describe what you need in detail. Include your school, department, supervisor requirements, and any specific features..."
            rows={5}
            value={form.description}
            onChange={e => set('description', e.target.value)}
            className={cn(errors.description && 'border-destructive')}
          />
          {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
          <p className="text-xs text-muted-foreground">{form.description.length} / 5000</p>
        </div>

        {/* Requirements */}
        <div className="space-y-1.5">
          <Label htmlFor="requirements">
            Specific requirements <span className="text-muted-foreground text-xs font-normal">(optional)</span>
          </Label>
          <Textarea
            id="requirements"
            placeholder="e.g. Must use PHP + MySQL. No plagiarism. Minimum 80 pages. APA referencing. UNILAG format..."
            rows={3}
            value={form.requirements}
            onChange={e => set('requirements', e.target.value)}
          />
        </div>

        {/* Budget + Deadline */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="budget">Budget (₦) <span className="text-destructive">*</span></Label>
            <Input
              id="budget"
              type="number"
              min={500}
              placeholder="e.g. 20000"
              value={form.budget}
              onChange={e => set('budget', e.target.value)}
              className={cn(errors.budget && 'border-destructive')}
            />
            {errors.budget
              ? <p className="text-xs text-destructive">{errors.budget}</p>
              : platformNote && <p className="text-xs text-muted-foreground">{platformNote}</p>
            }
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deadline">Deadline <span className="text-destructive">*</span></Label>
            <Input
              id="deadline"
              type="date"
              min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
              value={form.deadline}
              onChange={e => set('deadline', e.target.value)}
              className={cn(errors.deadline && 'border-destructive')}
            />
            {errors.deadline && <p className="text-xs text-destructive">{errors.deadline}</p>}
          </div>
        </div>

        {/* Level + Tech stack */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Institution level</Label>
            <Select value={form.institutionLevel || 'NONE'} onValueChange={v => set('institutionLevel', v === 'NONE' ? '' : v)}>
              <SelectTrigger>
                <SelectValue placeholder="e.g. BSc, HND, ND" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Not specified</SelectItem>
                {LEVEL_OPTIONS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tech stack / tools</Label>
            <div className="flex gap-1.5">
              <Input
                placeholder="e.g. PHP, React…"
                value={techInput}
                onChange={e => setTechInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTech() } }}
              />
              <Button type="button" variant="outline" size="icon" className="shrink-0" onClick={addTech}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {form.techStack.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {form.techStack.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full border bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {t}
                    <button type="button" onClick={() => removeTech(t)} className="hover:text-foreground">
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Deliverables */}
        <div className="space-y-2">
          <Label>Expected deliverables <span className="text-destructive">*</span></Label>
          <div className="grid grid-cols-2 gap-2">
            {DELIVERABLE_OPTIONS.map(d => (
              <button
                key={d.value}
                type="button"
                onClick={() => toggleDeliverable(d.value)}
                className={cn(
                  'flex items-center gap-2 rounded-lg border p-3 text-left text-sm transition-all',
                  form.deliverableTypes.includes(d.value)
                    ? 'border-primary bg-primary/5 text-foreground'
                    : 'border-border text-muted-foreground hover:border-foreground/30',
                )}
              >
                <div className={cn(
                  'h-4 w-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors',
                  form.deliverableTypes.includes(d.value) ? 'border-primary bg-primary' : 'border-muted-foreground/30',
                )}>
                  {form.deliverableTypes.includes(d.value) && (
                    <svg className="h-2.5 w-2.5 text-primary-foreground" fill="none" viewBox="0 0 12 12">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                {d.label}
              </button>
            ))}
          </div>
          {errors.deliverableTypes && <p className="text-xs text-destructive">{errors.deliverableTypes}</p>}
        </div>

        {/* Info box */}
        <div className="flex items-start gap-3 rounded-xl bg-muted/50 border p-4">
          <Info className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
          <div className="text-xs text-muted-foreground space-y-1">
            <p><strong className="text-foreground">How this works:</strong> Your request will be visible to all verified creators. They submit proposals with prices and timelines. You review bids, select the best creator, then pay into escrow. Work begins only after payment is confirmed.</p>
            <p>Your money is held safely until you approve the delivered work.</p>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" className="flex-1" disabled={submitting}>
            {submitting ? 'Posting…' : 'Post request'}
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href="/projecthub">Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  )
}