'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, RotateCcw, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/use-toast'
import { pastQuestionsService } from '@/lib/services/past-questions.service'
import { PastQuestion, PastQuestionStatus } from '@/types/past-question'

export default function PastQuestionsReviewPage() {
  const { toast } = useToast()
  const [items, setItems] = useState<PastQuestion[]>([])
  const [search, setSearch] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await pastQuestionsService.listForReview({
        status: 'PENDING_REVIEW',
        search,
        limit: 50,
      })
      setItems(result.items)
    } finally {
      setLoading(false)
    }
  }, [search])

  useEffect(() => {
    const timer = window.setTimeout(load, 250)
    return () => window.clearTimeout(timer)
  }, [load])

  const review = async (item: PastQuestion, status: PastQuestionStatus) => {
    try {
      await pastQuestionsService.review(item.id, status, notes[item.id])
      toast({ title: status === 'APPROVED' ? 'Past question published' : 'Review saved' })
      setItems((current) => current.filter((candidate) => candidate.id !== item.id))
    } catch (error: any) {
      toast({
        title: 'Review failed',
        description: error?.response?.data?.message || error.message,
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="container mx-auto space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Past Questions Review</h1>
        <p className="text-muted-foreground">
          Approve only readable, correctly categorized and permitted materials.
        </p>
      </div>
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search title, institution or course code"
        className="max-w-xl"
      />
      {loading ? (
        <p>Loading review queue…</p>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">There are no pending submissions.</CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>
                      {item.courseCode}: {item.courseTitle}
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.institution} · {item.department || 'Department not supplied'} ·{' '}
                      {item.examinationYear}
                    </p>
                  </div>
                  <Badge>{item.status.replaceAll('_', ' ')}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p>{item.description || 'No description supplied.'}</p>
                <p className="text-sm">
                  File: <span className="font-medium">{item.filename}</span> (
                  {item.questionFileSize}) · Submitted by {item.uploadedBy}
                </p>
                <Textarea
                  value={notes[item.id] || ''}
                  onChange={(event) =>
                    setNotes((current) => ({ ...current, [item.id]: event.target.value }))
                  }
                  placeholder="Required when requesting correction or rejecting"
                />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => review(item, 'APPROVED')}>
                    <Check className="mr-2 h-4 w-4" />
                    Approve and publish
                  </Button>
                  <Button variant="outline" onClick={() => review(item, 'NEEDS_CORRECTION')}>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Request correction
                  </Button>
                  <Button variant="destructive" onClick={() => review(item, 'REJECTED')}>
                    <X className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
