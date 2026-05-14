'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSubjects } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import { Search, X } from 'lucide-react'

interface SubjectSearchSelectProps {
  value: string
  onChange: (subjectId: string) => void
  placeholder?: string
  required?: boolean
  showRequiredStar?: boolean
  disabled?: boolean
}

export function SubjectSearchSelect({
  value,
  onChange,
  placeholder = 'Search subject...',
  required = false,
  showRequiredStar = true,
  disabled = false,
}: SubjectSearchSelectProps) {
  const [search, setSearch] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Debounced search term
  const [debouncedSearch, setDebouncedSearch] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  // Fetch subjects based on debounced search
  const { data, loading } = useSubjects({
    search: debouncedSearch || undefined,
    status: 'active',
    limit: 15,
  })
  const subjects = data?.items ?? []

  // ---------- Fetch selected subject by ID (if needed) ----------
  const [selectedSubjectName, setSelectedSubjectName] = useState<string>('')
  const { data: fetchedSubject, isLoading: fetchingSubject } = useQuery({
    queryKey: ['subject', value],
    queryFn: () => crosscheckService.subjects.getOne(value),
    enabled: !!value && !selectedSubjectName, // only fetch if we have an ID but no name
    staleTime: 10 * 60 * 1000, // keep for 10 minutes
  })

  // When we fetch the subject by ID, store its name
  useEffect(() => {
    if (fetchedSubject && !selectedSubjectName) {
      setSelectedSubjectName(fetchedSubject.name)
    }
  }, [fetchedSubject, selectedSubjectName])

  // If value becomes empty, clear the stored name
  useEffect(() => {
    if (!value) {
      setSelectedSubjectName('')
      setSearch('')
    }
  }, [value])

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (subject: (typeof subjects)[0]) => {
    onChange(subject.id)
    setSelectedSubjectName(subject.name) // store name locally
    setSearch('')
    setDebouncedSearch('')
    setIsOpen(false)
    setHighlightIndex(-1)
    inputRef.current?.blur()
  }

  const clearSelection = () => {
    onChange('')
    setSelectedSubjectName('')
    setSearch('')
    setDebouncedSearch('')
    setIsOpen(false)
  }

  // Determine what to show in the input
  const displayValue = selectedSubjectName || (value && fetchingSubject ? 'Loading...' : '')

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`relative flex items-center border border-stone-200 rounded-sm bg-white transition-colors ${
          isOpen ? 'border-blue-500' : ''
        } ${disabled ? 'bg-stone-50' : ''}`}
      >
        <Search className="absolute left-2.5 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={displayValue || search}
          onChange={(e) => {
            // If there is a selected subject, clear it when user starts typing
            if (selectedSubjectName) {
              onChange('')
              setSelectedSubjectName('')
            }
            setSearch(e.target.value)
            setIsOpen(true)
          }}
          onFocus={() => {
            if (!selectedSubjectName && !value) setIsOpen(true)
          }}
          placeholder={placeholder}
          className="w-full h-9 pl-8 pr-8 text-[13px] text-stone-900 bg-transparent outline-none disabled:text-stone-400"
          disabled={disabled}
        />
        {(selectedSubjectName || value) && (
          <button
            type="button"
            onClick={clearSelection}
            className="absolute right-2 p-0.5 rounded-sm hover:bg-stone-100"
          >
            <X className="w-3.5 h-3.5 text-stone-500" />
          </button>
        )}
        {loading && !selectedSubjectName && (
          <div className="absolute right-2 w-3.5 h-3.5 border border-stone-300 border-t-blue-500 rounded-full animate-spin" />
        )}
      </div>

      {/* Dropdown */}
      {isOpen && !disabled && (
        <div className="absolute z-10 mt-1 w-full max-h-60 overflow-auto bg-white border border-stone-200 rounded-sm shadow-lg">
          {subjects.length === 0 && !loading && (
            <div className="px-3 py-2 text-xs text-stone-500">No subjects found</div>
          )}
          {subjects.map((subject, idx) => (
            <button
              key={subject.id}
              type="button"
              className={`w-full text-left px-3 py-2 text-[13px] hover:bg-stone-50 flex items-center justify-between ${
                idx === highlightIndex ? 'bg-stone-50' : ''
              }`}
              onClick={() => handleSelect(subject)}
              onMouseEnter={() => setHighlightIndex(idx)}
            >
              <span>{subject.name}</span>
              {showRequiredStar && subject.isGlobalCompulsory && (
                <span className="text-amber-500 text-xs">★ Compulsory</span>
              )}
            </button>
          ))}
          {loading && subjects.length === 0 && (
            <div className="px-3 py-2 text-xs text-stone-500">Loading...</div>
          )}
        </div>
      )}
    </div>
  )
}