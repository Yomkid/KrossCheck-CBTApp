"use client"

import { useEffect, useState, useMemo } from "react"
import { organizationService, UserOrg } from "@/lib/services/organizationService"
import { useAuth } from '@/contexts/AuthContext'
import { Loader2, Plus, AlertCircle, Calendar, Star, RefreshCw, Building2, ArrowRight, Check, Sparkles } from "lucide-react"
import { formatDistanceToNow } from 'date-fns'

export default function OrganizationsPage() {
  const { org: activeOrg, switchOrg } = useAuth()
  const [orgs, setOrgs] = useState<UserOrg[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [switchingOrgId, setSwitchingOrgId] = useState<string | null>(null)
  const [newOrgName, setNewOrgName] = useState("")
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)

  useEffect(() => { loadOrgs() }, [])

  async function loadOrgs(showRefreshing = false) {
    if (showRefreshing) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const data = await organizationService.listUserOrgs()
      setOrgs(data)
    } catch (err: any) {
      setError(err.message || "Failed to load organizations")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!newOrgName.trim()) return
    setCreating(true)
    setCreateError(null)
    try {
      const created = await organizationService.createOrg({
        name: newOrgName.trim(),
        slug: newOrgName.trim().toLowerCase().replace(/\s+/g, '-')
      })
      setOrgs(prev => [...prev, {
        org: created,
        role: { id: "owner", name: "Owner" },
        membershipId: `temp-${Date.now()}`,
        isDefault: prev.length === 0,
        status: "ACTIVE",
        joinedAt: new Date().toISOString()
      }])
      setNewOrgName("")
      setShowCreateForm(false)
      if (orgs.length === 0) await handleSwitch(created.id)
    } catch (err: any) {
      setCreateError(err.message || "Failed to create organization")
    } finally {
      setCreating(false)
    }
  }

  const handleSwitch = async (orgId: string) => {
    if (switchingOrgId || orgId === activeOrg?.id) return
    setSwitchingOrgId(orgId)
    setError(null)
    try {
      await switchOrg(orgId)
      const data = await organizationService.listUserOrgs()
      setOrgs(data)
    } catch (err: any) {
      setError(err.message || 'Failed to switch organization')
    } finally {
      setSwitchingOrgId(null)
    }
  }

  const sortedOrgs = useMemo(() => {
    return [...orgs].sort((a, b) => {
      if (a.org.id === activeOrg?.id) return -1
      if (b.org.id === activeOrg?.id) return 1
      return a.org.name.localeCompare(b.org.name)
    })
  }, [orgs, activeOrg?.id])

  const getInitials = (name: string) =>
    name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  // Each org gets a deterministic color palette based on its ID
  const avatarStyles = [
    { bg: 'bg-amber-950',   text: 'text-amber-400'   },
    { bg: 'bg-blue-950',    text: 'text-blue-400'    },
    { bg: 'bg-violet-950',  text: 'text-violet-400'  },
    { bg: 'bg-emerald-950', text: 'text-emerald-400' },
    { bg: 'bg-rose-950',    text: 'text-rose-400'    },
    { bg: 'bg-cyan-950',    text: 'text-cyan-400'    },
    { bg: 'bg-fuchsia-950', text: 'text-fuchsia-400' },
    { bg: 'bg-lime-950',    text: 'text-lime-400'    },
  ]

  const bandColors = [
    'bg-amber-400', 'bg-blue-400',  'bg-violet-400',
    'bg-emerald-400','bg-rose-400', 'bg-cyan-400',
    'bg-fuchsia-400','bg-lime-400',
  ]

  const getAvatar  = (id: string) => avatarStyles[id.charCodeAt(0) % avatarStyles.length]
  const getBand    = (id: string) => bandColors[id.charCodeAt(0) % bandColors.length]

  const roleCls = (role: string) => {
    switch (role.toLowerCase()) {
      case 'owner': return 'bg-amber-100 text-amber-800'
      case 'admin': return 'bg-blue-100 text-blue-800'
      default:      return 'bg-muted text-muted-foreground'
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">

      {/* ── Hero ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="h-px w-6 bg-amber-500 rounded" />
          <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-amber-600">
            Workspace management
          </span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-light tracking-tight leading-none mb-3">
          Your{' '}
          <em className="not-italic font-normal text-amber-500">Organizations</em>
        </h1>

        <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mb-6">
          Switch between workspaces, spin up new ones, and manage where your team calls home.
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors active:scale-95"
          >
            <Plus size={13} />
            New organization
          </button>
          <button
            onClick={() => loadOrgs(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-secondary hover:bg-secondary/70 text-muted-foreground hover:text-foreground transition-colors active:scale-95 disabled:opacity-40"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-50 border-l-4 border-red-500 text-red-700 text-sm font-semibold">
          <AlertCircle size={14} className="shrink-0" />
          {error}
        </div>
      )}

      {/* ── Create form ── */}
      {showCreateForm && (
        <div className="rounded-2xl bg-secondary/60 overflow-hidden">
          {/* animated amber top bar */}
          <div className="h-0.5 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 bg-[length:200%_100%] animate-pulse" />
          <div className="p-6">
            <p className="text-lg font-light italic text-foreground mb-4">
              Name your new workspace
            </p>
            <form onSubmit={handleCreate} className="space-y-2">
              <div className="flex gap-2.5 items-start flex-wrap sm:flex-nowrap">
                <input
                  className="flex-1 min-w-0 px-4 py-2.5 text-sm font-medium bg-background rounded-xl border border-input focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all placeholder:text-muted-foreground/50"
                  placeholder="e.g. Acme Corp, Design Studio…"
                  value={newOrgName}
                  onChange={e => { setNewOrgName(e.target.value); setCreateError(null) }}
                  disabled={creating}
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!newOrgName.trim() || newOrgName.length < 3 || creating}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  {creating
                    ? <Loader2 size={13} className="animate-spin" />
                    : <><Sparkles size={12} /> Create</>
                  }
                </button>
                <button
                  type="button"
                  onClick={() => { setShowCreateForm(false); setNewOrgName(''); setCreateError(null) }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-secondary hover:bg-secondary/70 text-muted-foreground transition-colors active:scale-95"
                >
                  Cancel
                </button>
              </div>
              {createError && <p className="text-xs font-semibold text-red-600">{createError}</p>}
              {newOrgName && newOrgName.length < 3 && (
                <p className="text-xs text-muted-foreground">Minimum 3 characters</p>
              )}
            </form>
          </div>
        </div>
      )}

      {/* ── Section header ── */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-light tracking-tight">All workspaces</h2>
        <span className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground bg-secondary px-3 py-1 rounded-full">
          {orgs.length} total
        </span>
      </div>

      {/* ── States ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
          <div className="w-9 h-9 rounded-full border-2 border-border border-t-amber-500 animate-spin" />
          <span className="text-sm">Loading your workspaces…</span>
        </div>

      ) : orgs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4 text-muted-foreground">
            <Building2 size={24} />
          </div>
          <h3 className="text-xl font-light tracking-tight mb-2">No workspaces yet</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Create your first organization to get started.
          </p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors"
          >
            <Plus size={13} /> Create one now
          </button>
        </div>

      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sortedOrgs.map((membership, i) => {
            const isActive    = activeOrg?.id === membership.org.id
            const isSwitching = switchingOrgId === membership.org.id
            const timeAgo     = formatDistanceToNow(new Date(membership.joinedAt), { addSuffix: true })
            const av          = getAvatar(membership.org.id)
            const band        = getBand(membership.org.id)
            const role        = membership.role.name.toLowerCase()

            return (
              <div
                key={membership.org.id}
                className={[
                  'rounded-2xl bg-secondary/50 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5',
                  isActive    ? 'ring-2 ring-amber-500'           : '',
                  isSwitching ? 'opacity-40 pointer-events-none' : '',
                ].join(' ')}
              >
                {/* coloured accent band */}
                <div className={`h-1 w-full ${band} opacity-75`} />

                {/* body */}
                <div className="p-5 pb-3">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-base font-extrabold tracking-tight shrink-0 ${av.bg} ${av.text}`}>
                      {getInitials(membership.org.name)}
                    </div>
                    {isActive && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Active
                      </span>
                    )}
                  </div>

                  <p className="text-[1.075rem] font-semibold tracking-tight leading-snug truncate mb-0.5">
                    {membership.org.name}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium mb-3.5">
                    /{membership.org.slug}
                  </p>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${roleCls(role)}`}>
                      {membership.role.name}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                      <Calendar size={10} />
                      {timeAgo}
                    </span>
                    {membership.isDefault && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 ml-auto">
                        <Star size={10} fill="currentColor" /> Default
                      </span>
                    )}
                  </div>
                </div>

                {/* footer */}
                <div className="flex items-center justify-between px-5 py-3 mt-1 border-t border-border/40">
                  <span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${membership.status === 'ACTIVE' ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${membership.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                    {membership.status}
                  </span>

                  {isActive ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground px-2 py-1">
                      <Check size={11} /> Current
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSwitch(membership.org.id)}
                      disabled={!!switchingOrgId}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-foreground text-background hover:opacity-80 transition-opacity active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isSwitching
                        ? <><Loader2 size={11} className="animate-spin" /> Switching</>
                        : <>Switch <ArrowRight size={11} /></>
                      }
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Stats ── */}
      {orgs.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { n: orgs.length,                                                    l: 'Total orgs', bar: 'bg-amber-500'   },
            { n: orgs.filter(o => o.role.name.toLowerCase() === 'owner').length, l: 'Owner of',   bar: 'bg-blue-500'   },
            { n: orgs.filter(o => o.status === 'ACTIVE').length,                 l: 'Active',     bar: 'bg-emerald-500'},
          ].map(({ n, l, bar }) => (
            <div key={l} className="relative rounded-2xl bg-secondary/50 px-5 py-4 overflow-hidden">
              <div className={`absolute bottom-0 left-4 right-4 h-0.5 ${bar} rounded-t`} />
              <p className="text-3xl font-light tracking-tighter mb-1">{n}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{l}</p>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}