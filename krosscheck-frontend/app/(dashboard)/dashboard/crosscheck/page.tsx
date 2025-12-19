'use client'

import { Plus, ChevronRight } from 'lucide-react'
import Link from 'next/link'

const dummyProfiles = [
  {
    id: 1,
    fullName: 'John Doe',
    jambScore: 245,
    jambYear: 2024,
    olevelCount: 8,
    jambSubjectCount: 4,
  },
  {
    id: 2,
    fullName: 'My Sister',
    jambScore: 198,
    jambYear: 2023,
    olevelCount: 7,
    jambSubjectCount: 4,
  },
]

export default function CrosscheckPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">CrossCheck</h1>
          <p className="text-sm text-muted-foreground">
            Check admission eligibility for any student
          </p>
        </div>

        <Link
          href="/crosscheck/new"
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
        >
          <Plus size={16} />
          New
        </Link>
      </div>

      {/* Profiles */}
      <div className="space-y-4">
        {dummyProfiles.map(profile => (
          <div
            key={profile.id}
            className="rounded-xl border p-4 hover:shadow-sm transition"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-medium">
                  {profile.fullName || 'Unnamed Profile'}
                </h2>

                <p className="text-sm text-muted-foreground mt-1">
                  JAMB {profile.jambYear} • Score {profile.jambScore}
                </p>

                <div className="flex gap-4 mt-3 text-xs text-muted-foreground">
                  <span>{profile.olevelCount} O’Level subjects</span>
                  <span>{profile.jambSubjectCount} JAMB subjects</span>
                </div>
              </div>

              <Link
                href={`/crosscheck/${profile.id}`}
                className="inline-flex items-center gap-1 text-sm font-medium"
              >
                Continue
                <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        ))}

        {/* Empty State */}
        {dummyProfiles.length === 0 && (
          <div className="text-center py-12 border rounded-xl">
            <p className="text-sm text-muted-foreground">
              No academic profiles yet
            </p>

            <Link
              href="/crosscheck/new"
              className="inline-block mt-4 text-sm font-medium underline"
            >
              Create one now
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
