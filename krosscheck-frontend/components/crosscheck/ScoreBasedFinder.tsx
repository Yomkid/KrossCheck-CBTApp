// components/crosscheck/ScoreBasedFinder.tsx
'use client'

import { useState } from 'react'
import { useSchools, useAdmissionYears } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/system/card'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/system/select'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Search, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'

export default function ScoreBasedFinder() {
  const [jambScore, setJambScore] = useState('')
  const [selectedSchoolId, setSelectedSchoolId] = useState('')
  const [selectedYearId, setSelectedYearId] = useState('')
  const [results, setResults] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(false)

  const { data: schools } = useSchools({ limit: 100 })
  const { data: years } = useAdmissionYears()
  const activeYear = years?.find(y => y.isActive)

  async function handleSearch() {
    if (!jambScore) {
      toast.error('Please enter your JAMB score')
      return
    }

    const score = parseInt(jambScore)
    if (isNaN(score) || score < 0 || score > 400) {
      toast.error('Please enter a valid JAMB score (0-400)')
      return
    }

    if (!selectedYearId && activeYear) {
      setSelectedYearId(activeYear.id)
    }

    setLoading(true)
    try {
      const results = await crosscheckService.scoreBased.search({
        jambScore: score,
        schoolId: selectedSchoolId || undefined,
        admissionYearId: selectedYearId || activeYear?.id || '',
      })
      setResults(results)
      
      if (results.length === 0) {
        toast.info('No courses found matching your score')
      } else {
        toast.success(`Found ${results.reduce((acc, r) => acc + r.courses.length, 0)} courses`)
      }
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
          <CardTitle>Find Courses by JAMB Score</CardTitle>
          <CardDescription>
            Enter your JAMB score to see which courses you qualify for
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>JAMB Score *</Label>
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
            {loading ? <TrendingUp className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
            Find Courses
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
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {results && results.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Results</h2>
          {results.map((group, idx) => (
            <Card key={idx}>
              <CardHeader>
                <CardTitle className="text-lg">
                  {group.schoolName || group.category}
                </CardTitle>
                <CardDescription>
                  {group.courses.length} course{group.courses.length !== 1 ? 's' : ''} found
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {group.courses.map((course: any) => (
                    <Badge key={course.id} variant="secondary" className="text-sm">
                      {course.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {results && results.length === 0 && !loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-muted-foreground">No courses found matching your score</p>
            <p className="text-sm text-muted-foreground mt-1">
              Try a lower score or select a different school
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}