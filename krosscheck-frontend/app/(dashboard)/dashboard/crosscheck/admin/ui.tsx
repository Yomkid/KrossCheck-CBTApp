import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

// ── Page shell ────────────────────────────────────────────────
export function AdminShell({
  title, sub, breadcrumbs = [], actions, children,
}: {
  title: string
  sub?: string
  breadcrumbs?: { label: string; href?: string }[]
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="font-sans text-stone-900 min-h-screen bg-stone-50 flex flex-col">
      <header className="h-[52px] border-b border-stone-200 bg-white flex items-center justify-between px-5 shrink-0 sticky top-0 z-30">
        <nav className="flex items-center gap-1.5 text-xs text-stone-500">
          <Link href="/dashboard" className="hover:text-stone-900 transition-colors">Dashboard</Link>
          <ChevronRight size={12} className="text-stone-300" />
          <Link href="/dashboard/crosscheck" className="hover:text-stone-900 transition-colors">CrossCheck</Link>
          {breadcrumbs.map((b, i) => (
            <span key={i} className="contents">
              <ChevronRight size={12} className="text-stone-300" />
              {b.href
                ? <Link href={b.href} className="hover:text-stone-900 transition-colors">{b.label}</Link>
                : <span className="text-stone-900 font-medium">{b.label}</span>
              }
            </span>
          ))}
        </nav>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      <div className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-5 py-6 flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-[18px] font-medium text-stone-900">{title}</h1>
              {sub && <p className="text-xs text-stone-500 font-light mt-0.5">{sub}</p>}
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

// ── Split shell (left fixed, right scrollable) ────────────────
export function SplitShell({
  title, sub, breadcrumbs = [], headerActions,
  leftHeader, left, rightHeader, right,
}: {
  title: string
  sub?: string
  breadcrumbs?: { label: string; href?: string }[]
  headerActions?: React.ReactNode
  leftHeader?: React.ReactNode
  left: React.ReactNode
  rightHeader?: React.ReactNode
  right: React.ReactNode
}) {
  return (
    <div className="font-sans text-stone-900 min-h-screen bg-stone-50 flex flex-col">
      <header className="h-[52px] border-b border-stone-200 bg-white flex items-center justify-between px-5 shrink-0 sticky top-0 z-30">
        <nav className="flex items-center gap-1.5 text-xs text-stone-500">
          <Link href="/dashboard" className="hover:text-stone-900 transition-colors">Dashboard</Link>
          <ChevronRight size={12} className="text-stone-300" />
          <Link href="/dashboard/crosscheck" className="hover:text-stone-900 transition-colors">CrossCheck</Link>
          {breadcrumbs.map((b, i) => (
            <span key={i} className="contents">
              <ChevronRight size={12} className="text-stone-300" />
              {b.href
                ? <Link href={b.href} className="hover:text-stone-900 transition-colors">{b.label}</Link>
                : <span className="text-stone-900 font-medium">{b.label}</span>
              }
            </span>
          ))}
        </nav>
        {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
      </header>
      <div className="flex-1 grid grid-cols-[300px_minmax(0,1fr)] min-h-0 max-lg:grid-cols-1">
        <div className="border-r border-stone-200 flex flex-col h-[calc(100vh-52px)] sticky top-[52px] overflow-hidden bg-white max-lg:relative max-lg:top-0 max-lg:h-auto">
          <div className="px-5 pt-4 pb-3.5 border-b border-stone-200 shrink-0">
            <div className="text-[18px] font-medium text-stone-900 mb-0.5">{title}</div>
            {sub && <div className="text-xs text-stone-500 font-light">{sub}</div>}
            {leftHeader && <div className="mt-3">{leftHeader}</div>}
          </div>
          <div className="flex-1 overflow-y-auto">{left}</div>
        </div>
        <div className="flex flex-col bg-stone-50">
          {rightHeader && (
            <div className="px-5 py-3 border-b border-stone-200 bg-white flex items-center justify-between shrink-0">
              {rightHeader}
            </div>
          )}
          <div className="flex-1 overflow-y-auto px-5 py-5">{right}</div>
        </div>
      </div>
    </div>
  )
}

// ── Stat grid ─────────────────────────────────────────────────
export function StatGrid({ cells }: {
  cells: { label: string; val: React.ReactNode; color?: string }[]
}) {
  return (
    <div className={`grid gap-px bg-stone-200 border border-stone-200 rounded-sm overflow-hidden`}
      style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}>
      {cells.map(c => (
        <div key={c.label} className="bg-white px-3 py-2.5">
          <div className="text-[10px] text-stone-500">{c.label}</div>
          <div className={`text-[20px] font-medium ${c.color || 'text-stone-900'}`}>{c.val}</div>
        </div>
      ))}
    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────
export function EmptyState({ icon, message, action }: {
  icon?: string
  message: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      {icon && <div className="text-2xl text-stone-300">{icon}</div>}
      <div className="text-[13px] text-stone-500">{message}</div>
      {action}
    </div>
  )
}

// ── Status pill ───────────────────────────────────────────────
export function StatusPill({ active, labels = ['Active', 'Inactive'] }: {
  active: boolean
  labels?: [string, string]
}) {
  return (
    <span className={`inline-block text-[11px] px-2 py-0.5 rounded-sm border ${
      active
        ? 'bg-green-50 text-green-700 border-green-200'
        : 'bg-stone-50 text-stone-500 border-stone-200'
    }`}>
      {active ? labels[0] : labels[1]}
    </span>
  )
}

// ── Divider row list ──────────────────────────────────────────
export function RowList({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white border border-stone-200 rounded-sm overflow-hidden divide-y divide-stone-100">
      {children}
    </div>
  )
}

export function Row({
  onClick, selected, children, className = '',
}: {
  onClick?: () => void
  selected?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      onClick={onClick}
      className={[
        'flex items-center gap-3 px-4 py-3 transition-colors',
        onClick ? 'cursor-pointer hover:bg-stone-50' : '',
        selected ? 'bg-blue-50' : '',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}

// ── Ghost action button ───────────────────────────────────────
export function GhostBtn({
  onClick, disabled, children, danger,
}: {
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center w-7 h-7 border border-stone-200 rounded-sm',
        'text-stone-400 transition-colors disabled:opacity-30',
        danger
          ? 'hover:border-red-400 hover:text-red-600'
          : 'hover:border-stone-400 hover:text-stone-700',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

// ── Inline field ──────────────────────────────────────────────
export function Field({
  label, required, children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

export function Inp(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={[
        'h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white',
        'outline-none focus:border-blue-500 transition-colors w-full',
        props.className ?? '',
      ].join(' ')}
    />
  )
}

export function Sel({
  value, onChange, children, placeholder, disabled,
}: {
  value: string
  onChange: (v: string) => void
  children: React.ReactNode
  placeholder?: string
  disabled?: boolean
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
      className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none w-full disabled:opacity-50"
    >
      {placeholder && <option value="">{placeholder}</option>}
      {children}
    </select>
  )
}

export function ErrBox({ msg }: { msg: string | null }) {
  if (!msg) return null
  return <div className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2.5">{msg}</div>
}

export function OkBox({ msg }: { msg: string | null }) {
  if (!msg) return null
  return <div className="text-[12px] text-green-700 bg-green-50 border border-green-200 rounded-sm px-3 py-2.5">{msg}</div>
}

export function PrimaryBtn({
  onClick, disabled, children, type = 'button',
}: {
  onClick?: () => void
  disabled?: boolean
  children: React.ReactNode
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[13px] font-medium rounded-sm transition-colors cursor-pointer"
    >
      {children}
    </button>
  )
}

export function OutlineBtn({
  onClick, disabled, children, danger,
}: {
  onClick?: () => void
  disabled?: boolean
  children: React.ReactNode
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        'inline-flex items-center gap-1.5 px-3 py-1.5 border rounded-sm text-[13px] font-medium transition-colors disabled:opacity-50',
        danger
          ? 'border-red-200 text-red-700 hover:bg-red-50'
          : 'border-stone-200 text-stone-700 hover:border-stone-400',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

// ── Slide-over panel ──────────────────────────────────────────
export function SlideOver({
  open, onClose, title, sub, children, footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  sub?: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  if (!open) return null
  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white border-l border-stone-200 z-50 flex flex-col">
        <div className="px-5 py-4 border-b border-stone-200 flex items-start justify-between shrink-0">
          <div>
            <div className="text-[15px] font-medium text-stone-900">{title}</div>
            {sub && <div className="text-[12px] text-stone-500 mt-0.5">{sub}</div>}
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700 mt-0.5">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-4">{children}</div>
        {footer && (
          <div className="px-5 py-4 border-t border-stone-200 flex justify-end gap-2 shrink-0">{footer}</div>
        )}
      </div>
    </>
  )
}

// ── Confirm dialog ────────────────────────────────────────────
export function ConfirmDialog({
  open, onClose, onConfirm, title, message, danger, busy,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: React.ReactNode
  danger?: boolean
  busy?: boolean
}) {
  if (!open) return null
  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 px-4">
        <div className="bg-white border border-stone-200 rounded-sm w-full max-w-sm p-5 flex flex-col gap-4">
          <div>
            <div className="text-[15px] font-medium text-stone-900 mb-1">{title}</div>
            <div className="text-[13px] text-stone-500 leading-relaxed">{message}</div>
          </div>
          <div className="flex justify-end gap-2">
            <OutlineBtn onClick={onClose} disabled={busy}>Cancel</OutlineBtn>
            {danger
              ? <button onClick={onConfirm} disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-[13px] font-medium rounded-sm transition-colors">
                  {busy ? 'Deleting…' : 'Delete'}
                </button>
              : <PrimaryBtn onClick={onConfirm} disabled={busy}>{busy ? 'Saving…' : 'Confirm'}</PrimaryBtn>
            }
          </div>
        </div>
      </div>
    </>
  )
}

// ── Toggle switch ─────────────────────────────────────────────
export function Toggle({ checked, onChange, label, sub }: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  sub?: string
}) {
  return (
    <div className="flex items-center justify-between px-3 py-3 border border-stone-200 rounded-sm">
      <div>
        <div className="text-[13px] font-medium text-stone-900">{label}</div>
        {sub && <div className="text-[11px] text-stone-500 mt-0.5">{sub}</div>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-9 h-5 rounded-full transition-colors ${checked ? 'bg-blue-600' : 'bg-stone-300'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </button>
    </div>
  )
}

// ── Eligibility badge ─────────────────────────────────────────
export function EligBadge({ status }: { status: 'eligible' | 'partial' | 'not_eligible' }) {
  const MAP = {
    eligible:     'bg-green-50 text-green-700 border-green-200',
    partial:      'bg-amber-50 text-amber-700 border-amber-200',
    not_eligible: 'bg-red-50 text-red-700 border-red-200',
  }
  const LABELS = { eligible: 'Eligible', partial: 'Partial', not_eligible: 'Not eligible' }
  return (
    <span className={`inline-block text-[11px] px-2 py-0.5 rounded-sm border ${MAP[status]}`}>
      {LABELS[status]}
    </span>
  )
}

// ── Table wrapper ─────────────────────────────────────────────
export function AdminTable({ head, children }: {
  head: { label: string; width?: string; align?: 'left' | 'center' | 'right' }[]
  children: React.ReactNode
}) {
  return (
    <div className="bg-white border border-stone-200 rounded-sm overflow-hidden">
      <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
        <thead>
          <tr className="border-b border-stone-200 bg-stone-50">
            {head.map(h => (
              <th
                key={h.label}
                style={{ width: h.width }}
                className={`text-[11px] font-medium text-stone-500 px-4 py-2.5 text-${h.align ?? 'left'}`}
              >
                {h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">{children}</tbody>
      </table>
    </div>
  )
}

export function TD({
  children, align = 'left', className = '',
}: {
  children?: React.ReactNode
  align?: 'left' | 'center' | 'right'
  className?: string
}) {
  return (
    <td className={`px-4 py-3 text-[13px] text-stone-900 text-${align} ${className}`}>
      {children}
    </td>
  )
}

// ── Config dot ────────────────────────────────────────────────
export function ConfigDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] ${ok ? 'text-green-700' : 'text-amber-600'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-green-600' : 'bg-amber-500'}`} />
      {label}
    </span>
  )
}

// ── Search input ──────────────────────────────────────────────
export function SearchBox({
  value, onChange, placeholder = 'Search…',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative">
      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px]">⌕</span>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full border border-stone-200 rounded-sm pl-7 pr-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
      />
    </div>
  )
}

// ── Pagination ────────────────────────────────────────────────
export function Pagination({
  page, pages, total, onPrev, onNext, noun = 'items',
}: {
  page: number
  pages: number
  total: number
  onPrev: () => void
  onNext: () => void
  noun?: string
}) {
  if (pages <= 1) return null
  return (
    <div className="flex items-center justify-between text-[12px] text-stone-500">
      <span>Page {page} of {pages} · {total} {noun}</span>
      <div className="flex gap-1.5">
        <OutlineBtn onClick={onPrev} disabled={page === 1}>← Prev</OutlineBtn>
        <OutlineBtn onClick={onNext} disabled={page >= pages}>Next →</OutlineBtn>
      </div>
    </div>
  )
}