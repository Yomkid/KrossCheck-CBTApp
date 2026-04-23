// components/crosscheck/OlevelOnlyFinder.tsx
'use client'

import { useState } from 'react'
import { useSubjects, useAdmissionYears } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, } from '@/components/system/card'
import { Button } from '@/components/system/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/system/select'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/system/switch'
import { Plus, Trash2, Search, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'

interface OlevelSubject {
  subjectId: string
  grade: string
  sitting: number
}

const GRADE_OPTIONS = [
  { value: 1, label: 'A1' }, { value: 2, label: 'B2' }, { value: 3, label: 'B3' },
  { value: 4, label: 'C4' }, { value: 5, label: 'C5' }, { value: 6, label: 'C6' },
  { value: 7, label: 'D7' }, { value: 8, label: 'E8' }, { value: 9, label: 'F9' },
]

export default function OlevelOnlyFinder() {
  const [olevelSubjects, setOlevelSubjects] = useState<OlevelSubject[]>([
    { subjectId: '', grade: '6', sitting: 1 },
    { subjectId: '', grade: '6', sitting: 1 },
    { subjectId: '', grade: '6', sitting: 1 },
    { subjectId: '', grade: '6', sitting: 1 },
    { subjectId: '', grade: '6', sitting: 1 },
  ])
  const [useTwoSittings, setUseTwoSittings] = useState(false)
  const [selectedYearId, setSelectedYearId] = useState('')
  const [results, setResults] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(false)

  const { data: subjects } = useSubjects({ 
  status: 'active', 
  page: 1,      // Add page parameter
  limit: 100 
})
  const { data: years } = useAdmissionYears()
  const activeYear = years?.find(y => y.isActive)

  function addSubject() {
    setOlevelSubjects([...olevelSubjects, { subjectId: '', grade: '6', sitting: 1 }])
  }

  function removeSubject(index: number) {
    if (olevelSubjects.length <= 5) {
      toast.error('Minimum 5 subjects required')
      return
    }
    setOlevelSubjects(olevelSubjects.filter((_, i) => i !== index))
  }

  function updateSubject<T extends keyof OlevelSubject>(index: number, field: T, value: OlevelSubject[T]) {
    const newSubjects = [...olevelSubjects]
    newSubjects[index][field] = value
    setOlevelSubjects(newSubjects)
  }

  async function handleSearch() {
    const validSubjects = olevelSubjects.filter(s => s.subjectId)
    if (validSubjects.length < 5) {
      toast.error(`Please enter at least 5 O'Level subjects. Currently have ${validSubjects.length}`)
      return
    }

    setLoading(true)
    try {
      const results = await crosscheckService.olevelOnly.check({
        olevelResults: validSubjects.map(s => ({
          subjectId: s.subjectId,
          grade: parseInt(s.grade),
          sitting: s.sitting,
        })),
        sittings: useTwoSittings ? 2 : 1,
        admissionYearId: selectedYearId || activeYear?.id || '',
      })
      setResults(results)
      
      const eligibleCount = results.filter(r => r.eligible).length
      toast.success(`Found ${results.length} courses, ${eligibleCount} eligible`)
    } catch (error: any) {
      toast.error(error?.message || 'Failed to search courses')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Find Courses by O'Level Results</CardTitle>
          <CardDescription>
            Enter your O'Level subjects and grades to see which courses you qualify for
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* O'Level Subjects */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>O'Level Subjects (Minimum 5)</Label>
              <Button size="sm" variant="outline" onClick={addSubject}>
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Subject
              </Button>
            </div>
            
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
              {olevelSubjects.map((subject, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <span className="text-xs font-medium text-muted-foreground w-6">{idx + 1}</span>
                  <Select value={subject.subjectId} onValueChange={(v) => updateSubject(idx, 'subjectId', v)}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects?.items.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={subject.grade} onValueChange={(v) => updateSubject(idx, 'grade', v)}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GRADE_OPTIONS.map(g => (
                        <SelectItem key={g.value} value={String(g.value)}>{g.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select 
                    value={String(subject.sitting)} 
                    onValueChange={(v) => updateSubject(idx, 'sitting', parseInt(v))}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1st Sitting</SelectItem>
                      <SelectItem value="2">2nd Sitting</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-red-500 shrink-0"
                    onClick={() => removeSubject(idx)}
                    disabled={olevelSubjects.length <= 5}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            
            <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
              <div>
                <p className="text-sm font-medium">Use Multiple Sittings</p>
                <p className="text-xs text-muted-foreground">Combine best grades from 1st and 2nd sitting</p>
              </div>
              <Switch checked={useTwoSittings} onCheckedChange={setUseTwoSittings} />
            </div>
          </div>

          {/* Admission Year */}
          <div className="space-y-2">
            <Label>Admission Year</Label>
            <Select value={selectedYearId} onValueChange={setSelectedYearId}>
              <SelectTrigger>
                <SelectValue placeholder="Select admission year" />
              </SelectTrigger>
              <SelectContent>
                {years?.map(year => (
                  <SelectItem key={year.id} value={year.id}>
                    {year.year}/{year.year + 1} {year.isActive && '(Current)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleSearch} disabled={loading} className="w-full md:w-auto">
            {loading ? <Search className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
            Find Matching Courses
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-48 mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {results && results.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Results ({results.length} courses)</h2>
          {results.map((result, idx) => (
            <Card key={idx} className={result.eligible ? 'border-emerald-200 bg-emerald-50/20' : 'border-amber-200'}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-lg">{result.course.name}</h3>
                    <p className="text-sm text-muted-foreground">{result.course.category}</p>
                  </div>
                  <Badge variant={result.eligible ? 'default' : 'secondary'}>
                    {result.eligible ? 'Eligible' : 'Not Eligible'}
                  </Badge>
                </div>
                
                {/* O'Level Check Summary */}
                {!result.eligible && result.olevelCheck.fails.length > 0 && (
                  <div className="mb-3 p-3 bg-red-50 rounded-lg">
                    <p className="text-sm font-medium text-red-700 mb-2">Issues to address:</p>
                    <ul className="text-sm text-red-600 space-y-1">
                      {result.olevelCheck.fails.slice(0, 3).map((fail: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <XCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span>{fail}</span>
                        </li>
                      ))}
                      {result.olevelCheck.fails.length > 3 && (
                        <li className="text-muted-foreground">...and {result.olevelCheck.fails.length - 3} more</li>
                      )}
                    </ul>
                  </div>
                )}

                {result.olevelCheck.warnings.length > 0 && (
                  <div className="mb-3 p-3 bg-amber-50 rounded-lg">
                    <p className="text-sm font-medium text-amber-700 mb-2">Warnings:</p>
                    <ul className="text-sm text-amber-600 space-y-1">
                      {result.olevelCheck.warnings.slice(0, 2).map((warning: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span>{warning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Requirements Summary */}
                <div className="text-sm text-muted-foreground">
                  Met {result.olevelCheck.metRequirements} of {result.olevelCheck.totalRequirements} requirements
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {results && results.length === 0 && !loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <XCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-muted-foreground">No courses found matching your O'Level results</p>
            <p className="text-sm text-muted-foreground mt-1">
              Try adding more subjects or check your grades
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}