'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { pastQuestionsService } from '@/lib/services/past-questions.service'
import { PastQuestion } from '@/types/past-question'

const statusLabel: Record<string, string> = {
  PENDING_REVIEW: 'Pending review',
  NEEDS_CORRECTION: 'Needs correction',
  APPROVED: 'Published',
  REJECTED: 'Rejected',
  ARCHIVED: 'Archived',
}

export default function MyPastQuestionSubmissionsPage() {
  const [items, setItems] = useState<PastQuestion[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    pastQuestionsService
      .listMine({ limit: 50 })
      .then((result) => setItems(result.items))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="container mx-auto space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/dashboard/past-questions">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">My past-question submissions</h1>
          <p className="text-muted-foreground">
            Follow the review status of every paper you contribute.
          </p>
        </div>
      </div>
      {loading ? (
        <p>Loading submissions…</p>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <p>You have not submitted any past questions yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-base">
                    {item.courseCode}: {item.courseTitle}
                  </CardTitle>
                  <Badge variant={item.status === 'APPROVED' ? 'default' : 'secondary'}>
                    {statusLabel[item.status]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  {item.institution} · {item.examinationYear}
                </p>
                <p className="text-muted-foreground">
                  Submitted {new Date(item.createdAt).toLocaleDateString()}
                </p>
                {item.reviewNote && (
                  <div className="rounded-lg bg-amber-50 p-3 text-amber-900">
                    <span className="font-medium">Reviewer note: </span>
                    {item.reviewNote}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
