// /src/app/projecthub/orders/[id]/deliver/page.tsx

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ChevronRight, Upload, FileText, Package, Code2,
  X, Plus, Loader2, AlertCircle, CheckCircle2,
  ArrowLeft, Info,
} from 'lucide-react'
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
import { Separator } from '@/components/system/separator'
import { cn, formatCurrency } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import type { HubOrder, DeliverableFileInput } from '@/lib/services/projecthub.service'

const DELIVERABLE_TYPES = [
  { value: 'PDF', label: 'PDF document', icon: FileText },
  { value: 'DOCX', label: 'Word document (DOCX)', icon: FileText },
  { value: 'ZIP', label: 'Source code (ZIP)', icon: Package },
  { value: 'GITHUB_LINK', label: 'GitHub repository', icon: Code2 },
  { value: 'EXTERNAL_LINK', label: 'External link', icon: Code2 },
]

interface DeliverableFile extends DeliverableFileInput {
  id: string
}

export default function SubmitDeliverablePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  const [order, setOrder] = useState<HubOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [note, setNote] = useState('')
  const [files, setFiles] = useState<DeliverableFile[]>([
    { id: '1', label: '', fileUrl: '', type: 'PDF', sizeBytes: undefined }
  ])

  // Load order details
  useEffect(() => {
    if (!isAuthenticated) return

    const fetchOrder = async () => {
      try {
        setLoading(true)
        const orderData = await projecthubService.orders.getOne(params.id)
        setOrder(orderData)
        
        // Verify user is the creator
        if (orderData.creatorId !== user?.id) {
          setError('You are not the creator of this order.')
        }
        
        // Verify order is in a deliverable state
        if (!['IN_PROGRESS', 'REVISION'].includes(orderData.status)) {
          setError('This order is not in a deliverable state.')
        }
      } catch (err: any) {
        console.error('Failed to fetch order:', err)
        setError(err.response?.data?.message || 'Failed to load order')
      } finally {
        setLoading(false)
      }
    }

    fetchOrder()
  }, [params.id, isAuthenticated, user?.id])

  // Add a new file field
  const addFile = () => {
    setFiles(prev => [
      ...prev,
      { id: Date.now().toString(), label: '', fileUrl: '', type: 'PDF', sizeBytes: undefined }
    ])
  }

  // Remove a file field
  const removeFile = (id: string) => {
    if (files.length <= 1) return
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  // Update a file field
  const updateFile = (id: string, key: keyof DeliverableFile, value: any) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, [key]: value } : f))
  }

  // Submit deliverables
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate
    const invalidFiles = files.filter(f => !f.fileUrl.trim() || !f.label.trim())
    if (invalidFiles.length > 0) {
      alert('Please fill in all file labels and URLs.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await projecthubService.orders.submitDeliverable(params.id, {
        files: files.map(({ id, ...rest }) => rest),
        note: note.trim() || undefined,
      })

      setSuccess(true)
      setTimeout(() => {
        router.push(`/projecthub/orders/${params.id}`)
      }, 2000)
    } catch (err: any) {
      console.error('Failed to submit deliverables:', err)
      setError(err.response?.data?.message || 'Failed to submit deliverables. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading order...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Success state
  if (success) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-5">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 mx-auto">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Deliverables submitted! 🎉</h1>
        <p className="text-sm text-muted-foreground">
          Your work has been submitted successfully. The buyer will review it and get back to you.
        </p>
        <div className="flex flex-col gap-2">
          <Button asChild>
            <Link href={`/projecthub/orders/${params.id}`}>
              Go to order
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/projecthub/orders?role=creator">
              View all orders
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Cannot submit deliverables</h2>
        <p className="text-sm text-muted-foreground mb-4">{error || 'Unable to load order.'}</p>
        <Button asChild>
          <Link href={`/projecthub/orders/${params.id}`}>Back to order</Link>
        </Button>
      </div>
    )
  }

  const title = order.project?.title || order.request?.title || `Order ${order.id.slice(0, 8)}`

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub/orders" className="hover:text-foreground">My orders</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/projecthub/orders/${params.id}`} className="hover:text-foreground line-clamp-1">
          {title}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">Submit deliverable</span>
      </nav>

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Button variant="ghost" size="sm" asChild className="px-2">
            <Link href={`/projecthub/orders/${params.id}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-xl font-bold text-foreground">Submit deliverable</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Submit your completed work for <strong className="text-foreground">{title}</strong>
        </p>
      </div>

      {/* Info banner */}
      <div className="rounded-xl border bg-blue-50 border-blue-200 p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-blue-800 space-y-1">
          <p className="font-medium">What to submit:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            <li>Upload your completed work files or share links</li>
            <li>Include all required deliverables as agreed</li>
            <li>The buyer will review and either approve or request revisions</li>
          </ul>
        </div>
      </div>

      {/* Order summary */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Order amount</span>
          <span className="font-semibold text-foreground">{formatCurrency(order.agreedPrice)}</span>
        </div>
        <div className="flex items-center justify-between text-sm mt-1">
          <span className="text-muted-foreground">Status</span>
          <span className="font-medium text-blue-600 capitalize">{order.status.toLowerCase()}</span>
        </div>
        <div className="flex items-center justify-between text-sm mt-1">
          <span className="text-muted-foreground">Revisions left</span>
          <span className="font-medium text-foreground">{order.maxRevisions - order.revisionCount}</span>
        </div>
      </div>

      <Separator />

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Files */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-semibold">Deliverable files</Label>
              <p className="text-xs text-muted-foreground mt-0.5">Add all files or links for this deliverable</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addFile}>
              <Plus className="h-4 w-4 mr-1" />
              Add file
            </Button>
          </div>

          {files.map((file, index) => {
            const Icon = DELIVERABLE_TYPES.find(t => t.value === file.type)?.icon || FileText
            return (
              <div key={file.id} className="rounded-xl border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-sm font-medium text-foreground">File #{index + 1}</span>
                  </div>
                  {files.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeFile(file.id)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">File type</Label>
                    <Select
                      value={file.type}
                      onValueChange={(v) => updateFile(file.id, 'type', v)}
                    >
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DELIVERABLE_TYPES.map(t => (
                          <SelectItem key={t.value} value={t.value}>
                            {t.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Label *</Label>
                    <Input
                      className="h-9 text-sm"
                      placeholder="e.g. Chapter 1-5 PDF"
                      value={file.label}
                      onChange={(e) => updateFile(file.id, 'label', e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">File URL or link *</Label>
                  <Input
                    className="h-9 text-sm"
                    placeholder="https://drive.google.com/... or https://github.com/..."
                    value={file.fileUrl}
                    onChange={(e) => updateFile(file.id, 'fileUrl', e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    {file.type === 'GITHUB_LINK' && 'GitHub repository URL'}
                    {file.type === 'EXTERNAL_LINK' && 'External link to your work'}
                    {(file.type === 'PDF' || file.type === 'DOCX' || file.type === 'ZIP') && 'Upload to Google Drive, Dropbox, or your cloud storage and paste the link'}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Note */}
        <div className="space-y-1.5">
          <Label htmlFor="note">Note to buyer <span className="text-muted-foreground text-xs font-normal">(optional)</span></Label>
          <Textarea
            id="note"
            placeholder="Add any notes about your submission, what's included, or anything the buyer should know..."
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-4">
            <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            type="submit"
            className="flex-1"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Submit deliverable
              </>
            )}
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href={`/projecthub/orders/${params.id}`}>Cancel</Link>
          </Button>
        </div>

        {/* Warning */}
        <div className="rounded-xl bg-muted/40 border p-4 text-xs text-muted-foreground text-center">
          ⚠️ Once submitted, the buyer will review your work. They may request revisions or approve it.
          Payment is released to you only after the buyer approves.
        </div>
      </form>
    </div>
  )
}