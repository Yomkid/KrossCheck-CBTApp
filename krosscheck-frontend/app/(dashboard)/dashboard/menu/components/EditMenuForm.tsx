'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/system/switch'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  NavigationMenu,
  UpdateNavigationMenuDto,
  navigationMenuService,
} from '@/lib/services/navigation-menu.service'
import { Permission, permissionService } from '@/lib/services/permissions.service'
import { Globe, Building, Shield, Loader2, AlertCircle } from 'lucide-react'

interface Props {
  menu: NavigationMenu
  onSubmit: (data: UpdateNavigationMenuDto) => Promise<void>
  onCancel: () => void
}

export function EditMenuForm({ menu, onSubmit, onCancel }: Props) {
  const [formData, setFormData] = useState<UpdateNavigationMenuDto>({
    title:        menu.title,
    path:         menu.path,
    icon:         menu.icon || '',
    parentId:     menu.parentId || null,
    order:        menu.order,
    isVisible:    menu.isVisible,
    permissionId: menu.permissionId || null,
  })

  const [loading, setLoading]           = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)
  const [fetchError, setFetchError]     = useState('')
  const [parentMenus, setParentMenus]   = useState<NavigationMenu[]>([])
  const [permissions, setPermissions]   = useState<Permission[]>([])

  // Derive scope from the menu record — read-only, cannot change on edit
  const menuScope: 'global' | 'system' | 'org' =
    menu.orgId === null    ? 'global'
    : menu.org?.isSystem   ? 'system'
    : 'org'

  const scopeConfig = {
    global: { label: 'Global',        Icon: Globe,     color: 'text-blue-600',    desc: 'Visible to all users' },
    system: { label: 'System',        Icon: Shield,    color: 'text-purple-600',  desc: 'Platform admins only' },
    org:    { label: 'Organisation',  Icon: Building,  color: 'text-emerald-600', desc: "This org's members only" },
  }

  const { label, Icon: ScopeIcon, color, desc } = scopeConfig[menuScope]

  useEffect(() => { loadDropdownData() }, [])

  const loadDropdownData = async () => {
    setFetchLoading(true)
    setFetchError('')
    try {
      // Load system org first so we can call permissions with a real orgId.
      // permissionService.list('') would hit /orgs//permissions — invalid URL.
      const sysOrg = await navigationMenuService.getSystemOrganization()

      const [parents, permsResponse] = await Promise.all([
        navigationMenuService.getAvailableParents(
          menuScope === 'org' ? (menu.orgId ?? undefined) : undefined
        ),
        sysOrg?.id
          ? permissionService.list(sysOrg.id)
          : Promise.resolve({ system: [], all: [] }),
      ])

      // Filter parents to same scope so you can't accidentally reparent across scopes
      const filtered = parents.filter(m => {
        if (m.id === menu.id) return false   // can't be its own parent
        if (menuScope === 'global') return m.orgId === null
        if (menuScope === 'system') return m.org?.isSystem === true
        return m.orgId === menu.orgId        // same org
      })

      setParentMenus(filtered)
      setPermissions(permsResponse.system ?? permsResponse.all ?? [])
    } catch (err: any) {
      setFetchError(err.response?.data?.message || 'Failed to load form options')
    } finally {
      setFetchLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setFetchError('')
    try {
      // orgId intentionally excluded from formData — scope cannot change on edit
      await onSubmit(formData)
    } catch (err: any) {
      setFetchError(err.message || 'Failed to update menu')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const set = (field: keyof UpdateNavigationMenuDto, value: any) =>
    setFormData(prev => ({ ...prev, [field]: value }))

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pt-2">

      {/* Scope — read-only indicator */}
      <div className="p-4 border rounded-xl bg-gray-50">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Menu scope</p>
        <div className="flex items-center gap-2 p-3 bg-white rounded-lg border">
          <ScopeIcon className={`h-4 w-4 ${color}`} />
          <span className="text-sm font-medium text-gray-800">{label}</span>
          <span className="text-sm text-gray-400">— {desc}</span>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Scope is fixed after creation. Create a new menu to change scope.
        </p>
      </div>

      {/* Title + Path */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title <span className="text-red-500">*</span></Label>
          <Input
            id="title"
            value={formData.title}
            onChange={e => set('title', e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="path">Path <span className="text-red-500">*</span></Label>
          <Input
            id="path"
            value={formData.path}
            onChange={e => set('path', e.target.value)}
            required
          />
        </div>
      </div>

      {/* Icon + Order */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="icon">Icon name (optional)</Label>
          <Input
            id="icon"
            value={formData.icon || ''}
            onChange={e => set('icon', e.target.value)}
            placeholder="LayoutDashboard, Settings…"
          />
          <p className="text-xs text-gray-400">Must match a Lucide icon name exactly</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="order">Display order</Label>
          <Input
            id="order"
            type="number"
            min="0"
            value={formData.order}
            onChange={e => set('order', parseInt(e.target.value) || 0)}
          />
          <p className="text-xs text-gray-400">Lower numbers appear first</p>
        </div>
      </div>

      {/* Parent menu */}
      <div className="space-y-2">
        <Label>Parent menu (optional)</Label>
        <Select
          value={formData.parentId || ''}
          onValueChange={v => set('parentId', v || null)}
        >
          <SelectTrigger disabled={fetchLoading}>
            <SelectValue placeholder="Root level (no parent)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Root level (no parent)</SelectItem>
            {parentMenus.map(m => (
              <SelectItem key={m.id} value={m.id}>
                {m.title} — {m.path}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {parentMenus.length === 0 && !fetchLoading && (
          <p className="text-xs text-amber-600">
            No other root menus in this scope to nest under.
          </p>
        )}
      </div>

      {/* Permission gate */}
      <div className="space-y-2">
        <Label>Required permission (optional)</Label>
        <Select
          value={formData.permissionId || ''}
          onValueChange={v => set('permissionId', v || null)}
        >
          <SelectTrigger disabled={fetchLoading}>
            <SelectValue placeholder="No permission required" />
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

      {/* Visibility */}
      <div className="flex items-center gap-3 p-4 border rounded-xl">
        <Switch
          id="isVisible"
          checked={formData.isVisible}
          onCheckedChange={checked => set('isVisible', checked)}
        />
        <div>
          <Label htmlFor="isVisible" className="text-sm font-medium">Visible to users</Label>
          <p className="text-xs text-gray-400 mt-0.5">
            {formData.isVisible ? 'Shown in the sidebar' : 'Hidden from all users'}
          </p>
        </div>
      </div>

      {/* Error */}
      {fetchError && (
        <div className="flex items-start gap-2 p-3 border border-red-200 rounded-lg bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-red-700">{fetchError}</p>
            <button
              type="button"
              onClick={loadDropdownData}
              className="text-xs text-red-600 underline mt-1"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading || fetchLoading}>
          {loading
            ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Updating…</>
            : 'Update menu'}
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