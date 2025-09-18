'use client'
import * as React from 'react'
import { cn } from '@/lib/utils'

// Define types for the Table components
interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  children: React.ReactNode
}

interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode
}

interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode
}

interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  children: React.ReactNode
  hover?: boolean
  selected?: boolean
}

interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  children: React.ReactNode
  align?: 'left' | 'center' | 'right'
}

interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  children: React.ReactNode
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  sortDirection?: 'asc' | 'desc' | 'none'
  onSort?: () => void
}

// Main Table Component
export function Table({ children, className, ...props }: TableProps) {
  return (
    <div className="w-full overflow-auto">
      <table
        className={cn(
          "w-full caption-bottom text-sm border-collapse",
          className
        )}
        {...props}
      >
        {children}
      </table>
    </div>
  )
}

// Table Header Component
export function TableHeader({ children, className, ...props }: TableHeaderProps) {
  return (
    <thead
      className={cn(
        "bg-gray-50 border-b border-gray-200",
        className
      )}
      {...props}
    >
      {children}
    </thead>
  )
}

// Table Body Component
export function TableBody({ children, className, ...props }: TableBodyProps) {
  return (
    <tbody
      className={cn(
        "divide-y divide-gray-200",
        className
      )}
      {...props}
    >
      {children}
    </tbody>
  )
}

// Table Row Component
export function TableRow({ 
  children, 
  className, 
  hover = false, 
  selected = false,
  ...props 
}: TableRowProps) {
  return (
    <tr
      className={cn(
        "transition-colors",
        hover && "hover:bg-gray-50",
        selected && "bg-blue-50",
        className
      )}
      {...props}
    >
      {children}
    </tr>
  )
}

// Table Cell Component
export function TableCell({ 
  children, 
  className, 
  align = 'left',
  ...props 
}: TableCellProps) {
  const alignmentClass = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right'
  }[align]

  return (
    <td
      className={cn(
        "px-6 py-4 whitespace-nowrap text-sm text-gray-900",
        alignmentClass,
        className
      )}
      {...props}
    >
      {children}
    </td>
  )
}

// Table Head Component (for header cells)
export function TableHead({ 
  children, 
  className, 
  align = 'left',
  sortable = false,
  sortDirection = 'none',
  onSort,
  ...props 
}: TableHeadProps) {
  const alignmentClass = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right'
  }[align]

  const sortIcon = {
    asc: '↑',
    desc: '↓',
    none: sortable ? '↕' : ''
  }[sortDirection]

  return (
    <th
      className={cn(
        "px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider",
        alignmentClass,
        sortable && "cursor-pointer select-none",
        className
      )}
      onClick={sortable ? onSort : undefined}
      {...props}
    >
      <div className={cn(
        "flex items-center",
        align === 'center' && 'justify-center',
        align === 'right' && 'justify-end'
      )}>
        {children}
        {sortable && (
          <span className="ml-1 text-gray-400">{sortIcon}</span>
        )}
      </div>
    </th>
  )
}

// Additional Table Components

// Table Footer Component
export function TableFooter({ children, className, ...props }: TableHeaderProps) {
  return (
    <tfoot
      className={cn(
        "bg-gray-50 border-t border-gray-200",
        className
      )}
      {...props}
    >
      {children}
    </tfoot>
  )
}

// Table Caption Component
export function TableCaption({ children, className, ...props }: React.HTMLAttributes<HTMLTableCaptionElement>) {
  return (
    <caption
      className={cn(
        "mt-4 text-sm text-gray-500",
        className
      )}
      {...props}
    >
      {children}
    </caption>
  )
}

// Empty State Component for Tables
export function TableEmptyState({ 
  children, 
  colSpan,
  className,
  ...props 
}: { 
  children: React.ReactNode
  colSpan: number
} & React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <TableRow className={cn("hover:bg-transparent", className)} {...props}>
      <TableCell colSpan={colSpan} align="center" className="py-8 text-gray-500">
        {children}
      </TableCell>
    </TableRow>
  )
}

// Loading State Component for Tables
export function TableLoadingState({ 
  colSpan,
  rows = 5,
  className,
  ...props 
}: { 
  colSpan: number
  rows?: number
} & React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <TableBody className={className} {...props}>
      {Array.from({ length: rows }).map((_, index) => (
        <TableRow key={index}>
          <TableCell colSpan={colSpan}>
            <div className="flex items-center space-x-4">
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4"></div>
              </div>
            </div>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  )
}