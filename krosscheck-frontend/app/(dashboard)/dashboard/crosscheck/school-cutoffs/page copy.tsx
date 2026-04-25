// app/dashboard/crosscheck/school-cutoffs/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useSchools, useAdmissionYears } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/system/select'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/system/tabs'
import { Search, Download, Filter, TrendingUp, TrendingDown, MinMax, School, Calendar, BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

// You'll need to install these:
// npm install xlsx jspdf jspdf-autotable @types/jspdf

export default function SchoolCutoffsPage() {
  const [selectedSchoolId, setSelectedSchoolId] = useState('')
  const [selectedYearId, setSelectedYearId] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [minScore, setMinScore] = useState('')
  const [maxScore, setMaxScore] = useState('')
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const { data: schools, loading: schoolsLoading } = useSchools({ limit: 200 })
  const { data: years } = useAdmissionYears()
  const activeYear = years?.find(y => y.isActive)

  async function fetchCutoffs() {
    if (!selectedSchoolId) {
      toast.error('Please select a school')
      return
    }

    setLoading(true)
    try {
      const data = await crosscheckService.schoolCutoffs.get(selectedSchoolId, {
        admissionYearId: selectedYearId || undefined,
        search: searchQuery || undefined,
        minScore: minScore ? parseInt(minScore) : undefined,
        maxScore: maxScore ? parseInt(maxScore) : undefined,
      })
      setResults(data)
      
      toast.success(`Found ${data.summary.totalCourses} courses with cutoffs`)
    } catch (error: any) {
      toast.error(error?.message || 'Failed to fetch cutoff marks')
    } finally {
      setLoading(false)
    }
  }

  // Auto-fetch when school or year changes
  useEffect(() => {
    if (selectedSchoolId) {
      fetchCutoffs()
    }
  }, [selectedSchoolId, selectedYearId])

  const handleDownloadPDF = () => {
    if (!results) return

    const doc = new jsPDF()
    const schoolName = results.school?.name || 'School'
    const yearText = results.availableYears?.find((y: any) => y.id === selectedYearId)?.year || 'All Years'

    // Title
    doc.setFontSize(18)
    doc.text(`${schoolName} - Departmental Cutoff Marks`, 14, 20)
    doc.setFontSize(12)
    doc.text(`Academic Year: ${yearText}`, 14, 30)
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 37)
    doc.text(`Total Courses: ${results.summary.totalCourses}`, 14, 44)

    // Summary
    doc.setFontSize(10)
    doc.text(`Average Cutoff: ${results.summary.averageCutoff.toFixed(0)}`, 14, 54)
    doc.text(`Highest Cutoff: ${results.summary.highestCutoff}`, 14, 61)
    doc.text(`Lowest Cutoff: ${results.summary.lowestCutoff}`, 14, 68)

    // Prepare table data
    const tableData: any[] = []
    for (const [category, courses] of Object.entries(results.cutoffs)) {
      tableData.push([category, '', ''])
      for (const course of courses as any[]) {
        tableData.push([`  ${course.courseName}`, course.cutoffScore.toString(), ''])
      }
      tableData.push(['', '', ''])
    }

    // @ts-ignore - jspdf-autotable
    doc.autoTable({
      startY: 75,
      head: [['Course Name', 'Cutoff Score', '']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [41, 128, 185], textColor: 255 },
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: {
        0: { cellWidth: 120 },
        1: { cellWidth: 40, halign: 'center' },
      },
    })

    doc.save(`${schoolName}_cutoffs_${yearText}.pdf`)
  }

  const handleDownloadExcel = () => {
    if (!results) return

    const schoolName = results.school?.name || 'School'
    const yearText = results.availableYears?.find((y: any) => y.id === selectedYearId)?.year || 'All Years'

    const excelData: any[] = []
    for (const [category, courses] of Object.entries(results.cutoffs)) {
      excelData.push({ Category: category, Course: '', CutoffScore: '' })
      for (const course of courses as any[]) {
        excelData.push({ Category: '', Course: course.courseName, CutoffScore: course.cutoffScore })
      }
      excelData.push({ Category: '', Course: '', CutoffScore: '' })
    }

    const ws = XLSX.utils.json_to_sheet(excelData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Cutoffs')
    XLSX.writeFile(wb, `${schoolName}_cutoffs_${yearText}.xlsx`)
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">School Cutoff Marks</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View and download departmental cutoff marks for Nigerian universities and polytechnics
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Select School *</Label>
              <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                <SelectTrigger>
                  <SelectValue placeholder={schoolsLoading ? "Loading schools..." : "Choose a school"} />
                </SelectTrigger>
                <SelectContent>
                  {schools?.items.map(school => (
                    <SelectItem key={school.id} value={school.id}>{school.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Admission Year</Label>
              <Select value={selectedYearId} onValueChange={setSelectedYearId}>
                <SelectTrigger>
                  <SelectValue placeholder={activeYear ? `${activeYear.year}/${activeYear.year + 1}` : "All Years"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Years</SelectItem>
                  {years?.map(year => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.year}/{year.year + 1} {year.isActive && '(Current)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Search Course</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search by course name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && fetchCutoffs()}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-1 space-y-2">
                <Label>Min Score</Label>
                <Input
                  type="number"
                  placeholder="Min"
                  value={minScore}
                  onChange={(e) => setMinScore(e.target.value)}
                />
              </div>
              <div className="flex-1 space-y-2">
                <Label>Max Score</Label>
                <Input
                  type="number"
                  placeholder="Max"
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button onClick={fetchCutoffs} disabled={!selectedSchoolId || loading}>
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : results ? (
        <>
          {/* School Info & Summary */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <School className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">{results.school?.name}</h2>
                    <p className="text-sm text-muted-foreground">
                      {results.school?.category} · {results.school?.ownership}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleDownloadPDF}>
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </Button>
                  <Button variant="outline" onClick={handleDownloadExcel}>
                    <Download className="h-4 w-4 mr-2" />
                    Download Excel
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-4 border-t">
                <div className="text-center">
                  <p className="text-2xl font-bold">{results.summary.totalCourses}</p>
                  <p className="text-xs text-muted-foreground">Total Courses</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{results.summary.averageCutoff.toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">Average Cutoff</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    <p className="text-2xl font-bold">{results.summary.highestCutoff}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Highest Cutoff</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <TrendingDown className="h-4 w-4 text-red-500" />
                    <p className="text-2xl font-bold">{results.summary.lowestCutoff}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Lowest Cutoff</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Cutoffs by Category */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Departmental Cutoffs by Category</h2>
              <Badge variant="outline">Last updated: {new Date(results.lastUpdated).toLocaleDateString()}</Badge>
            </div>

            {Object.entries(results.cutoffs).map(([category, courses]: [string, any]) => (
              <Card key={category}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    {category}
                  </CardTitle>
                  <CardDescription>{courses.length} courses found</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2 px-3 font-medium text-sm">Course Name</th>
                          <th className="text-center py-2 px-3 font-medium text-sm w-32">Cutoff Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courses.map((course: any) => (
                          <tr key={course.id} className="border-b last:border-0 hover:bg-muted/30">
                            <td className="py-2 px-3 text-sm">{course.courseName}</td>
                            <td className="text-center py-2 px-3">
                              <Badge variant={course.cutoffScore >= 250 ? 'default' : 'secondary'}>
                                {course.cutoffScore}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      ) : selectedSchoolId ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No cutoff data available for this school</p>
            <p className="text-sm text-muted-foreground mt-1">
              Try selecting a different admission year or adjust your filters
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <School className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-muted-foreground">Select a school to view cutoff marks</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}