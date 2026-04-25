'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Clock, Download, TrendingUp, TrendingDown, Search, BookOpen, School } from 'lucide-react'
import { useSchools, useAdmissionYears } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

export default function SchoolCutoffsPage() {
  const [schoolId, setSchoolId]   = useState('')
  const [yearId, setYearId]       = useState('')
  const [search, setSearch]       = useState('')
  const [minScore, setMinScore]   = useState('')
  const [maxScore, setMaxScore]   = useState('')
  const [results, setResults]     = useState<any>(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)

  const { data: schools } = useSchools({ limit: 200 })
  const { data: years }   = useAdmissionYears()
  const activeYear        = years?.find(y => y.isActive)

  async function fetchCutoffs(overrides?: { schoolId?: string; yearId?: string }) {
    const sid = overrides?.schoolId ?? schoolId
    const yid = overrides?.yearId   ?? yearId
    if (!sid) return

    setLoading(true)
    setError(null)
    try {
      const data = await crosscheckService.schoolCutoffs.get(sid, {
        admissionYearId: yid   || undefined,
        search:          search || undefined,
        minScore:        minScore ? Number(minScore) : undefined,
        maxScore:        maxScore ? Number(maxScore) : undefined,
      })
      setResults(data)
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to fetch cutoff marks.')
      setResults(null)
    } finally {
      setLoading(false)
    }
  }

  // Auto-fetch when school or year changes
  useEffect(() => {
    if (schoolId) fetchCutoffs()
  }, [schoolId, yearId])

  function handleSchoolChange(v: string) {
    setSchoolId(v)
    setResults(null)
    setError(null)
  }

  function handleDownloadPDF() {
    if (!results) return
    const doc     = new jsPDF()
    const name    = results.school?.name ?? 'School'
    const yr      = results.availableYears?.find((y: any) => y.id === yearId)?.year ?? 'All Years'

    doc.setFontSize(16); doc.text(`${name} — Cutoff Marks`, 14, 20)
    doc.setFontSize(10)
    doc.text(`Year: ${yr}`, 14, 30)
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 36)
    doc.text(`Total courses: ${results.summary.totalCourses}`, 14, 42)
    doc.text(`Average: ${results.summary.averageCutoff.toFixed(0)} · Highest: ${results.summary.highestCutoff} · Lowest: ${results.summary.lowestCutoff}`, 14, 48)

    const rows: any[] = []
    for (const [cat, courses] of Object.entries(results.cutoffs)) {
      for (const c of courses as any[])
        rows.push([cat, c.courseName, c.cutoffScore])
    }
    // @ts-ignore
    doc.autoTable({ startY: 56, head: [['Category', 'Course', 'Cutoff']], body: rows,
      theme: 'striped', headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 }, columnStyles: { 2: { halign: 'center', cellWidth: 30 } } })

    doc.save(`${name}_cutoffs_${yr}.pdf`)
  }

  function handleDownloadExcel() {
    if (!results) return
    const name = results.school?.name ?? 'School'
    const yr   = results.availableYears?.find((y: any) => y.id === yearId)?.year ?? 'All Years'
    const rows: any[] = []
    for (const [cat, courses] of Object.entries(results.cutoffs))
      for (const c of courses as any[])
        rows.push({ Category: cat, Course: c.courseName, Cutoff: c.cutoffScore })

    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Cutoffs')
    XLSX.writeFile(wb, `${name}_cutoffs_${yr}.xlsx`)
  }

  // Flatten courses for search filtering on the client side
  const filteredCutoffs: Record<string, any[]> = results?.cutoffs
    ? Object.fromEntries(
        Object.entries(results.cutoffs as Record<string, any[]>)
          .map(([cat, courses]) => [
            cat,
            courses.filter(c =>
              !search || c.courseName.toLowerCase().includes(search.toLowerCase())
            ),
          ])
          .filter(([, courses]) => courses.length > 0)
      )
    : {}

  const totalFiltered = Object.values(filteredCutoffs).reduce((n, arr) => n + arr.length, 0)

  return (
    <div className="font-sans bg-stone-50 min-h-screen flex flex-col text-stone-900">

      {/* Header */}
      <header className="h-[52px] border-b border-stone-200 bg-white flex items-center justify-between px-5 shrink-0 sticky top-0 z-30">
        <nav className="flex items-center gap-1.5 text-xs text-stone-500">
          <Link href="/dashboard" className="hover:text-stone-900 transition-colors">Dashboard</Link>
          <span className="text-stone-300">›</span>
          <Link href="/dashboard/crosscheck" className="hover:text-stone-900 transition-colors">CrossCheck</Link>
          <span className="text-stone-300">›</span>
          <span className="text-stone-900 font-medium">School Cutoffs</span>
        </nav>
        <Link
          href="/dashboard/crosscheck/history"
          className="inline-flex items-center gap-1.5 text-xs text-stone-500 px-2.5 py-1.5 border border-stone-200 rounded-sm hover:border-blue-500 hover:text-blue-600 transition-colors"
        >
          <Clock size={12} /> History
        </Link>
      </header>

      {/* Split body */}
      <div className="flex-1 grid grid-cols-2 min-h-0 max-md:grid-cols-1">

        {/* ── Left: filters ── */}
        <div className="border-r border-stone-200 flex flex-col h-[calc(100vh-52px)] sticky top-[52px] overflow-hidden max-md:relative max-md:top-0 max-md:h-auto">

          {/* Left header */}
          <div className="px-5 pt-4 pb-4 border-b border-stone-200 shrink-0 bg-white">
            <div className="text-[18px] font-medium text-stone-900 mb-0.5">School Cutoffs</div>
            <div className="text-xs text-stone-500 font-light">Browse departmental cutoff marks for any school.</div>
          </div>

          {/* Filters */}
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 bg-white">

            {/* School picker */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">School *</label>
              <select
                value={schoolId} onChange={e => handleSchoolChange(e.target.value)}
                className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none w-full"
              >
                <option value="">Select a school…</option>
                {schools?.items.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* Year picker */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Admission Year</label>
              <select
                value={yearId} onChange={e => { setYearId(e.target.value); if (schoolId) fetchCutoffs({ yearId: e.target.value }) }}
                className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none w-full"
              >
                <option value="">All years</option>
                {years?.map(y => (
                  <option key={y.id} value={y.id}>{y.year}/{y.year + 1}{y.isActive ? ' (Current)' : ''}</option>
                ))}
              </select>
            </div>

            {/* Divider */}
            <div className="border-t border-stone-100" />

            {/* Search + score range */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Search Course</label>
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                <input
                  placeholder="e.g. Computer Science"
                  value={search} onChange={e => setSearch(e.target.value)}
                  className="h-9 w-full border border-stone-200 rounded-sm pl-8 pr-3 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Min Score</label>
                <input
                  type="number" placeholder="e.g. 200"
                  value={minScore} onChange={e => setMinScore(e.target.value)}
                  className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors w-full"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Max Score</label>
                <input
                  type="number" placeholder="e.g. 350"
                  value={maxScore} onChange={e => setMaxScore(e.target.value)}
                  className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors w-full"
                />
              </div>
            </div>

            {error && (
              <div className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2.5">{error}</div>
            )}

            {/* Hint when no school selected */}
            {!schoolId && (
              <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
                <div className="w-10 h-10 border border-stone-200 rounded-sm flex items-center justify-center text-stone-300 text-lg">
                  🏫
                </div>
                <div className="text-[12px] text-stone-400 leading-relaxed max-w-[180px]">
                  Pick a school above to load its cutoff marks.
                </div>
              </div>
            )}
          </div>

          {/* Footer: apply filters button */}
          <div className="shrink-0 flex items-center justify-between px-5 py-3.5 border-t border-stone-200 bg-white">
            {results && (
              <div className="flex gap-2">
                <button
                  onClick={handleDownloadPDF}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] font-medium text-stone-600 hover:border-stone-400 transition-colors"
                >
                  <Download size={12} /> PDF
                </button>
                <button
                  onClick={handleDownloadExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] font-medium text-stone-600 hover:border-stone-400 transition-colors"
                >
                  <Download size={12} /> Excel
                </button>
              </div>
            )}
            <button
              onClick={() => fetchCutoffs()}
              disabled={!schoolId || loading}
              className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[13px] font-medium rounded-sm transition-colors"
            >
              {loading ? 'Loading…' : 'Apply Filters'}
            </button>
          </div>
        </div>

        {/* ── Right: results ── */}
        <div className="flex flex-col h-[calc(100vh-52px)] sticky top-[52px] overflow-hidden bg-stone-50 max-md:relative max-md:top-0 max-md:h-auto max-md:min-h-[480px]">

          {/* Results header */}
          <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between shrink-0 bg-white">
            <span className="text-[12px] font-semibold uppercase tracking-widest text-stone-500">Results</span>
            {results && !loading && (
              <span className="text-[12px] text-stone-500">
                {totalFiltered} course{totalFiltered !== 1 ? 's' : ''}
                {search ? ` matching "${search}"` : ''}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4">

            {/* Loading skeleton */}
            {loading && (
              <div className="flex flex-col gap-4">
                <div className="h-[88px] bg-white border border-stone-200 rounded-sm animate-pulse" />
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex flex-col gap-1">
                    <div className="h-4 w-24 bg-stone-200 rounded animate-pulse mb-2" />
                    {[1, 2, 3].map(j => (
                      <div key={j} className="h-9 bg-white border border-stone-100 rounded-sm animate-pulse" />
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* Idle state */}
            {!loading && !results && !schoolId && (
              <div className="flex flex-col items-center justify-center gap-3.5 h-full px-6 py-10 text-center">
                <div className="w-12 h-12 border border-stone-200 rounded-sm flex items-center justify-center text-xl text-stone-300">
                  <School size={22} className="text-stone-300" />
                </div>
                <div className="text-[14px] font-medium text-stone-500">Select a school</div>
                <div className="text-[12px] text-stone-400 leading-relaxed max-w-[200px]">
                  Choose a school on the left to view its departmental cutoff marks.
                </div>
              </div>
            )}

            {/* No data */}
            {!loading && results && totalFiltered === 0 && (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <div className="text-[14px] font-medium text-stone-500">No courses found</div>
                <div className="text-[12px] text-stone-400">Try adjusting your filters or clearing the search.</div>
              </div>
            )}

            {/* Results */}
            {!loading && results && totalFiltered > 0 && (
              <div className="flex flex-col gap-5">

                {/* School summary card */}
                <div className="bg-white border border-stone-200 rounded-sm overflow-hidden">
                  <div className="px-4 py-3 border-b border-stone-100 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-sm bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                      <School size={15} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] font-medium text-stone-900 truncate">{results.school?.name}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5">
                        {results.school?.category} · {results.school?.ownership}
                      </div>
                    </div>
                    {results.lastUpdated && (
                      <span className="text-[10px] text-stone-400 shrink-0">
                        Updated {new Date(results.lastUpdated).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  {/* Stats row */}
                  <div className="grid grid-cols-4 divide-x divide-stone-100">
                    {[
                      { label: 'Courses',  val: results.summary.totalCourses,              color: '' },
                      { label: 'Average',  val: results.summary.averageCutoff?.toFixed(0), color: '' },
                      { label: 'Highest',  val: results.summary.highestCutoff,             color: 'text-green-700' },
                      { label: 'Lowest',   val: results.summary.lowestCutoff,              color: 'text-red-700' },
                    ].map(cell => (
                      <div key={cell.label} className="px-3 py-2.5">
                        <div className="text-[10px] text-stone-500">{cell.label}</div>
                        <div className={`text-[18px] font-medium ${cell.color || 'text-stone-900'}`}>{cell.val}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cutoff groups */}
                {Object.entries(filteredCutoffs).map(([category, courses]) => (
                  <div key={category} className="flex flex-col gap-1">
                    {/* Category header */}
                    <div className="flex items-center gap-2 mb-1">
                      <BookOpen size={11} className="text-stone-400 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{category}</span>
                      <span className="text-[10px] text-stone-300">{courses.length}</span>
                    </div>

                    {/* Course rows */}
                    <div className="flex flex-col gap-px">
                      {courses.map((course: any, i: number) => {
                        const score     = course.cutoffScore
                        const isHigh    = score >= 250
                        const isMed     = score >= 180 && score < 250
                        const scoreColor = isHigh ? 'text-green-700 bg-green-50 border-green-200'
                          : isMed  ? 'text-amber-700 bg-amber-50 border-amber-200'
                          :          'text-red-700 bg-red-50 border-red-200'

                        return (
                          <div
                            key={course.id ?? i}
                            className="flex items-center gap-3 px-3 py-2 bg-white border border-stone-100 first:rounded-t-sm last:rounded-b-sm hover:border-stone-200 transition-colors"
                          >
                            <span className="flex-1 text-[13px] text-stone-900 truncate">{course.courseName}</span>
                            <span className={`text-[12px] font-medium px-2 py-0.5 border rounded-sm shrink-0 ${scoreColor}`}>
                              {score}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}