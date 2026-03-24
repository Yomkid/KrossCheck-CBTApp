'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/system/switch'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  CreateNavigationMenuDto,
  NavigationMenu,
  navigationMenuService,
} from '@/lib/services/navigation-menu.service'
import { Permission, permissionService } from '@/lib/services/permissions.service'
import {
  Globe, Shield, Building2, Layers, Loader2, AlertCircle,
  Search, X, Check,
} from 'lucide-react'
import apiClient from '@/lib/api/client'

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrgOption {
  id: string
  name: string
  slug: string
}

interface Props {
  onSubmit: (dto: CreateNavigationMenuDto | CreateNavigationMenuDto[]) => Promise<void>
  onCancel: () => void
}

type Scope = 'global' | 'system' | 'all_orgs' | 'specific_orgs'

const SCOPES: {
  key: Scope
  label: string
  Icon: any
  description: string
}[] = [
  {
    key: 'global',
    label: 'Global',
    Icon: Globe,
    description: 'Every logged-in user sees this regardless of org',
  },
  {
    key: 'system',
    label: 'System',
    Icon: Shield,
    description: 'Platform administrators only',
  },
  {
    key: 'all_orgs',
    label: 'All organisations',
    Icon: Layers,
    description: 'Every org — existing and any created in future',
  },
  {
    key: 'specific_orgs',
    label: 'Specific org(s)',
    Icon: Building2,
    description: 'One or more selected organisations only',
  },
]

// =============================================================================

export function CreateMenuForm({ onSubmit, onCancel }: Props) {
  // Form fields
  const [title, setTitle]               = useState('')
  const [path, setPath]                 = useState('')
  const [icon, setIcon]                 = useState('')
  const [order, setOrder]               = useState(0)
  const [isVisible, setIsVisible]       = useState(true)
  const [parentId, setParentId]         = useState<string | null>(null)
  const [permissionId, setPermissionId] = useState<string | null>(null)

  // Scope
  const [scope, setScope]                     = useState<Scope>('global')
  const [selectedOrgIds, setSelectedOrgIds]   = useState<string[]>([])
  const [orgSearch, setOrgSearch]             = useState('')

  // Options
  const [orgs, setOrgs]                       = useState<OrgOption[]>([])
  const [systemOrgId, setSystemOrgId]         = useState<string | null>(null)
  const [parentOptions, setParentOptions]     = useState<NavigationMenu[]>([])
  const [permissions, setPermissions]         = useState<Permission[]>([])

  // UI
  const [loading, setLoading]                 = useState(false)
  const [fetchLoading, setFetchLoading]       = useState(true)
  const [error, setError]                     = useState('')
  const [orgDropdownOpen, setOrgDropdownOpen] = useState(false)
  const orgDropdownRef                        = useRef<HTMLDivElement>(null)

  // ── Close org dropdown on outside click ───────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (orgDropdownRef.current && !orgDropdownRef.current.contains(e.target as Node)) {
        setOrgDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // ── Load on mount ──────────────────────────────────────────────────────────
  useEffect(() => { loadOptions() }, [])

  // ── Reload parents when scope or selection changes ─────────────────────────
  useEffect(() => {
    if (!fetchLoading) reloadParents()
  }, [scope, selectedOrgIds])

  const loadOptions = async () => {
    setFetchLoading(true)
    try {
      const sysOrg = await navigationMenuService.getSystemOrganization()
      const sysOrgId = sysOrg?.id ?? null
      setSystemOrgId(sysOrgId)

      const [permsResponse, allOrgsResponse] = await Promise.all([
        sysOrgId
          ? permissionService.list(sysOrgId)
          : Promise.resolve({ system: [], all: [] }),
        apiClient.get('/orgs/all').then(r => r.data).catch(() => []),
      ])

      setPermissions(permsResponse.system ?? permsResponse.all ?? [])

      const orgList: OrgOption[] = (Array.isArray(allOrgsResponse)
        ? allOrgsResponse
        : allOrgsResponse?.data ?? []
      ).map((o: any) => ({ id: o.id, name: o.name, slug: o.slug }))
      setOrgs(orgList)

      await reloadParents('global', [], sysOrgId)
    } catch {
      setError('Failed to load form options. Please close and try again.')
    } finally {
      setFetchLoading(false)
    }
  }

  const reloadParents = async (
    forScope: Scope = scope,
    forOrgIds: string[] = selectedOrgIds,
    forSysOrgId: string | null = systemOrgId,
  ) => {
    try {
      let filtered: NavigationMenu[] = []

      if (forScope === 'global') {
        const all = await navigationMenuService.getAvailableParents()
        filtered = all.filter(m => m.orgId === null && !m.isDefault)
      } else if (forScope === 'system' && forSysOrgId) {
        const all = await navigationMenuService.getMenuCatalogue(forSysOrgId)
        filtered = all.filter(m => !m.parentId)
      } else if (forScope === 'all_orgs') {
        // isDefault parents — orgId=null, isDefault=true
        const all = await navigationMenuService.getAvailableParents()
        filtered = all.filter(m => m.orgId === null && m.isDefault)
      } else if (forScope === 'specific_orgs' && forOrgIds.length === 1) {
        // Only show parents if exactly one org selected
        const all = await navigationMenuService.getMenuCatalogue(forOrgIds[0])
        filtered = all.filter(m => !m.parentId)
      }

      setParentOptions(filtered)
      setParentId(null)
    } catch {
      setParentOptions([])
    }
  }

  const handleScopeChange = (s: Scope) => {
    setScope(s)
    setSelectedOrgIds([])
    setParentId(null)
    setParentOptions([])
    setOrgSearch('')
  }

  const toggleOrgSelection = (orgId: string) => {
    setSelectedOrgIds(prev =>
      prev.includes(orgId)
        ? prev.filter(id => id !== orgId)
        : [...prev, orgId]
    )
  }

  const removeSelectedOrg = (orgId: string) => {
    setSelectedOrgIds(prev => prev.filter(id => id !== orgId))
  }

  const filteredOrgs = orgs.filter(o =>
    o.name.toLowerCase().includes(orgSearch.toLowerCase()) ||
    o.slug.toLowerCase().includes(orgSearch.toLowerCase())
  )

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!title.trim()) { setError('Title is required'); return }
    if (!path.trim())  { setError('Path is required');  return }
    if (scope === 'system' && !systemOrgId) {
      setError('System organisation not found. Run platform setup first.')
      return
    }
    if (scope === 'specific_orgs' && selectedOrgIds.length === 0) {
      setError('Please select at least one organisation.')
      return
    }

    setLoading(true)
    try {
      const base = {
        title:        title.trim(),
        path:         path.trim(),
        icon:         icon.trim() || undefined,
        order,
        isVisible,
        parentId:     parentId || null,
        permissionId: permissionId || null,
      }

      if (scope === 'global') {
        // orgId=null, isDefault=false
        await onSubmit({ ...base, orgId: null, isDefault: false })

      } else if (scope === 'system') {
        // orgId=systemOrgId, isDefault=false
        await onSubmit({ ...base, orgId: systemOrgId, isDefault: false })

      } else if (scope === 'all_orgs') {
        // orgId=null, isDefault=true → every org gets it automatically
        await onSubmit({ ...base, orgId: null, isDefault: true })

      } else if (scope === 'specific_orgs') {
        // Create one menu per selected org
        const dtos: CreateNavigationMenuDto[] = selectedOrgIds.map(orgId => ({
          ...base,
          orgId,
          isDefault: false,
          // Parent is only valid if single org selected
          parentId: selectedOrgIds.length === 1 ? (parentId || null) : null,
        }))
        await onSubmit(dtos)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create menu')
      throw err
    } finally {
      setLoading(false)
    }
  }

  // ── Derived ────────────────────────────────────────────────────────────────
  const submitDisabled =
    loading ||
    fetchLoading ||
    (scope === 'system' && !systemOrgId) ||
    (scope === 'specific_orgs' && selectedOrgIds.length === 0)

  const selectedOrgNames = selectedOrgIds
    .map(id => orgs.find(o => o.id === id)?.name ?? id)

  // =============================================================================
  return (
    <form onSubmit={handleSubmit} className="space-y-6 pt-2">

      {/* ── Scope ──────────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <Label className="text-sm font-semibold">Menu scope</Label>
        <div className="grid grid-cols-2 gap-3">
          {SCOPES.map(({ key, label, Icon, description }) => (
            <button
              key={key}
              type="button"
              onClick={() => handleScopeChange(key)}
              className={`flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all ${
                scope === key
                  ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-400'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              <Icon className={`h-4 w-4 ${scope === key ? 'text-blue-600' : 'text-gray-400'}`} />
              <span className={`text-sm font-semibold ${scope === key ? 'text-blue-700' : 'text-gray-700'}`}>
                {label}
              </span>
              <p className="text-xs text-gray-400 leading-relaxed">{description}</p>
            </button>
          ))}
        </div>

        {/* System confirmation */}
        {scope === 'system' && (
          systemOrgId
            ? <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                Attached to the system platform organisation.
              </p>
            : <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                System organisation not found. Run the platform setup script first.
              </p>
        )}

        {/* All orgs info */}
        {scope === 'all_orgs' && (
          <p className="text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
            This menu will appear for every organisation — including any created in the future. The Owner of each org sees it automatically. Other roles can be assigned by their org admin.
          </p>
        )}

        {/* Specific orgs multi-select with search */}
        {scope === 'specific_orgs' && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Select organisations <span className="text-red-500">*</span>
            </Label>

            {/* Selected org pills */}
            {selectedOrgIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 p-2 border rounded-lg bg-gray-50 min-h-[36px]">
                {selectedOrgIds.map(id => {
                  const org = orgs.find(o => o.id === id)
                  return (
                    <span
                      key={id}
                      className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-md"
                    >
                      {org?.name ?? id}
                      <button
                        type="button"
                        onClick={() => removeSelectedOrg(id)}
                        className="hover:text-blue-600 ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )
                })}
              </div>
            )}

            {/* Dropdown with search */}
            <div className="relative" ref={orgDropdownRef}>
              <button
                type="button"
                onClick={() => setOrgDropdownOpen(v => !v)}
                className="w-full flex items-center justify-between px-3 py-2 border rounded-lg text-sm text-left hover:border-gray-400 transition-colors bg-white"
              >
                <span className="text-gray-500">
                  {selectedOrgIds.length === 0
                    ? 'Search and select organisations…'
                    : `${selectedOrgIds.length} organisation${selectedOrgIds.length !== 1 ? 's' : ''} selected`}
                </span>
                <Building2 className="h-4 w-4 text-gray-400" />
              </button>

              {orgDropdownOpen && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                  {/* Search */}
                  <div className="p-2 border-b">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                      <input
                        type="text"
                        value={orgSearch}
                        onChange={e => setOrgSearch(e.target.value)}
                        placeholder="Search organisations…"
                        className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Options */}
                  <div className="max-h-52 overflow-y-auto">
                    {filteredOrgs.length === 0 ? (
                      <div className="px-3 py-4 text-sm text-gray-400 text-center">
                        {orgs.length === 0 ? 'No organisations found' : 'No results match your search'}
                      </div>
                    ) : (
                      filteredOrgs.map(org => {
                        const isSelected = selectedOrgIds.includes(org.id)
                        return (
                          <button
                            key={org.id}
                            type="button"
                            onClick={() => toggleOrgSelection(org.id)}
                            className={`w-full flex items-center justify-between px-3 py-2.5 text-sm text-left hover:bg-gray-50 transition-colors ${
                              isSelected ? 'bg-blue-50' : ''
                            }`}
                          >
                            <div>
                              <p className={`font-medium ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}>
                                {org.name}
                              </p>
                              <p className="text-xs text-gray-400">/{org.slug}</p>
                            </div>
                            {isSelected && <Check className="h-4 w-4 text-blue-600 shrink-0" />}
                          </button>
                        )
                      })
                    )}
                  </div>

                  {/* Footer */}
                  {selectedOrgIds.length > 0 && (
                    <div className="px-3 py-2 border-t bg-gray-50 flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        {selectedOrgIds.length} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedOrgIds([])}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        Clear all
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedOrgIds.length > 1 && (
              <p className="text-xs text-amber-600">
                A separate menu will be created for each selected organisation.
                Parent menu selection is not available when multiple orgs are selected.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Title + Path ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title <span className="text-red-500">*</span></Label>
          <Input
            id="title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Dashboard"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="path">Path <span className="text-red-500">*</span></Label>
          <Input
            id="path"
            value={path}
            onChange={e => setPath(e.target.value)}
            placeholder="/dashboard"
            required
          />
        </div>
      </div>

      {/* ── Icon + Order ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="icon">Icon name (optional)</Label>
          <Input
            id="icon"
            value={icon}
            onChange={e => setIcon(e.target.value)}
            placeholder="LayoutDashboard, Settings, Users…"
          />
          <p className="text-xs text-gray-400">Must match a Lucide icon name exactly</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="order">Display order</Label>
          <Input
            id="order"
            type="number"
            min="0"
            value={order}
            onChange={e => setOrder(parseInt(e.target.value) || 0)}
          />
          <p className="text-xs text-gray-400">Lower numbers appear first</p>
        </div>
      </div>

      {/* ── Parent menu ────────────────────────────────────────────────────── */}
      <div className="space-y-2">
        <Label>Parent menu (optional)</Label>
        <Select
          value={parentId || ''}
          onValueChange={v => setParentId(v || null)}
        >
          <SelectTrigger disabled={
            fetchLoading ||
            (scope === 'specific_orgs' && selectedOrgIds.length !== 1)
          }>
            <SelectValue placeholder={
              scope === 'specific_orgs' && selectedOrgIds.length !== 1
                ? 'Select exactly one org to choose a parent'
                : 'Root level (no parent)'
            } />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Root level (no parent)</SelectItem>
            {parentOptions.map(m => (
              <SelectItem key={m.id} value={m.id}>
                {m.title} — {m.path}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {parentOptions.length === 0 && !fetchLoading &&
          scope !== 'specific_orgs' && (
          <p className="text-xs text-amber-600">
            No existing root menus in this scope to nest under yet.
          </p>
        )}
      </div>

      {/* ── Permission gate ────────────────────────────────────────────────── */}
      <div className="space-y-2">
        <Label>Required permission (optional)</Label>
        <Select
          value={permissionId || ''}
          onValueChange={v => setPermissionId(v || null)}
        >
          <SelectTrigger disabled={fetchLoading}>
            <SelectValue placeholder="No permission required (always visible)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">No permission required</SelectItem>
            {permissions.map(p => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}{p.description ? ` — ${p.description}` : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-gray-400">
          If set, the user's role must have this permission for the menu to appear.
        </p>
      </div>

      {/* ── Visibility ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 p-4 border rounded-xl">
        <Switch id="isVisible" checked={isVisible} onCheckedChange={setIsVisible} />
        <div>
          <Label htmlFor="isVisible" className="text-sm font-medium">Visible to users</Label>
          <p className="text-xs text-gray-400 mt-0.5">
            {isVisible ? 'Menu will appear in the sidebar' : 'Menu is hidden from all users'}
          </p>
        </div>
      </div>

      {/* ── Error ──────────────────────────────────────────────────────────── */}
      {error && (
        <div className="flex items-start gap-2 p-3 border border-red-200 rounded-lg bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* ── Actions ────────────────────────────────────────────────────────── */}
      <div className="flex justify-end gap-2 pt-2 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitDisabled}>
          {loading
            ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Creating…</>
            : scope === 'specific_orgs' && selectedOrgIds.length > 1
              ? `Create for ${selectedOrgIds.length} organisations`
              : 'Create menu'}
        </Button>
      </div>

      {fetchLoading && (
        <p className="text-center text-xs text-gray-400">
          <Loader2 className="h-3 w-3 animate-spin inline mr-1" />Loading options…
        </p>
      )}
    </form>
  )
}