'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  navigationMenuService,
  NavigationMenu,
  GetMenusResponse,
  CreateNavigationMenuDto,
  UpdateNavigationMenuDto,
  RoleMenuAssignment,
} from '@/lib/services/navigation-menu.service'
import { Input } from '@/components/system/input'
import { Button } from '@/components/system/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/system/table'
import Link from 'next/link'
import {
  Trash, Edit, RefreshCw, Search, Plus, AlertCircle, MoreVertical,
  Globe, Building, Shield, Navigation, FolderTree,
  Eye, EyeOff, Users, ToggleLeft, Loader2,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/system/switch'
import { CreateMenuForm } from './components/CreateMenuForm'
import { EditMenuForm } from './components/EditMenuForm'
import apiClient from '@/lib/api/client'

interface OrgRole { id: string; name: string; description?: string | null }

export default function MenusListPage() {
  const { org: activeOrg, permissions } = useAuth()
  const { toast } = useToast()

  // ── Who is this user? ──────────────────────────────────────────────────────
  // isSystemAdmin is the single source of truth for UI branching.
  // It comes from org.isSystem returned by auth/me — set by the backend
  // when the user's active membership is in the system org.
  const isSystemAdmin = activeOrg?.isSystem === true
  const canAssignMenus = permissions.includes('MENU_ORG_UPDATE')

  // ── Shared ─────────────────────────────────────────────────────────────────
  const [search, setSearch] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  // ── System admin: catalogue state ──────────────────────────────────────────
  const [menusData, setMenusData] = useState<GetMenusResponse | null>(null)
  const [catalogueLoading, setCatalogueLoading] = useState(true)
  const [catalogueError, setCatalogueError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [selectedMenu, setSelectedMenu] = useState<NavigationMenu | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // ── Org admin: role-assignment state ───────────────────────────────────────
  const [orgRoles, setOrgRoles] = useState<OrgRole[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState('')
  const [catalogue, setCatalogue] = useState<NavigationMenu[]>([])
  const [assignments, setAssignments] = useState<RoleMenuAssignment[]>([])
  const [assignLoading, setAssignLoading] = useState(false)
  const [roleLoading, setRoleLoading] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // ── Fetchers ───────────────────────────────────────────────────────────────

  const fetchCatalogueMenus = useCallback(async () => {
    setCatalogueLoading(true)
    setCatalogueError(null)
    try {
      const data = await navigationMenuService.getMyMenus()
      setMenusData(data)
    } catch (err: any) {
      setCatalogueError(err.message || 'Failed to load menus')
    } finally {
      setCatalogueLoading(false)
    }
  }, [])

  const fetchOrgRoles = useCallback(async () => {
    if (!activeOrg?.id) return
    try {
      const { data } = await apiClient.get(`/orgs/${activeOrg.id}/roles`)
      // Org admin cannot manage the Owner role — exclude it
      const roles: OrgRole[] = (Array.isArray(data) ? data : data?.data ?? [])
        .filter((r: OrgRole) => r.name !== 'Owner')
      setOrgRoles(roles)
    } catch (err: any) {
      console.error('Failed to load roles:', err)
    }
  }, [activeOrg?.id])

  const fetchAssignCatalogue = useCallback(async () => {
    if (!activeOrg?.id) return
    try {
      const items = await navigationMenuService.getMenuCatalogue(activeOrg.id)
      setCatalogue(items)
    } catch (err: any) {
      console.error('Failed to load catalogue:', err)
    }
  }, [activeOrg?.id])

  const fetchAssignments = useCallback(async (roleId: string) => {
    if (!activeOrg?.id || !roleId) return
    setRoleLoading(true)
    try {
      const data = await navigationMenuService.getRoleMenuAssignments(roleId, activeOrg.id)
      setAssignments(data)
    } catch {
      setAssignments([])
    } finally {
      setRoleLoading(false)
    }
  }, [activeOrg?.id])

  // ── Mount ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (isSystemAdmin) {
      fetchCatalogueMenus()
    } else if (canAssignMenus) {
      fetchOrgRoles()
      fetchAssignCatalogue()
    }
  }, [retryCount, isSystemAdmin, canAssignMenus])

  useEffect(() => {
    if (selectedRoleId) fetchAssignments(selectedRoleId)
  }, [selectedRoleId])

  // ── System admin handlers ──────────────────────────────────────────────────

  const handleCreate = async (
    dto: CreateNavigationMenuDto | CreateNavigationMenuDto[]
  ) => {
    if (Array.isArray(dto)) {
      // Multiple orgs selected — create one menu per org in sequence
      for (const singleDto of dto) {
        await navigationMenuService.createMenu(singleDto)
      }
      toast({
        title: 'Menus created',
        description: `${dto.length} menu${dto.length !== 1 ? 's' : ''} created successfully.`,
      })
    } else {
      await navigationMenuService.createMenu(dto)
      toast({ title: 'Menu created' })
    }
    await fetchCatalogueMenus()
    setCreateOpen(false)
  }

  const handleUpdate = async (id: string, dto: UpdateNavigationMenuDto) => {
    await navigationMenuService.updateMenu(id, dto)
    await fetchCatalogueMenus()
    setEditOpen(false)
    setSelectedMenu(null)
    toast({ title: 'Menu updated' })
  }

  const handleDelete = async (menuId: string) => {
    if (!confirm('Delete this menu? This cannot be undone.')) return
    setDeletingId(menuId)
    try {
      await navigationMenuService.deleteMenu(menuId)
      toast({ title: 'Menu deleted' })
      fetchCatalogueMenus()
    } catch (err: any) {
      toast({ title: 'Delete failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setDeletingId(null)
    }
  }

  const handleToggleVisibility = async (menu: NavigationMenu) => {
    await navigationMenuService.updateMenu(menu.id, { isVisible: !menu.isVisible })
    await fetchCatalogueMenus()
    toast({ title: menu.isVisible ? 'Menu hidden' : 'Menu shown' })
  }

  // ── Org admin handlers ─────────────────────────────────────────────────────

  const handleAssign = async (menuId: string) => {
    if (!activeOrg?.id || !selectedRoleId) return
    setAssignLoading(true)
    try {
      await navigationMenuService.assignMenusToRole(selectedRoleId, {
        menuIds: [menuId],
        orgId: activeOrg.id,
      })
      await fetchAssignments(selectedRoleId)
      toast({ title: 'Menu assigned' })
    } catch (err: any) {
      toast({ title: 'Assign failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setAssignLoading(false)
    }
  }

  const handleToggleAssignment = async (a: RoleMenuAssignment) => {
    if (!activeOrg?.id || !selectedRoleId) return
    setTogglingId(a.menuId)
    try {
      await navigationMenuService.toggleRoleMenu(selectedRoleId, {
        menuId: a.menuId,
        orgId: activeOrg.id,
        isActive: !a.isActive,
      })
      await fetchAssignments(selectedRoleId)
      toast({ title: a.isActive ? 'Menu deactivated' : 'Menu activated' })
    } catch (err: any) {
      toast({ title: 'Toggle failed', description: err.message, variant: 'destructive' })
    } finally {
      setTogglingId(null)
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  const typeIcon = (menu: NavigationMenu) => {
    if (menu.orgId === null) return <Globe className="h-4 w-4 text-blue-500" />
    if (menu.org?.isSystem) return <Shield className="h-4 w-4 text-purple-500" />
    return <Building className="h-4 w-4 text-emerald-500" />
  }

  const typeBadge = (menu: NavigationMenu) => {
    if (menu.orgId === null) return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">Global</Badge>
    if (menu.org?.isSystem) return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs">System</Badge>
    return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">Org</Badge>
  }

  const assignedIds = new Set(assignments.map(a => a.menuId))
  const filtered = (menusData?.allMenus ?? []).filter(m =>
    m.title?.toLowerCase().includes(search.toLowerCase()) ||
    m.path?.toLowerCase().includes(search.toLowerCase())
  )
  const filteredCat = catalogue.filter(m =>
    m.title?.toLowerCase().includes(search.toLowerCase()) ||
    m.path?.toLowerCase().includes(search.toLowerCase())
  )

  const total = menusData?.allMenus?.length ?? 0
  const global = menusData?.globalMenus?.length ?? 0
  const org = menusData?.orgMenus?.length ?? 0
  const system = menusData?.systemMenus?.length ?? 0

  // ── No access ──────────────────────────────────────────────────────────────
  if (!isSystemAdmin && !canAssignMenus) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <Shield className="h-12 w-12 text-gray-200 mb-4" />
        <p className="text-sm text-gray-500">You do not have permission to manage menus.</p>
      </div>
    )
  }

  // =============================================================================
  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              {isSystemAdmin ? 'Menu management' : 'Menu access'}
            </h1>
            <p className="text-sm text-gray-500">
              {isSystemAdmin
                ? 'Create and manage all navigation menus across the platform'
                : 'Configure which menus each role in your organisation can see'}
            </p>
          </div>
          {isSystemAdmin && (
            <Button className="w-full sm:w-auto" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />New menu
            </Button>
          )}
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            SYSTEM ADMIN — full CRUD
        ════════════════════════════════════════════════════════════════════ */}
        {isSystemAdmin && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: 'Total', value: total, color: 'text-gray-700', bg: 'bg-gray-100' },
                { label: 'Global', value: global, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Organisation', value: org, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { label: 'System', value: system, color: 'text-purple-600', bg: 'bg-purple-50' },
              ].map(s => (
                <Card key={s.label} className="border-0 shadow-sm">
                  <CardContent className="p-4 sm:p-5">
                    <p className="text-xs font-medium text-gray-500">{s.label}</p>
                    <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
                    <div className="mt-2 h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${s.bg} rounded-full`}
                        style={{ width: `${Math.min(100, (s.value / (total || 1)) * 100)}%` }} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border-0 shadow-sm overflow-hidden">
              <CardHeader className="border-b bg-white/50 px-4 sm:px-6 py-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1">
                    <CardTitle className="text-base font-semibold">All menus</CardTitle>
                    <CardDescription className="text-xs">{filtered.length} menu{filtered.length !== 1 ? 's' : ''}</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative w-64">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9 text-sm" />
                    </div>
                    <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" size="sm" className="gap-2">
                      <RefreshCw className={`h-4 w-4 ${catalogueLoading ? 'animate-spin' : ''}`} />
                      <span className="hidden sm:inline">Refresh</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">

                {catalogueLoading && (
                  <div className="p-6 space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg animate-pulse">
                        <Skeleton className="h-9 w-9 rounded-lg" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-1/4" /><Skeleton className="h-3 w-1/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {catalogueError && !catalogueLoading && (
                  <div className="flex flex-col items-center py-12 px-4">
                    <AlertCircle className="h-10 w-10 text-red-400 mb-3" />
                    <p className="text-sm text-gray-500 mb-4">{catalogueError}</p>
                    <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" size="sm">Try again</Button>
                  </div>
                )}

                {!catalogueLoading && !catalogueError && filtered.length === 0 && (
                  <div className="flex flex-col items-center py-12 px-4">
                    <Navigation className="h-10 w-10 text-gray-300 mb-3" />
                    <p className="text-sm text-gray-500 mb-4">
                      {search ? `No results for "${search}"` : 'No menus yet.'}
                    </p>
                    {!search && (
                      <Button size="sm" onClick={() => setCreateOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />Create first menu
                      </Button>
                    )}
                  </div>
                )}

                {!catalogueLoading && !catalogueError && filtered.length > 0 && (
                  <Table>
                    <TableHeader className="bg-gray-50/80">
                      <TableRow className="hover:bg-transparent border-y">
                        <TableHead className="h-10 px-4 text-xs font-semibold text-gray-600">Menu</TableHead>
                        <TableHead className="h-10 px-4 text-xs font-semibold text-gray-600">Path</TableHead>
                        <TableHead className="h-10 px-4 text-xs font-semibold text-gray-600">Scope</TableHead>
                        <TableHead className="h-10 px-4 text-xs font-semibold text-gray-600">Visibility</TableHead>
                        <TableHead className="h-10 px-4 text-xs font-semibold text-gray-600 text-center">Order</TableHead>
                        <TableHead className="h-10 px-4 text-xs font-semibold text-gray-600 text-center">Children</TableHead>
                        <TableHead className="h-10 px-4 text-xs font-semibold text-gray-600 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map(menu => (
                        <TableRow key={menu.id} className="group hover:bg-gray-50/80 border-b">
                          <TableCell className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                                {typeIcon(menu)}
                              </div>
                              <div className="min-w-0">
                                <div className="font-medium text-sm text-gray-900 truncate">{menu.title}</div>
                                {(menu.children?.length ?? 0) > 0 && (
                                  <div className="flex items-center gap-1 text-xs text-gray-400">
                                    <FolderTree className="h-3 w-3" />
                                    <span>{menu.children!.length} sub-item{menu.children!.length !== 1 ? 's' : ''}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">{menu.path || '—'}</code>
                          </TableCell>
                          <TableCell className="px-4 py-3">{typeBadge(menu)}</TableCell>
                          <TableCell className="px-4 py-3">
                            {menu.isVisible
                              ? <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">Visible</Badge>
                              : <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs">Hidden</Badge>
                            }
                          </TableCell>
                          <TableCell className="px-4 py-3 text-center">
                            <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded text-gray-600">{menu.order}</span>
                          </TableCell>
                          <TableCell className="px-4 py-3 text-center">
                            <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded text-gray-600">{menu.children?.length ?? 0}</span>
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem onClick={() => { setSelectedMenu(menu); setEditOpen(true) }} className="cursor-pointer text-sm">
                                  <Edit className="h-4 w-4 mr-2" />Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleToggleVisibility(menu)} className="cursor-pointer text-sm">
                                  {menu.isVisible ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
                                  {menu.isVisible ? 'Hide' : 'Show'}
                                </DropdownMenuItem>
                                {(menu.children?.length ?? 0) > 0 && (
                                  <DropdownMenuItem asChild>
                                    <Link href={`/dashboard/menus/${menu.id}/children`} className="cursor-pointer text-sm">
                                      <FolderTree className="h-4 w-4 mr-2" />Manage children
                                    </Link>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleDelete(menu.id)}
                                  className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer text-sm"
                                  disabled={deletingId === menu.id}
                                >
                                  {deletingId === menu.id
                                    ? <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    : <Trash className="h-4 w-4 mr-2" />}
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            ORG ADMIN — role-assignment only. No create. No edit. No delete.
        ════════════════════════════════════════════════════════════════════ */}
        {!isSystemAdmin && canAssignMenus && (
          <div className="space-y-4">

            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 mb-0.5">Select a role</p>
                  <p className="text-xs text-gray-500">The Owner role is managed by the platform and cannot be changed here.</p>
                </div>
                <div className="w-full sm:w-72">
                  <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a role…" />
                    </SelectTrigger>
                    <SelectContent>
                      {orgRoles.length === 0 && (
                        <div className="px-3 py-2 text-xs text-gray-400">No configurable roles found</div>
                      )}
                      {orgRoles.map(r => (
                        <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-800">
              <Users className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
              <span>
                Menus are created by the platform. You can assign any available menu to a role and toggle it on or off. Toggling off hides the menu from users with that role without removing the assignment.
              </span>
            </div>

            {!selectedRoleId ? (
              <div className="flex flex-col items-center py-16 text-center">
                <Users className="h-12 w-12 text-gray-200 mb-3" />
                <p className="text-sm text-gray-400">Select a role above to manage its menu access.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* Available catalogue */}
                <Card className="border-0 shadow-sm overflow-hidden">
                  <CardHeader className="border-b bg-white/50 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-sm font-semibold">Available menus</CardTitle>
                        <CardDescription className="text-xs">All menus you can assign to this role</CardDescription>
                      </div>
                      <div className="relative w-40">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                        <Input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-xs" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 divide-y divide-gray-100 max-h-[480px] overflow-y-auto">
                    {filteredCat.length === 0 && (
                      <div className="py-10 text-center text-sm text-gray-400">No menus available</div>
                    )}
                    {filteredCat.map(menu => {
                      const isAssigned = assignedIds.has(menu.id)
                      return (
                        <div key={menu.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/80">
                          <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                            {typeIcon(menu)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 truncate">{menu.title}</p>
                            <code className="text-xs text-gray-400">{menu.path || '—'}</code>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {typeBadge(menu)}
                            {isAssigned ? (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">Assigned</Badge>
                            ) : (
                              <Button size="sm" variant="outline" className="h-7 text-xs"
                                onClick={() => handleAssign(menu.id)} disabled={assignLoading}>
                                {assignLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Assign'}
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>

                {/* Assigned to this role */}
                <Card className="border-0 shadow-sm overflow-hidden">
                  <CardHeader className="border-b bg-white/50 px-4 py-3">
                    <CardTitle className="text-sm font-semibold">
                      Assigned to{' '}
                      <span className="text-gray-500 font-normal">
                        {orgRoles.find(r => r.id === selectedRoleId)?.name ?? '…'}
                      </span>
                    </CardTitle>
                    <CardDescription className="text-xs">Toggle to show or hide each menu for users with this role</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 divide-y divide-gray-100 max-h-[480px] overflow-y-auto">

                    {roleLoading && (
                      <div className="p-6 space-y-3">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="flex items-center gap-3 animate-pulse">
                            <Skeleton className="h-8 w-8 rounded-lg" />
                            <div className="flex-1 space-y-1">
                              <Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!roleLoading && assignments.length === 0 && (
                      <div className="flex flex-col items-center py-10 text-center px-4">
                        <ToggleLeft className="h-10 w-10 text-gray-200 mb-3" />
                        <p className="text-sm text-gray-400">Nothing assigned yet.</p>
                        <p className="text-xs text-gray-400 mt-1">Use the left panel to assign menus.</p>
                      </div>
                    )}

                    {!roleLoading && assignments.map(a => {
                      const menu = catalogue.find(m => m.id === a.menuId)
                      const isToggling = togglingId === a.menuId
                      return (
                        <div key={a.id}
                          className={`flex items-center gap-3 px-4 py-3 transition-colors ${a.isActive ? 'hover:bg-gray-50/80' : 'bg-gray-50/50'}`}>
                          <div className={`h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 ${!a.isActive && 'opacity-40'}`}>
                            {menu ? typeIcon(menu) : <Navigation className="h-4 w-4 text-gray-400" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-medium truncate ${a.isActive ? 'text-gray-900' : 'text-gray-400'}`}>
                              {menu?.title ?? a.menuId}
                            </p>
                            <code className="text-xs text-gray-400">{menu?.path ?? '—'}</code>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {a.isActive
                              ? <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">Active</Badge>
                              : <Badge variant="outline" className="bg-gray-100 text-gray-500 border-gray-200 text-xs">Inactive</Badge>
                            }
                            {isToggling
                              ? <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                              : <Switch checked={a.isActive} onCheckedChange={() => handleToggleAssignment(a)} />
                            }
                          </div>
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>

              </div>
            )}
          </div>
        )}

      </div>

      {/* Create dialog — system admin only, no orgId input */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create menu</DialogTitle>
            <DialogDescription>Add a new navigation menu to the platform.</DialogDescription>
          </DialogHeader>
          <CreateMenuForm
            onSubmit={handleCreate}
            onCancel={() => setCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog — system admin only */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit menu</DialogTitle>
            <DialogDescription>Update menu details. Scope cannot be changed.</DialogDescription>
          </DialogHeader>
          {selectedMenu && (
            <EditMenuForm
              menu={selectedMenu}
              onSubmit={dto => handleUpdate(selectedMenu.id, dto)}
              onCancel={() => { setEditOpen(false); setSelectedMenu(null) }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}