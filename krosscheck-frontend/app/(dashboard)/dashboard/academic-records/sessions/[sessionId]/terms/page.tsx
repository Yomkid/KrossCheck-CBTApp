'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import {
  academicRecordsService,
  AcademicTerm,
  AcademicSession,
} from '@/lib/services/academic-records.service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/components/ui/use-toast'
import {
  Plus,
  ChevronRight,
  Clock,
  MoreVertical,
  Pencil,
  Trash2,
  Zap,
  RefreshCw,
  AlertCircle,
  X,
  Search,
  BarChart2,
  FileText,
  CheckCircle2,
  ArrowRight,
  CalendarDays,
} from 'lucide-react'

// ─── Form ─────────────────────────────────────────────────────────────────────
interface TermForm {
  name: string
  startDate: string
  endDate: string
  order: string
  isActive: boolean
}

const EMPTY_FORM: TermForm = {
  name: '',
  startDate: '',
  endDate: '',
  order: '',
  isActive: false,
}

// ─── Suggested term names ─────────────────────────────────────────────────────
const TERM_SUGGESTIONS = [
  '1st Term',
  '2nd Term',
  '3rd Term',
  '1st Semester',
  '2nd Semester',
  'Q1',
  'Q2',
  'Q3',
  'Q4',
]

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function TermsPage() {
  const params = useParams()
  const orgId = params?.orgId as string
  const sessionId = params?.sessionId as string
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  // ─── State ───────────────────────────────────────────────────────────────────
  const [session, setSession] = useState<AcademicSession | null>(null)
  const [terms, setTerms] = useState<AcademicTerm[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  // Dialog state
  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm | null>(null)
  const [form, setForm] = useState<TermForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [activating, setActivating] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const base = `/orgs/${orgId}/academic-records`

  // ─── Fetch session ────────────────────────────────────────────────────────────
  const fetchSession = useCallback(async () => {
    if (!orgId || !sessionId) return
    setSessionLoading(true)
    try {
      const data = await academicRecordsService.sessions.getOne(orgId, sessionId)
      setSession(data)
    } catch {
      // non-fatal — we still show terms
    } finally {
      setSessionLoading(false)
    }
  }, [orgId, sessionId])

  // ─── Fetch terms ──────────────────────────────────────────────────────────────
  const fetchTerms = useCallback(async () => {
    if (!orgId || !sessionId) return
    setLoading(true)
    setError(null)
    try {
      const data = await academicRecordsService.terms.list(orgId, sessionId, {
        search: search || undefined,
        take: 50,
      })
      setTerms(data.items)
      setTotal(data.total)
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load terms')
    } finally {
      setLoading(false)
    }
  }, [orgId, sessionId, search])

  useEffect(() => {
    fetchSession()
  }, [fetchSession])

  useEffect(() => {
    fetchTerms()
  }, [fetchTerms])

  // ─── Create ───────────────────────────────────────────────────────────────────
  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Term name is required', variant: 'destructive' })
      return
    }
    setSubmitting(true)
    try {
      await academicRecordsService.terms.create(orgId, sessionId, {
        name: form.name.trim(),
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        order: form.order ? Number(form.order) : undefined,
        isActive: form.isActive,
      })
      toast({
        title: 'Term created',
        description: `"${form.name}" has been added to ${session?.name ?? 'this session'}.`,
      })
      setCreateOpen(false)
      setForm(EMPTY_FORM)
      fetchTerms()
    } catch (err: any) {
      toast({
        title: 'Failed to create term',
        description: err?.response?.data?.message || 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  // ─── Edit ─────────────────────────────────────────────────────────────────────
  const openEdit = (term: AcademicTerm) => {
    setSelectedTerm(term)
    setForm({
      name: term.name,
      startDate: term.startDate?.slice(0, 10) ?? '',
      endDate: term.endDate?.slice(0, 10) ?? '',
      order: String(term.order),
      isActive: term.isActive,
    })
    setEditOpen(true)
  }

  const handleEdit = async () => {
    if (!selectedTerm || !form.name.trim()) return
    setSubmitting(true)
    try {
      await academicRecordsService.terms.update(
        orgId,
        sessionId,
        selectedTerm.id,
        {
          name: form.name.trim(),
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
          order: form.order ? Number(form.order) : undefined,
        },
      )
      toast({ title: 'Term updated' })
      setEditOpen(false)
      fetchTerms()
    } catch (err: any) {
      toast({
        title: 'Failed to update term',
        description: err?.response?.data?.message || 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  // ─── Activate ─────────────────────────────────────────────────────────────────
  const handleActivate = async (term: AcademicTerm) => {
    if (term.isActive) return
    setActivating(term.id)
    try {
      await academicRecordsService.terms.activate(orgId, sessionId, term.id)
      toast({
        title: 'Term activated',
        description: `"${term.name}" is now the active term.`,
      })
      fetchTerms()
    } catch (err: any) {
      toast({
        title: 'Failed to activate term',
        description: err?.response?.data?.message || 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setActivating(null)
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────────
  const openDelete = (term: AcademicTerm) => {
    setSelectedTerm(term)
    setDeleteOpen(true)
  }

  const handleDelete = async () => {
    if (!selectedTerm) return
    setDeleting(true)
    try {
      await academicRecordsService.terms.remove(orgId, sessionId, selectedTerm.id)
      toast({ title: 'Term deleted' })
      setDeleteOpen(false)
      fetchTerms()
    } catch (err: any) {
      toast({
        title: 'Failed to delete term',
        description: err?.response?.data?.message || 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────
  const formatDate = (d: string | null) => {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const activeTerm = terms.find((t) => t.isActive)

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#fafaf9]">

      {/* ── Header ── */}
      <div className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1 flex-wrap">
              <Link
                href={base}
                className="hover:text-gray-700 transition-colors"
              >
                Academic Records
              </Link>
              <ChevronRight size={14} />
              <Link
                href={`${base}/sessions`}
                className="hover:text-gray-700 transition-colors"
              >
                Sessions
              </Link>
              <ChevronRight size={14} />
              {sessionLoading ? (
                <Skeleton className="h-4 w-24 inline-block" />
              ) : (
                <span className="text-gray-700">{session?.name ?? sessionId}</span>
              )}
              <ChevronRight size={14} />
              <span className="text-gray-900 font-medium">Terms</span>
            </nav>

            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold text-gray-900">
                {sessionLoading ? (
                  <Skeleton className="h-7 w-48 inline-block" />
                ) : (
                  session?.name ?? 'Terms'
                )}
              </h1>
              {session?.isActive && (
                <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                  Active session
                </Badge>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage terms and semesters within this session
            </p>
          </div>

          <Button
            onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
            className="bg-blue-600 hover:bg-blue-700 gap-2"
          >
            <Plus size={16} />
            Add Term
          </Button>
        </div>
      </div>

      <div className="px-6 py-6 max-w-4xl mx-auto space-y-6">

        {/* ── Active term callout ── */}
        {!loading && activeTerm && (
          <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <div>
                <span className="text-sm font-semibold text-blue-900">
                  {activeTerm.name}
                </span>
                <span className="text-sm text-blue-700 ml-2">is currently active</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm text-blue-700">
              {activeTerm.startDate && (
                <span>{formatDate(activeTerm.startDate)} — {formatDate(activeTerm.endDate)}</span>
              )}
            </div>
          </div>
        )}

        {/* ── Search + count ── */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <Input
              placeholder="Search terms..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </div>
          {!loading && (
            <span className="text-sm text-gray-500">
              {total} term{total !== 1 ? 's' : ''}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={fetchTerms}
            className="text-gray-400 hover:text-gray-600"
          >
            <RefreshCw size={15} />
          </Button>
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <div className="flex-1">{error}</div>
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchTerms}
              className="text-red-600 hover:text-red-700 hover:bg-red-100 h-auto py-0"
            >
              Retry
            </Button>
          </div>
        )}

        {/* ── Loading ── */}
        {loading && (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="bg-white border border-gray-200 rounded-xl p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-48" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
                <div className="flex gap-4 mt-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Empty ── */}
        {!loading && !error && terms.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
              <Clock size={22} className="text-blue-600" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 mb-1">
              {search ? 'No terms found' : 'No terms yet'}
            </h3>
            <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto">
              {search
                ? `No terms match "${search}".`
                : `Add the first term to ${session?.name ?? 'this session'} to get started.`}
            </p>
            {!search && (
              <div className="flex flex-col items-center gap-3">
                <Button
                  onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                  className="bg-blue-600 hover:bg-blue-700 gap-2"
                >
                  <Plus size={15} />
                  Add first term
                </Button>
                {/* Quick-add suggestions */}
                <div className="flex flex-wrap gap-2 justify-center mt-1">
                  {['1st Term', '2nd Term', '3rd Term'].map((name) => (
                    <button
                      key={name}
                      onClick={() => {
                        setForm({ ...EMPTY_FORM, name })
                        setCreateOpen(true)
                      }}
                      className="text-xs px-3 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-gray-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                    >
                      + {name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Terms list ── */}
        {!loading && !error && terms.length > 0 && (
          <div className="space-y-3">
            {terms.map((term, index) => (
              <div
                key={term.id}
                className={`bg-white border rounded-xl p-5 transition-all ${
                  term.isActive
                    ? 'border-blue-200 ring-1 ring-blue-100'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between gap-4">

                  {/* Left */}
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Order badge */}
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-semibold ${
                        term.isActive
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {term.order ?? index + 1}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-gray-900">{term.name}</h3>
                        {term.isActive && (
                          <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                            Active
                          </Badge>
                        )}
                      </div>

                      {/* Meta */}
                      <div className="flex items-center gap-4 mt-1.5 text-sm text-gray-500 flex-wrap">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={12} />
                          {formatDate(term.startDate)} — {formatDate(term.endDate)}
                        </span>
                        {term.scoreCount !== undefined && (
                          <span className="flex items-center gap-1.5">
                            <BarChart2 size={12} />
                            {term.scoreCount} score{term.scoreCount !== 1 ? 's' : ''}
                          </span>
                        )}
                        {term.resultCount !== undefined && (
                          <span className="flex items-center gap-1.5">
                            <FileText size={12} />
                            {term.resultCount} result{term.resultCount !== 1 ? 's' : ''}
                          </span>
                        )}
                        {term.summaryCount !== undefined && (
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 size={12} />
                            {term.summaryCount} report{term.summaryCount !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right — actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Set active */}
                    {!term.isActive && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleActivate(term)}
                        disabled={activating === term.id}
                        className="text-xs gap-1.5 border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50"
                      >
                        {activating === term.id ? (
                          <RefreshCw size={12} className="animate-spin" />
                        ) : (
                          <Zap size={12} />
                        )}
                        Set active
                      </Button>
                    )}

                    {/* Scores shortcut */}
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="text-xs gap-1.5 border-gray-200 hidden sm:flex"
                    >
                      <Link
                        href={`${base}/scores?termId=${term.id}&sessionId=${sessionId}`}
                      >
                        <BarChart2 size={12} />
                        Scores
                        <ArrowRight size={11} />
                      </Link>
                    </Button>

                    {/* More */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-gray-400 hover:text-gray-600"
                        >
                          <MoreVertical size={15} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem onClick={() => openEdit(term)}>
                          <Pencil size={14} className="mr-2" />
                          Edit term
                        </DropdownMenuItem>
                        {!term.isActive && (
                          <DropdownMenuItem
                            onClick={() => handleActivate(term)}
                            disabled={activating === term.id}
                          >
                            <Zap size={14} className="mr-2" />
                            Set as active
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild>
                          <Link
                            href={`${base}/scores?termId=${term.id}&sessionId=${sessionId}`}
                          >
                            <BarChart2 size={14} className="mr-2" />
                            View scores
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link
                            href={`${base}/results?termId=${term.id}`}
                          >
                            <FileText size={14} className="mr-2" />
                            View results
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => openDelete(term)}
                          className="text-red-600 focus:text-red-700 focus:bg-red-50"
                          disabled={term.isActive}
                        >
                          <Trash2 size={14} className="mr-2" />
                          {term.isActive ? 'Cannot delete active' : 'Delete term'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Add another term row ── */}
        {!loading && terms.length > 0 && terms.length < 4 && (
          <div className="flex items-center gap-3 pt-1">
            <div className="h-px flex-1 bg-gray-200" />
            <div className="flex gap-2">
              {TERM_SUGGESTIONS.filter(
                (s) => !terms.some((t) => t.name === s),
              )
                .slice(0, 3)
                .map((name) => (
                  <button
                    key={name}
                    onClick={() => {
                      setForm({ ...EMPTY_FORM, name })
                      setCreateOpen(true)
                    }}
                    className="text-xs px-3 py-1.5 rounded-full border border-dashed border-gray-300 text-gray-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    + {name}
                  </button>
                ))}
            </div>
            <div className="h-px flex-1 bg-gray-200" />
          </div>
        )}
      </div>

      {/* ── Create Dialog ── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add term</DialogTitle>
            <DialogDescription>
              Add a term to{' '}
              <strong>{session?.name ?? 'this session'}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Term name <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="e.g. 1st Term"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                autoFocus
              />
              {/* Quick suggestions */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {TERM_SUGGESTIONS.filter(
                  (s) => !terms.some((t) => t.name === s),
                )
                  .slice(0, 6)
                  .map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, name }))}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        form.name === name
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-200 text-gray-500 hover:border-blue-300 hover:text-blue-600'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Start date
                </label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, startDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  End date
                </label>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, endDate: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Order */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Display order{' '}
                <span className="text-gray-400 font-normal">(auto-assigned if blank)</span>
              </label>
              <Input
                type="number"
                min={1}
                placeholder={String(terms.length + 1)}
                value={form.order}
                onChange={(e) =>
                  setForm((f) => ({ ...f, order: e.target.value }))
                }
                className="w-28"
              />
            </div>

            {/* Active toggle */}
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isActive: e.target.checked }))
                }
                className="w-4 h-4 rounded border-gray-300 accent-blue-600"
              />
              <span className="text-sm text-gray-700">
                Set as active term immediately
              </span>
            </label>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={submitting || !form.name.trim()}
              className="bg-blue-600 hover:bg-blue-700 gap-2"
            >
              {submitting && <RefreshCw size={14} className="animate-spin" />}
              Add term
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit term</DialogTitle>
            <DialogDescription>
              Update details for <strong>{selectedTerm?.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Term name <span className="text-red-500">*</span>
              </label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
                autoFocus
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Start date</label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, startDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">End date</label>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, endDate: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Display order</label>
              <Input
                type="number"
                min={1}
                value={form.order}
                onChange={(e) =>
                  setForm((f) => ({ ...f, order: e.target.value }))
                }
                className="w-28"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleEdit}
              disabled={submitting || !form.name.trim()}
              className="bg-blue-600 hover:bg-blue-700 gap-2"
            >
              {submitting && <RefreshCw size={14} className="animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Dialog ── */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete term</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-lg p-4">
              <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">
                Are you sure you want to delete{' '}
                <strong>"{selectedTerm?.name}"</strong>? Terms that have
                scores, results, or report cards cannot be deleted.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
              className="gap-2"
            >
              {deleting && <RefreshCw size={14} className="animate-spin" />}
              Delete term
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}