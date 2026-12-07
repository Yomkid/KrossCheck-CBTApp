'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Users, Search, Plus, MoreVertical, Edit, Trash2,
  Mail, Phone, Calendar, Download, Upload, Filter,
  ChevronLeft, ChevronRight, RefreshCw, UserCheck,
  Shield, Clock, X, CheckCircle2, AlertCircle,
  SlidersHorizontal, ArrowUpDown, Grid3X3, List,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { userService, type User } from '@/lib/services/users';
import { CreateUserDialog } from './components/CreateUserDialog';
import { EditUserDialog } from './components/EditUserDialog';
import { DeleteUserDialog } from './components/DeleteUserDialog';
import { BulkImportDialog } from './components/BulkImportDialog';
import { cn } from '@/lib/utils';

/* ─── tiny status/role helpers ─────────────────────────── */
const STATUS_CFG = {
  ACTIVE:    { label: 'Active',    dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  INACTIVE:  { label: 'Inactive',  dot: 'bg-amber-400',   chip: 'bg-amber-50  text-amber-700  ring-amber-200'   },
  SUSPENDED: { label: 'Suspended', dot: 'bg-red-500',     chip: 'bg-red-50    text-red-700    ring-red-200'     },
} as const;

const ROLE_CFG: Record<string, string> = {
  Owner:        'bg-violet-50 text-violet-700 ring-violet-200',
  Admin:        'bg-blue-50   text-blue-700   ring-blue-200',
  'System Admin':'bg-rose-50  text-rose-700   ring-rose-200',
  Member:       'bg-slate-100 text-slate-600  ring-slate-200',
};

function Avatar({ user, size = 'md' }: { user: User; size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-12 w-12 text-base' : 'h-10 w-10 text-sm';
  const initials = ((user.firstName?.[0] ?? '') + (user.lastName?.[0] ?? '')).toUpperCase() || user.email[0].toUpperCase();
  if (user.avatar && typeof user.avatar === 'string') {
    return <img src={user.avatar} alt="" className={cn('rounded-full object-cover ring-2 ring-white shadow-sm', sz)} />;
  }
  return (
    <div className={cn('rounded-full flex items-center justify-center font-semibold ring-2 ring-white shadow-sm', sz,
      'bg-gradient-to-br from-blue-500 to-indigo-600 text-white')}>
      {initials}
    </div>
  );
}

/* ─── stat card ─────────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: any; color: string }) {
  return (
    <Card className="border-0 shadow-sm bg-white/70 backdrop-blur-sm">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center', color)}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-800 leading-none">{value}</p>
          <p className="text-xs text-slate-500 mt-0.5">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── user row (list view) ───────────────────────────────── */
function UserRow({ user, onEdit, onDelete, selected, onToggle }: { user: User; onEdit: () => void; onDelete: () => void; selected: boolean; onToggle: () => void }) {
  const role = user.memberships[0]?.role.name ?? 'Member';
  const status = user.status as keyof typeof STATUS_CFG;
  const sc = STATUS_CFG[status] ?? STATUS_CFG.INACTIVE;
  const rc = ROLE_CFG[role] ?? ROLE_CFG.Member;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;

  return (
    <div className="group flex items-center gap-4 px-4 py-3.5 hover:bg-slate-50/80 transition-colors border-b border-slate-100 last:border-0">
      <input type="checkbox" aria-label={`Select ${user.email}`}
        checked={selected} onChange={onToggle}
        className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500 shrink-0" />
      <Avatar user={user} />

      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-y-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-slate-800 text-sm truncate">{name}</span>
          <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ring-1', rc)}>
            {role}
          </span>
          <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ring-1', sc.chip)}>
            <span className={cn('h-1.5 w-1.5 rounded-full', sc.dot)} />
            {sc.label}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
          <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{user.email}</span>
          {user.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{user.phone}</span>}
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={onEdit}>
            <Edit className="h-3.5 w-3.5 mr-2 text-slate-400" /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onDelete} className="text-red-600 focus:text-red-600">
            <Trash2 className="h-3.5 w-3.5 mr-2" /> Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/* ─── user card (grid view) ──────────────────────────────── */
function UserCard({ user, onEdit, onDelete, selected, onToggle }: { user: User; onEdit: () => void; onDelete: () => void; selected: boolean; onToggle: () => void }) {
  const role = user.memberships[0]?.role.name ?? 'Member';
  const status = user.status as keyof typeof STATUS_CFG;
  const sc = STATUS_CFG[status] ?? STATUS_CFG.INACTIVE;
  const rc = ROLE_CFG[role] ?? ROLE_CFG.Member;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || '—';

  return (
    <Card className="group border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 bg-white overflow-hidden">
      <CardContent className="p-0">
        {/* top strip */}
        <div className="h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500" />
        <div className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <input type="checkbox" aria-label={`Select ${user.email}`}
                checked={selected} onChange={onToggle}
                className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500" />
              <Avatar user={user} size="lg" />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7 -mr-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={onEdit}><Edit className="h-3.5 w-3.5 mr-2 text-slate-400" />Edit</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onDelete} className="text-red-600 focus:text-red-600">
                  <Trash2 className="h-3.5 w-3.5 mr-2" />Remove
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <h3 className="font-semibold text-slate-800 text-sm mb-0.5 truncate">{name}</h3>
          <p className="text-xs text-slate-400 truncate mb-3">{user.email}</p>

          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ring-1', rc)}>{role}</span>
            <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ring-1', sc.chip)}>
              <span className={cn('h-1.5 w-1.5 rounded-full', sc.dot)} />{sc.label}
            </span>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-1 border-t border-slate-50 pt-2.5">
            <Calendar className="h-3 w-3" />
            Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── empty state ────────────────────────────────────────── */
function EmptyState({ filtered, onAdd }: { filtered: boolean; onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-20 w-20 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
        <Users className="h-9 w-9 text-slate-300" />
      </div>
      <h3 className="text-lg font-semibold text-slate-700 mb-1">
        {filtered ? 'No results found' : 'No members yet'}
      </h3>
      <p className="text-sm text-slate-400 max-w-xs mb-6">
        {filtered
          ? 'Try adjusting your search or filters to find what you\'re looking for.'
          : 'Get started by adding your first organization member.'}
      </p>
      {!filtered && (
        <Button onClick={onAdd} size="sm" className="rounded-lg">
          <Plus className="h-4 w-4 mr-1.5" /> Add First Member
        </Button>
      )}
    </div>
  );
}

/* ─── skeleton ───────────────────────────────────────────── */
function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5 border-b border-slate-100 last:border-0 animate-pulse">
          <div className="h-10 w-10 rounded-full bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-40 bg-slate-200 rounded" />
            <div className="h-3 w-64 bg-slate-100 rounded" />
          </div>
        </div>
      ))}
    </>
  );
}

/* ══════════════════════════════════════════════════════════ */
export default function UsersPage() {
  const { org: activeOrg } = useAuth();

  const [users, setUsers]             = useState<User[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatus]     = useState('all');
  const [viewMode, setViewMode]       = useState<'list' | 'grid'>('list');
  const [selected, setSelected]       = useState<Set<string>>(new Set());

  const [createOpen, setCreateOpen]   = useState(false);
  const [editOpen, setEditOpen]       = useState(false);
  const [deleteOpen, setDeleteOpen]   = useState(false);
  const [bulkOpen, setBulkOpen]       = useState(false);
  const [activeUser, setActiveUser]   = useState<User | null>(null);

  const [page, setPage]               = useState(1);
  const [pagination, setPagination]   = useState({ total: 0, totalPages: 0, limit: 25 });
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, suspended: 0 });

  const searchRef = useRef<NodeJS.Timeout | null>(null);

  // debounce search
  useEffect(() => {
    if (searchRef.current) {
      clearTimeout(searchRef.current);
    }

    searchRef.current = setTimeout(() => {
      setPage(1);
      fetch();
    }, 350);

    return () => {
      if (searchRef.current) {
        clearTimeout(searchRef.current);
      }
    };
  }, [search, statusFilter]);

  useEffect(() => { fetch(); }, [page, activeOrg?.id]);

  async function fetch() {
    if (!activeOrg?.id) return;
    setSelected(new Set());
    setLoading(true);
    try {
      const res = await userService.getUsers(activeOrg.id, {
        page, limit: pagination.limit,
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setUsers(res.items);
      setPagination({ total: res.total, totalPages: res.totalPages, limit: res.limit });
      if (res.stats) setStats(res.stats);
    } catch { /* handle globally */ } finally { setLoading(false); }
  }

  async function handleCreate(data: any) {
    if (!activeOrg?.id) return;
    await userService.createUser(activeOrg.id, data);
    setCreateOpen(false);
    fetch();
  }

  async function handleEdit(userId: string, data: any) {
    if (!activeOrg?.id) return;
    await userService.updateUser(activeOrg.id, userId, data);
    setEditOpen(false);
    setActiveUser(null);
    fetch();
  }

  async function handleDelete(userId: string) {
    if (!activeOrg?.id) return;
    await userService.deleteUser(activeOrg.id, userId);
    setDeleteOpen(false);
    setActiveUser(null);
    fetch();
  }

  function toggleUser(userId: string) {
    setSelected(current => {
      const next = new Set(current);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  }

  function toggleCurrentPage() {
    setSelected(current => {
      const allSelected = users.length > 0 && users.every(user => current.has(user.id));
      return allSelected
        ? new Set([...current].filter(id => !users.some(user => user.id === id)))
        : new Set([...current, ...users.map(user => user.id)]);
    });
  }

  function downloadUsersCSV(rows: User[], filename: string) {
    const cols = ['ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Role', 'Status', 'Joined'];
    const escapeCSV = (value: unknown) => {
      let valueText = String(value ?? '');
      if (/^[=+\-@\t\r]/.test(valueText)) valueText = "'" + valueText;
      return '"' + valueText.replace(/"/g, '""') + '"';
    };
    const data = rows.map(u => [
      u.id, u.firstName ?? '', u.lastName ?? '', u.email, u.phone ?? '',
      u.memberships[0]?.role.name ?? 'Member', u.status,
      new Date(u.createdAt).toLocaleDateString(),
    ]);
    const csv = [cols, ...data].map(row => row.map(escapeCSV).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function exportSelectedCSV() {
    const rows = users.filter(user => selected.has(user.id));
    if (rows.length) downloadUsersCSV(rows, `selected-members-${Date.now()}.csv`);
  }

  async function handleBulkRemove() {
    if (!activeOrg?.id || selected.size === 0) return;

    const confirmed = window.confirm(
      `Remove ${selected.size} selected member(s) from this organization?`
    );
    if (!confirmed) return;

    let succeeded = 0;
    let failed = 0;

    for (const userId of selected) {
      try {
        await userService.deleteUser(activeOrg.id, userId);
        succeeded++;
      } catch {
        failed++;
      }
    }

    setSelected(new Set());
    await fetch();

    window.alert(
      failed === 0
        ? `Successfully removed ${succeeded} member(s).`
        : `Removed ${succeeded} member(s). ${failed} could not be removed.`
    );
  }

  async function exportCSV() {
    if (!activeOrg?.id) return;

    try {
      const exportLimit = 100;
      const firstPage = await userService.getUsers(activeOrg.id, {
        page: 1,
        limit: exportLimit,
        search: search.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });

      const allUsers = [...firstPage.items];
      for (let currentPage = 2; currentPage <= firstPage.totalPages; currentPage++) {
        const result = await userService.getUsers(activeOrg.id, {
          page: currentPage,
          limit: exportLimit,
          search: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
        });
        allUsers.push(...result.items);
      }

      const cols = ['ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Role', 'Status', 'Joined'];
      const escapeCSV = (value: unknown) => {
        let text = String(value ?? '');
        if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
        return '"' + text.replace(/"/g, '""') + '"';
      };

      const rows = allUsers.map(u => [
        u.id,
        u.firstName ?? '',
        u.lastName ?? '',
        u.email,
        u.phone ?? '',
        u.memberships[0]?.role.name ?? 'Member',
        u.status,
        new Date(u.createdAt).toLocaleDateString(),
      ]);

      const csv = [cols, ...rows]
        .map(row => row.map(escapeCSV).join(','))
        .join('\r\n');

      const blobUrl = URL.createObjectURL(
        new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
      );
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `users-${activeOrg.slug ?? 'organization'}-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Failed to export users:', error);
    }
  }

  const isFiltered = !!search || statusFilter !== 'all';

  if (!activeOrg) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="h-20 w-20 rounded-2xl bg-white shadow-lg flex items-center justify-center mx-auto mb-5">
            <Users className="h-9 w-9 text-slate-300" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-1">No Organization Selected</h2>
          <p className="text-sm text-slate-500">Select an organization from the top menu to manage its members.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* ── Page header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-slate-900 flex items-center justify-center">
                <Users className="h-4.5 w-4.5 text-white h-4 w-4" />
              </div>
              Members
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">{activeOrg.name} · {pagination.total} total</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Export */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="rounded-lg border-slate-200 text-slate-600 hover:bg-slate-50">
                  <Download className="h-3.5 w-3.5 mr-1.5" /> Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={exportCSV}>
                  <Download className="h-3.5 w-3.5 mr-2 text-slate-400" /> Export CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Bulk import */}
            <Button variant="outline" size="sm" className="rounded-lg border-slate-200 text-slate-600 hover:bg-slate-50"
              onClick={() => setBulkOpen(true)}>
              <Upload className="h-3.5 w-3.5 mr-1.5" /> Import
            </Button>

            {/* Add user */}
            <Button size="sm" className="rounded-lg bg-slate-900 hover:bg-slate-800 shadow-none"
              onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Add Member
            </Button>
          </div>
        </div>

        {/* ── Stats row ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Total Members" value={stats.total} icon={Users} color="bg-slate-100 text-slate-700" />
          <StatCard label="Active" value={stats.active} icon={CheckCircle2} color="bg-slate-100 text-slate-700" />
          <StatCard label="Inactive" value={stats.inactive} icon={Clock} color="bg-slate-100 text-slate-700" />
          <StatCard label="Suspended" value={stats.suspended} icon={AlertCircle} color="bg-slate-100 text-slate-700" />
        </div>

        {/* ── Filter bar ── */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search by name or email…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10 pr-10 h-12 text-base border-slate-200 bg-white focus:bg-white rounded-lg shadow-none"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Status */}
            <Select value={statusFilter} onValueChange={v => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[160px] h-9 text-sm border-slate-200 bg-slate-50 rounded-lg">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
              </SelectContent>
            </Select>

            {/* View toggle */}
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5 shrink-0">
              <button onClick={() => setViewMode('list')}
                className={cn('p-1.5 rounded-md transition-colors', viewMode === 'list' ? 'bg-white shadow-sm text-slate-700' : 'text-slate-400 hover:text-slate-600')}>
                <List className="h-4 w-4" />
              </button>
              <button onClick={() => setViewMode('grid')}
                className={cn('p-1.5 rounded-md transition-colors', viewMode === 'grid' ? 'bg-white shadow-sm text-slate-700' : 'text-slate-400 hover:text-slate-600')}>
                <Grid3X3 className="h-4 w-4" />
              </button>
            </div>

            {/* Refresh */}
            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-slate-600 shrink-0" onClick={fetch}>
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            </Button>
          </div>

          {/* Active filters pills */}
          {isFiltered && (
            <div className="flex items-center gap-1.5 mt-2.5 pt-2.5 border-t border-slate-100 flex-wrap">
              <span className="text-xs text-slate-400">Filters:</span>
              {search && (
                <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                  "{search}" <button onClick={() => setSearch('')}><X className="h-2.5 w-2.5" /></button>
                </span>
              )}
              {statusFilter !== 'all' && (
                <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                  {statusFilter} <button onClick={() => setStatus('all')}><X className="h-2.5 w-2.5" /></button>
                </span>
              )}
              <button onClick={() => { setSearch(''); setStatus('all'); }} className="text-xs text-slate-400 hover:text-slate-600 ml-1">
                Clear all
              </button>
            </div>
          )}
        </div>

        {selected.size > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div className="text-sm text-slate-700">
              <strong>{selected.size}</strong> member(s) selected
              <button type="button" onClick={() => setSelected(new Set())}
                className="ml-3 text-slate-500 underline underline-offset-2 hover:text-slate-900">
                Clear selection
              </button>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={exportSelectedCSV}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> Export selected
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleBulkRemove}
                className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800">
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remove selected
              </Button>
            </div>
          </div>
        )}

        {/* ── Content ── */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <SkeletonRows />
          ) : users.length === 0 ? (
            <EmptyState filtered={isFiltered} onAdd={() => setCreateOpen(true)} />
          ) : viewMode === 'list' ? (
            <div>
              {/* list header */}
              <div className="hidden sm:flex items-center gap-4 px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-xs font-medium text-slate-400 uppercase tracking-wide">
                <div className="w-10 flex items-center">
                  <input type="checkbox" aria-label="Select all members on this page"
                    checked={users.length > 0 && users.every(user => selected.has(user.id))}
                    onChange={toggleCurrentPage}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500" />
                </div>
                <div className="flex-1">Member</div>
                <div className="w-8" />
              </div>
              {users.map(u => (
                <UserRow key={u.id} user={u}
                  selected={selected.has(u.id)}
                  onToggle={() => toggleUser(u.id)}
                  onEdit={() => { setActiveUser(u); setEditOpen(true); }}
                  onDelete={() => { setActiveUser(u); setDeleteOpen(true); }}
                />
              ))}
            </div>
          ) : (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {users.map(u => (
                <UserCard key={u.id} user={u}
                  selected={selected.has(u.id)}
                  onToggle={() => toggleUser(u.id)}
                  onEdit={() => { setActiveUser(u); setEditOpen(true); }}
                  onDelete={() => { setActiveUser(u); setDeleteOpen(true); }}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── Pagination ── */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>
              Showing {Math.min((page - 1) * pagination.limit + 1, pagination.total)}–{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}
            </span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg border-slate-200"
                disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                const p = page <= 3 ? i + 1 : page + i - 2;
                if (p < 1 || p > pagination.totalPages) return null;
                return (
                  <Button key={p} variant={p === page ? 'default' : 'outline'} size="icon"
                    className={cn('h-8 w-8 rounded-lg text-xs', p !== page && 'border-slate-200')}
                    onClick={() => setPage(p)}>
                    {p}
                  </Button>
                );
              })}
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg border-slate-200"
                disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Dialogs ── */}
      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} />
      <EditUserDialog   open={editOpen}   onOpenChange={setEditOpen}   user={activeUser} onSubmit={handleEdit} />
      <DeleteUserDialog open={deleteOpen} onOpenChange={setDeleteOpen} user={activeUser} onConfirm={handleDelete} />
      <BulkImportDialog open={bulkOpen}   onOpenChange={setBulkOpen}   orgId={activeOrg.id} onComplete={fetch} />
    </div>
  );
}
