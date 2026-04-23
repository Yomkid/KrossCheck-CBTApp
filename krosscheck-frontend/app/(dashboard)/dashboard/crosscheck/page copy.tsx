// app/dashboard/crosscheck/page.tsx

import Link from 'next/link'
import { ArrowRight, CheckCircle2, Target, TrendingUp, GraduationCap, Users, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const STEPS = [
  {
    icon: <GraduationCap className="h-5 w-5 text-blue-600" />,
    color: 'bg-blue-100 dark:bg-blue-900/30',
    title: "O'Level Check",
    desc: 'Verifies your subject grades meet course requirements',
  },
  {
    icon: <Target className="h-5 w-5 text-purple-600" />,
    color: 'bg-purple-100 dark:bg-purple-900/30',
    title: 'JAMB Subjects',
    desc: 'Confirms your subject combination matches the course',
  },
  {
    icon: <TrendingUp className="h-5 w-5 text-emerald-600" />,
    color: 'bg-emerald-100 dark:bg-emerald-900/30',
    title: 'Cutoff Score',
    desc: 'Compares your JAMB score against school and course cutoffs',
  },
]

const STATS = [
  { value: '200+', label: 'Universities covered' },
  { value: '500+', label: 'Courses configured' },
  { value: '10k+', label: 'Checks performed' },
]

export default function CrosscheckLandingPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="px-4 pt-16 pb-20 text-center max-w-3xl mx-auto">
        <Badge variant="secondary" className="mb-6 text-xs font-medium px-3 py-1">
          Powered by KrossCheck
        </Badge>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight mb-4">
          Know if you qualify{' '}
          <span className="text-primary">before you apply</span>
        </h1>

        <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-8">
          CrossCheck verifies your O'Level grades, JAMB subject combination, and
          score against real university cutoffs — in seconds.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button size="lg" asChild className="w-full sm:w-auto">
            <Link href="/dashboard/crosscheck/check">
              Start Eligibility Check
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
            <Link href="/dashboard/crosscheck/history">
              View My History
            </Link>
          </Button>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 py-16 max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold mb-2">Three gates. One result.</h2>
          <p className="text-muted-foreground text-sm">
            Every check runs through the same three verification steps used by JAMB and universities.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {STEPS.map((step, i) => (
            <div key={i} className="relative">
              {/* connector line */}
              {i < STEPS.length - 1 && (
                <div className="hidden sm:block absolute top-7 left-[calc(50%+2rem)] w-full h-px border-t-2 border-dashed border-muted-foreground/20 z-0" />
              )}
              <div className="flex flex-col items-center text-center gap-3 relative z-10">
                <div className={`p-3.5 rounded-2xl ${step.color}`}>
                  {step.icon}
                </div>
                <div>
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <span className="text-xs font-bold text-muted-foreground">STEP {i + 1}</span>
                  </div>
                  <p className="font-semibold text-sm">{step.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{step.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="px-4 py-12 bg-muted/40 border-y">
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-6 text-center">
          {STATS.map((s, i) => (
            <div key={i}>
              <p className="text-3xl font-bold tabular-nums">{s.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-4 py-16 max-w-4xl mx-auto">
        <div className="grid sm:grid-cols-2 gap-4">
          {[
            {
              icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
              title: 'Accurate & Up-to-date',
              desc: 'Cutoffs and requirements updated each admission cycle.',
            },
            {
              icon: <Shield className="h-5 w-5 text-blue-500" />,
              title: 'School-specific Checks',
              desc: 'Checks against your chosen university\'s actual cutoff, not just general scores.',
            },
            {
              icon: <Users className="h-5 w-5 text-purple-500" />,
              title: 'Multiple Profiles',
              desc: 'Save different academic profiles and check eligibility for multiple courses.',
            },
            {
              icon: <GraduationCap className="h-5 w-5 text-orange-500" />,
              title: 'Full Breakdown',
              desc: 'See exactly which requirement failed and why, not just pass or fail.',
            },
          ].map((f, i) => (
            <div key={i} className="flex gap-4 p-5 rounded-xl border bg-card hover:shadow-sm transition-shadow">
              <div className="shrink-0 mt-0.5">{f.icon}</div>
              <div>
                <p className="font-semibold text-sm">{f.title}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-16 text-center max-w-xl mx-auto">
        <h2 className="text-2xl font-bold mb-3">Ready to check your eligibility?</h2>
        <p className="text-muted-foreground text-sm mb-6">
          It takes less than 2 minutes. No account required for a quick check.
        </p>
        <Button size="lg" asChild>
          <Link href="/dashboard/crosscheck/check">
            Get Started <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </Button>
      </section>
    </div>
  )
}