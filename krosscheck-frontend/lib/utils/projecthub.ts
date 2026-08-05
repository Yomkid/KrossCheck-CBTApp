import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ProjectType } from '@/types/1projecthub'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumber(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return n.toString()
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function daysUntil(dateStr: string): number {
  return Math.max(0, Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000))
}

export function getInitials(firstName?: string | null, lastName?: string | null): string {
  return [(firstName ?? '')[0], (lastName ?? '')[0]].filter(Boolean).join('').toUpperCase() || '?'
}

export function getCategoryColor(category: ProjectType) {
  switch (category) {
    case 'ACADEMIC': return { badge: 'bg-blue-50 text-blue-800 border-blue-200', dot: 'bg-blue-500' }
    case 'PRACTICAL': return { badge: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' }
    case 'HYBRID': return { badge: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' }
  }
}

export function getCategoryIcon(category: ProjectType): string {
  switch (category) {
    case 'ACADEMIC': return '📄'
    case 'PRACTICAL': return '💻'
    case 'HYBRID': return '🔀'
  }
}

export function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '…' : str
}