// components/crosscheck/JambOnlyFinder.tsx
'use client'

import { useState } from 'react'
import { useSubjects, useSchools, useAdmissionYears } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/system/select'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Trash2, Search, CheckCircle2, XCircle } from 'lucide-react'
import { toast } from 'sonner'

interface JambSubject {
  subjectId: string
  score: string
}

export default function JambOnlyFinder() {
  const [jambSubjects, setJambSubjects] = useState<JambSubject[]>([
    { subjectId: '', score: '' },
    { subjectId: '', score: '' },
    { subjectId: '', score: '' },
    { subjectId: '', score: '' },
  ])
  const [jambScore, setJambScore] = useState('')
  const [selectedSchoolId, setSelectedSchoolId] = useState('')
  const [selectedYearId, setSelectedYearId] = useState('')
  const [results, setResults] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(false)

  const { data: subjects } = useSubjects({ 
  status: 'active', 
  page: 1,      // Add page parameter
  limit: 100 
})
  const { data: schools } = useSchools({ limit: 100 })
  const { data: years } = useAdmissionYears()
  const activeYear = years?.find(y => y.isActive)

  function updateSubject(index: number, field: keyof JambSubject, value: string) {
    const newSubjects = [...jambSubjects]
    newSubjects[index][field] = value
    setJambSubjects(newSubjects)
  }

  async function handleSearch() {
    const validSubjects = jambSubjects.filter(s => s.subjectId)
    if (validSubjects.length !== 4) {
      toast.error('Please select exactly 4 JAMB subjects')
      return
    }

    setLoading(true)
    try {
      const results = await crosscheckService.jambOnly.check({
        jambSubjects: validSubjects.map(s => ({
          subjectId: s.subjectId,
          score: s.score ? parseInt(s.score) : undefined,
        })),
        jambScore: jambScore ? parseInt(jambScore) : undefined,
        schoolId: selectedSchoolId || undefined,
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
          <CardTitle>Find Courses by JAMB Subjects</CardTitle>
          <CardDescription>
            Enter your 4 JAMB subjects to see which courses accept your combination
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* JAMB Subjects */}
          <div className="space-y-3">
            <Label>JAMB Subjects (4 required)</Label>
            {jambSubjects.map((subject, idx) => (
              <div key={idx} className="flex gap-3">
                <Select value={subject.subjectId} onValueChange={(v) => updateSubject(idx, 'subjectId', v)}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder={`Subject ${idx + 1}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects?.items.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Score (optional)"
                  className="w-28"
                  value={subject.score}
                  onChange={(e) => updateSubject(idx, 'score', e.target.value)}
                />
              </div>
            ))}
          </div>

          {/* Optional Score */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>JAMB Score (Optional)</Label>
              <Input
                type="number"
                min={0}
                max={400}
                placeholder="e.g. 250"
                value={jambScore}
                onChange={(e) => setJambScore(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>School (Optional)</Label>
              <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                <SelectTrigger>
                  <SelectValue placeholder="All Schools" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Schools</SelectItem>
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
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {years?.map(year => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.year}/{year.year + 1} {year.isActive && '(Active)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
                
                {/* Subject Match */}
                <div className="mb-3">
                  <p className="text-sm font-medium mb-1">JAMB Subjects:</p>
                  <div className="flex flex-wrap gap-2">
                    {result.jambMatch.matchedSubjects.map((id: string) => {
                      const subject = subjects?.items.find(s => s.id === id)
                      return <Badge key={id} variant="outline" className="bg-green-50">{subject?.name} ✓</Badge>
                    })}
                    {result.jambMatch.missingSubjects.map((id: string) => {
                      const subject = subjects?.items.find(s => s.id === id)
                      return <Badge key={id} variant="outline" className="bg-red-50 text-red-600">{subject?.name} ✗</Badge>
                    })}
                  </div>
                </div>

                {/* Cutoff */}
                {result.cutoff.hasScore && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Cutoff: </span>
                    <span className={result.cutoff.passed ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                      {result.cutoff.required || 'Not set'}
                    </span>
                    {!result.cutoff.passed && (
                      <span className="text-muted-foreground ml-2">
                        (Your score: {jambScore})
                      </span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {results && results.length === 0 && !loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <XCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-muted-foreground">No courses found matching your JAMB combination</p>
            <p className="text-sm text-muted-foreground mt-1">
              Try a different subject combination or check your subjects
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}