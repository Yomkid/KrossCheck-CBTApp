'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  certificatesService, CertificateTemplate, IssuedCertificate,
  CertificateStatus, IssueCertificateDto, RevokeCertificateDto,
  CreateCertificateTemplateDto,
} from '@/lib/services/certificates.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Award, Plus, Search, RefreshCw, MoreVertical, Trash,
  Edit, Loader2, AlertCircle, ExternalLink, Download,
  XCircle, CheckCircle, Copy, Shield,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusBadge(status: CertificateStatus) {
  const map: Record<CertificateStatus, { label: string; className: string }> = {
    [CertificateStatus.ACTIVE]:  { label: 'Active',  className: 'bg-green-50 text-green-700 border-green-200' },
    [CertificateStatus.REVOKED]: { label: 'Revoked', className: 'bg-red-50 text-red-700 border-red-200' },
    [CertificateStatus.EXPIRED]: { label: 'Expired', className: 'bg-gray-50 text-gray-600 border-gray-200' },
  }
  const s = map[status] ?? { label: status, className: '' }
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>
}

function formatDate(date?: string) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
}

// ── Template Form ──────────────────────────────────────────────────────────

function TemplateForm({
  initial,
  onSave,
  onCancel,
  saving,
}: {
  initial?: Partial<CertificateTemplate>
  onSave: (dto: CreateCertificateTemplateDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [name, setName]               = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [templateUrl, setTemplateUrl] = useState(initial?.templateUrl ?? '')
  const [errors, setErrors]           = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Name is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSave({
      title: name.trim(),
      description: description.trim() || undefined,
      templateUrl: templateUrl.trim() || undefined,
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Name <span className="text-red-500">*</span></Label>
        <Input
          placeholder="e.g. Course Completion Certificate"
          value={name}
          onChange={e => { setName(e.target.value); if (errors.name) setErrors(p => ({ ...p, name: '' })) }}
          className={errors.name ? 'border-red-400' : ''}
        />
        {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Description</Label>
        <Textarea
          placeholder="Describe what this certificate is for..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={3}
          className="resize-none text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Template URL</Label>
        <Input
          placeholder="https://example.com/template.pdf"
          value={templateUrl}
          onChange={e => setTemplateUrl(e.target.value)}
        />
        <p className="text-xs text-gray-500">Link to a PDF or image template for this certificate</p>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={handleSubmit} disabled={saving}>
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</>
            : initial?.id ? 'Update Template' : 'Create Template'}
        </Button>
      </div>
    </div>
  )
}

// ── Issue Form ─────────────────────────────────────────────────────────────

function IssueForm({
  templates,
  onSave,
  onCancel,
  saving,
}: {
  templates: CertificateTemplate[]
  onSave: (dto: IssueCertificateDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [userId, setUserId]       = useState('')
  const [courseId, setCourseId]   = useState('')
  const [templateId, setTemplateId] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [error, setError]         = useState('')

  const handleSubmit = async () => {
    if (!userId.trim()) { setError('User ID is required'); return }
    setError('')
    await onSave({
      userId: userId.trim(),
      courseId: courseId.trim() || undefined,
      templateId: templateId || undefined,
      expiresAt: expiresAt || undefined,
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">User ID <span className="text-red-500">*</span></Label>
        <Input
          placeholder="Student's user ID"
          value={userId}
          onChange={e => { setUserId(e.target.value); setError('') }}
          className={error ? 'border-red-400' : ''}
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Course ID</Label>
        <Input
          placeholder="Course ID (optional)"
          value={courseId}
          onChange={e => setCourseId(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Certificate Template</Label>
        <Select value={templateId} onValueChange={setTemplateId}>
          <SelectTrigger>
            <SelectValue placeholder="Select a template (optional)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">No template</SelectItem>
            {templates.map(t => (
              <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Expiry Date</Label>
        <Input
          type="date"
          value={expiresAt}
          onChange={e => setExpiresAt(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
        />
        <p className="text-xs text-gray-500">Leave blank for no expiry</p>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={handleSubmit} disabled={saving}>
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Issuing…</>
            : <><Award className="h-3.5 w-3.5 mr-1.5" /> Issue Certificate</>}
        </Button>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CertificatesPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  // Templates
  const [templates, setTemplates]           = useState<CertificateTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(true)

  // Issued
  const [issued, setIssued]                 = useState<IssuedCertificate[]>([])
  const [issuedLoading, setIssuedLoading]   = useState(true)
  const [search, setSearch]                 = useState('')
  const [statusFilter, setStatusFilter]     = useState('')

  // Dialogs
  const [createTemplateOpen, setCreateTemplateOpen] = useState(false)
  const [editTemplate, setEditTemplate]     = useState<CertificateTemplate | null>(null)
  const [issueOpen, setIssueOpen]           = useState(false)
  const [revokeTarget, setRevokeTarget]     = useState<IssuedCertificate | null>(null)
  const [revokeReason, setRevokeReason]     = useState('')

  const [saving, setSaving]   = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchTemplates = async () => {
    if (!activeOrg?.id) return
    setTemplatesLoading(true)
    try {
      const data = await certificatesService.listTemplates(activeOrg.id)
      setTemplates(Array.isArray(data) ? data : [])
    } catch (err: any) {
      console.error('Failed to load templates:', err)
    } finally {
      setTemplatesLoading(false)
    }
  }

  const fetchIssued = async () => {
    if (!activeOrg?.id) return
    setIssuedLoading(true)
    try {
      const data = await certificatesService.listIssued(activeOrg.id, {
        status: statusFilter as CertificateStatus || undefined,
      })
      setIssued(Array.isArray(data) ? data : [])
    } catch (err: any) {
      console.error('Failed to load issued certificates:', err)
    } finally {
      setIssuedLoading(false)
    }
  }

  useEffect(() => { fetchTemplates() }, [activeOrg?.id, retryCount])
  useEffect(() => { fetchIssued() }, [activeOrg?.id, statusFilter, retryCount])

  // ── Template handlers ─────────────────────────────────────────────────

  const handleCreateTemplate = async (dto: CreateCertificateTemplateDto) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      await certificatesService.createTemplate(activeOrg.id, dto)
      toast({ title: 'Template created' })
      setCreateTemplateOpen(false)
      fetchTemplates()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateTemplate = async (dto: CreateCertificateTemplateDto) => {
    if (!activeOrg?.id || !editTemplate) return
    setSaving(true)
    try {
      await certificatesService.updateTemplate(editTemplate.id, activeOrg.id, dto)
      toast({ title: 'Template updated' })
      setEditTemplate(null)
      fetchTemplates()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteTemplate = async (templateId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this template? This cannot be undone.')) return
    setActionId(templateId)
    try {
      await certificatesService.deleteTemplate(templateId, activeOrg.id)
      toast({ title: 'Template deleted' })
      fetchTemplates()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setActionId(null)
    }
  }

  // ── Issue + Revoke handlers ───────────────────────────────────────────

  const handleIssue = async (dto: IssueCertificateDto) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      await certificatesService.issue(activeOrg.id, dto)
      toast({ title: 'Certificate issued successfully' })
      setIssueOpen(false)
      fetchIssued()
    } catch (err: any) {
      toast({ title: 'Failed to issue', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleRevoke = async () => {
    if (!activeOrg?.id || !revokeTarget) return
    setSaving(true)
    try {
      await certificatesService.revoke(revokeTarget.id, activeOrg.id, { reason: revokeReason })
      toast({ title: 'Certificate revoked' })
      setRevokeTarget(null)
      setRevokeReason('')
      fetchIssued()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    toast({ title: 'Code copied to clipboard' })
  }

  // ── Filtered issued ───────────────────────────────────────────────────

  const filteredIssued = issued.filter(c => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      c.user?.email?.toLowerCase().includes(q) ||
      c.user?.firstName?.toLowerCase().includes(q) ||
      c.user?.lastName?.toLowerCase().includes(q) ||
      c.certificateCode?.toLowerCase().includes(q) ||
      c.course?.title?.toLowerCase().includes(q)
    )
  })

  const activeCount  = issued.filter(c => c.status === CertificateStatus.ACTIVE).length
  const revokedCount = issued.filter(c => c.status === CertificateStatus.REVOKED).length

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Certificates</h1>
          <p className="text-sm text-gray-500 mt-1">Manage certificate templates and issued certificates</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setCreateTemplateOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> New Template
          </Button>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setIssueOpen(true)}>
            <Award className="h-4 w-4 mr-1" /> Issue Certificate
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Total Issued</p>
            <p className="text-2xl font-bold text-gray-900">{issued.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Active</p>
            <p className="text-2xl font-bold text-green-700">{activeCount}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Revoked</p>
            <p className="text-2xl font-bold text-red-700">{revokedCount}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="issued">
        <TabsList className="bg-gray-100 p-1">
          <TabsTrigger value="issued" className="text-sm">
            Issued <Badge className="ml-1.5 text-xs h-5">{issued.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="templates" className="text-sm">
            Templates <Badge className="ml-1.5 text-xs h-5">{templates.length}</Badge>
          </TabsTrigger>
        </TabsList>

        {/* ── Issued Tab ──────────────────────────────────────────────── */}
        <TabsContent value="issued" className="mt-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3 px-4 sm:px-6">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by name, email or code..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-36">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All statuses</SelectItem>
                    <SelectItem value={CertificateStatus.ACTIVE}>Active</SelectItem>
                    <SelectItem value={CertificateStatus.REVOKED}>Revoked</SelectItem>
                    <SelectItem value={CertificateStatus.EXPIRED}>Expired</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={() => setRetryCount(c => c + 1)}>
                  <RefreshCw className={`h-4 w-4 ${issuedLoading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-0">
              {issuedLoading ? (
                <div className="p-6 space-y-3">
                  {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-gray-50">
                      <TableRow>
                        <TableHead className="font-semibold px-6">Student</TableHead>
                        <TableHead className="font-semibold">Course</TableHead>
                        <TableHead className="font-semibold">Code</TableHead>
                        <TableHead className="font-semibold">Status</TableHead>
                        <TableHead className="font-semibold">Issued</TableHead>
                        <TableHead className="font-semibold">Expires</TableHead>
                        <TableHead className="font-semibold text-right px-6">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredIssued.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                            <Award className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                            <p className="font-medium">No certificates found</p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredIssued.map(cert => (
                          <TableRow key={cert.id} className="hover:bg-gray-50">
                            <TableCell className="px-6">
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {cert.user?.firstName
                                    ? `${cert.user.firstName} ${cert.user.lastName ?? ''}`
                                    : cert.user?.email}
                                </p>
                                <p className="text-xs text-gray-500">{cert.user?.email}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-gray-600 truncate max-w-[140px] block">
                                {cert.course?.title ?? '—'}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <code className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-700">
                                  {cert.certificateCode}
                                </code>
                                <button
                                  onClick={() => copyCode(cert.certificateCode)}
                                  className="text-gray-400 hover:text-gray-600"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </TableCell>
                            <TableCell>{getStatusBadge(cert.status)}</TableCell>
                            <TableCell>
                              <span className="text-sm text-gray-600">{formatDate(cert.issuedAt)}</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-gray-600">{formatDate(cert.expiresAt)}</span>
                            </TableCell>
                            <TableCell className="text-right px-6">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-44">
                                  <DropdownMenuItem asChild>
                                    
                                      <a href={certificatesService.getVerifyUrl(cert.certificateCode)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <Shield className="h-4 w-4 mr-2" /> Verify
                                    </a>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    
                                      <a href={certificatesService.getDownloadUrl(cert.certificateCode)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <Download className="h-4 w-4 mr-2" /> Download PDF
                                    </a>
                                  </DropdownMenuItem>
                                  {cert.status === CertificateStatus.ACTIVE && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        onClick={() => setRevokeTarget(cert)}
                                        className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                                      >
                                        <XCircle className="h-4 w-4 mr-2" /> Revoke
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Templates Tab ────────────────────────────────────────────── */}
        <TabsContent value="templates" className="mt-4">
          {templatesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
            </div>
          ) : templates.length === 0 ? (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
              <Award className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="font-semibold text-gray-600">No templates yet</p>
              <p className="text-sm text-gray-400 mt-1 mb-5">Create a certificate template to get started</p>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setCreateTemplateOpen(true)}>
                <Plus className="h-4 w-4 mr-1" /> Create Template
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map(template => (
                <Card key={template.id} className="border shadow-sm hover:shadow-md transition-shadow group">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="h-10 w-10 rounded-xl bg-yellow-50 flex items-center justify-center shrink-0">
                        <Award className="h-5 w-5 text-yellow-600" />
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditTemplate(template)} className="cursor-pointer">
                            <Edit className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          {template.templateUrl && (
                            <DropdownMenuItem asChild>
                              <a href={template.templateUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4 mr-2" /> View Template
                              </a>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDeleteTemplate(template.id)}
                            className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                            disabled={actionId === template.id}
                          >
                            {actionId === template.id
                              ? <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              : <Trash className="h-4 w-4 mr-2" />}
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <p className="font-semibold text-gray-900 text-sm">{template.name}</p>
                    {template.description && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{template.description}</p>
                    )}
                    <div className="flex items-center gap-2 mt-3">
                      {template.isDefault && (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                          Default
                        </Badge>
                      )}
                      <span className="text-xs text-gray-400">
                        {formatDate(template.createdAt)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ── Create Template Dialog ─────────────────────────────────────── */}
      <Dialog open={createTemplateOpen} onOpenChange={setCreateTemplateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Certificate Template</DialogTitle>
            <DialogDescription>Define a reusable template for issuing certificates.</DialogDescription>
          </DialogHeader>
          <TemplateForm
            onSave={handleCreateTemplate}
            onCancel={() => setCreateTemplateOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Template Dialog ───────────────────────────────────────── */}
      <Dialog open={!!editTemplate} onOpenChange={open => { if (!open) setEditTemplate(null) }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Template</DialogTitle>
            <DialogDescription>Update the certificate template details.</DialogDescription>
          </DialogHeader>
          {editTemplate && (
            <TemplateForm
              initial={editTemplate}
              onSave={handleUpdateTemplate}
              onCancel={() => setEditTemplate(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Issue Dialog ───────────────────────────────────────────────── */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Issue Certificate</DialogTitle>
            <DialogDescription>Manually issue a certificate to a student.</DialogDescription>
          </DialogHeader>
          <IssueForm
            templates={templates}
            onSave={handleIssue}
            onCancel={() => setIssueOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Revoke Dialog ──────────────────────────────────────────────── */}
      <Dialog open={!!revokeTarget} onOpenChange={open => { if (!open) { setRevokeTarget(null); setRevokeReason('') } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Revoke Certificate</DialogTitle>
            <DialogDescription>
              This will revoke the certificate for{' '}
              <span className="font-medium">
                {revokeTarget?.user?.firstName ?? revokeTarget?.user?.email}
              </span>. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Reason (optional)</Label>
              <Textarea
                placeholder="Explain why this certificate is being revoked..."
                value={revokeReason}
                onChange={e => setRevokeReason(e.target.value)}
                rows={3}
                className="resize-none text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => { setRevokeTarget(null); setRevokeReason('') }} disabled={saving}>
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={handleRevoke}
                disabled={saving}
              >
                {saving
                  ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Revoking…</>
                  : <><XCircle className="h-3.5 w-3.5 mr-1.5" /> Revoke Certificate</>}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}