'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

interface SelectProps {
  children: React.ReactNode
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  className?: string
}

interface SelectTriggerProps {
  children?: React.ReactNode
  className?: string
  [key: string]: any
}

interface SelectContentProps {
  children: React.ReactNode
  className?: string
  [key: string]: any
}

interface SelectItemProps {
  children: React.ReactNode
  value: string
  className?: string
  disabled?: boolean
  [key: string]: any
}

// Simple Select Component
export function Select({ children, value, defaultValue, onValueChange, className, ...props }: SelectProps) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (onValueChange) {
      onValueChange(e.target.value)
    }
  }

  return (
    <select
      value={value}
      defaultValue={defaultValue}
      onChange={handleChange}
      className={cn(
        "flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

// Select Trigger (for compatibility with existing code)
export function SelectTrigger({ children, className, ...props }: SelectTriggerProps) {
  return (
    <div
      className={cn(
        "flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// Select Content (for compatibility)
export function SelectContent({ children, className, ...props }: SelectContentProps) {
  return (
    <div className={cn("absolute z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 shadow-lg", className)} {...props}>
      {children}
    </div>
  )
}

// Select Item (for compatibility)
export function SelectItem({ children, value, className, disabled, ...props }: SelectItemProps) {
  return (
    <option
      value={value}
      disabled={disabled}
      className={cn(
        "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors",
        className
      )}
      {...props}
    >
      {children}
    </option>
  )
}

// Select Group (for compatibility)
export function SelectGroup({ children, label, className, ...props }: any) {
  return (
    <optgroup label={label} className={className} {...props}>
      {children}
    </optgroup>
  )
}

// Select Value (for compatibility)
export function SelectValue({ children, placeholder, ...props }: any) {
  return <span {...props}>{children || placeholder || "Select an option"}</span>
}

// Select Label (for compatibility)
export function SelectLabel({ children, className, ...props }: any) {
  return (
    <div className={cn("px-2 py-1.5 text-sm font-semibold", className)} {...props}>
      {children}
    </div>
  )
}

// Select Separator (for compatibility)
export function SelectSeparator({ className, ...props }: any) {
  return (
    <div className={cn("-mx-1 my-1 h-px bg-gray-200", className)} {...props} />
  )
}