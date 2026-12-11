'use client'



import { IBM_Plex_Serif, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
// /src/app/organizations/page.tsx

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ClipboardCheck,
  BookOpenCheck,
  GraduationCap,
  Wallet,
  Check,
  ChevronDown,
  ArrowRight,
  Loader2,
} from 'lucide-react'
import {
  subscriptionService,
  getEntitlementValue,
  type Plan,
} from '@/lib/services/subscriptions'

const plexSerif = IBM_Plex_Serif({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
})
const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
})
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
})

// ─────────────────────────────────────────────────────────────
// Scroll-reveal, reduced-motion aware
// ─────────────────────────────────────────────────────────────

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setInView(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return { ref, inView }
}

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const { ref, inView } = useInView<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={`${className} transition-all duration-700 ease-out ${
        inView ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      }`}
      style={{ transitionDelay: inView ? `${delay}ms` : '0ms' }}
    >
      {children}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Ledger row — the signature element
// ─────────────────────────────────────────────────────────────

const LEDGER_ROWS = [
  { org: 'Bright Path Academy', modules: 'CBT · Academic Records', seats: '340 / 500' },
  { org: 'Horizon Comprehensive College', modules: 'CBT · Academic Records · eLearning', seats: '1,204' },
  { org: 'Falcon Technical Institute', modules: 'CBT', seats: '48 / 50' },
]

function LedgerRow({ row, delay }: { row: (typeof LEDGER_ROWS)[number]; delay: number }) {
  const { ref, inView } = useInView<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-[#D8DCD3] px-4 py-3 last:border-b-0 sm:gap-6"
    >
      <div
        className={`min-w-0 transition-all duration-500 ease-out ${
          inView ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0'
        }`}
        style={{ transitionDelay: inView ? `${delay}ms` : '0ms' }}
      >
        <p className="truncate font-[family-name:var(--font-body)] text-[13px] font-medium text-[#12182B]">
          {row.org}
        </p>
        <p className="truncate text-[11px] text-[#4B5568]">{row.modules}</p>
      </div>
      <span className="hidden font-[family-name:var(--font-mono)] text-[12px] text-[#4B5568] sm:block">
        {row.seats}
      </span>
      <span
        className={`ledger-stamp inline-flex items-center gap-1 rounded-full border-2 border-[#B8862F] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#B8862F] ${
          inView ? 'stamp-in' : 'opacity-0'
        }`}
        style={{ animationDelay: inView ? `${delay + 150}ms` : '0ms' }}
      >
        <Check className="h-3 w-3" strokeWidth={3} />
        Active
      </span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// FAQ accordion
// ─────────────────────────────────────────────────────────────

const FAQ_ITEMS = [
  {
    q: 'What happens if we outgrow our plan?',
    a: 'You can upgrade at any time — your existing students, staff, and records carry over exactly as they are. Growth simply raises your seat and module limits going forward.',
  },
  {
    q: "Can we start small and add modules later?",
    a: 'Yes. Start on the tier that fits your school today. When you\'re ready for Academic Records or eLearning, upgrade to a plan that includes them — nothing about your CBT setup changes.',
  },
  {
    q: 'What happens if a payment is missed?',
    a: 'Everyone who already has access keeps it. What pauses is growth — adding new students or staff beyond your plan waits until the subscription is renewed. Nothing is deleted.',
  },
  {
    q: 'Is payment secure?',
    a: 'Payments are processed through Paystack. We never store your card details — every invoice comes with a receipt you can keep for your records.',
  },
]

function FaqItem({ item, isOpen, onToggle }: { item: (typeof FAQ_ITEMS)[number]; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-[#D8DCD3]">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 py-5 text-left"
      >
        <span className="font-[family-name:var(--font-display)] text-[16px] font-medium text-[#12182B]">
          {item.q}
        </span>
        <ChevronDown
          className={`h-4 w-4 flex-shrink-0 text-[#4B5568] transition-transform duration-300 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-out ${
          isOpen ? 'max-h-40 pb-5' : 'max-h-0'
        }`}
      >
        <p className="max-w-xl text-[14px] leading-6 text-[#4B5568]">{item.a}</p>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Module grid data
// ─────────────────────────────────────────────────────────────

const MODULES = [
  {
    icon: ClipboardCheck,
    title: 'CBT Exams',
    body: 'Run computer-based exams with the same rigor as a JAMB or WAEC hall — timed, simulated, and graded automatically.',
    tier: 'Every plan',
  },
  {
    icon: BookOpenCheck,
    title: 'Academic Records',
    body: "Enter scores, generate report cards, and hold a student's full academic history, term by term.",
    tier: 'Growth & up',
  },
  {
    icon: GraduationCap,
    title: 'eLearning',
    body: 'Publish courses, run live sessions, and keep lessons open for students between terms.',
    tier: 'Enterprise',
  },
  {
    icon: Wallet,
    title: 'Wallet & Payments',
    body: 'One wallet for the institution — fund it once, spend it across every module you use.',
    tier: 'Every plan',
  },
]

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────

export default function OrganizationsLandingPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [plansError, setPlansError] = useState<string | null>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  useEffect(() => {
    subscriptionService
      .getPlansByProduct('PLATFORM_ORG')
      .then((data) => setPlans(data.sort((a, b) => Number(a.price) - Number(b.price))))
      .catch((err) => setPlansError(err.response?.data?.message || 'Plans are temporarily unavailable'))
      .finally(() => setPlansLoading(false))
  }, [])

  return (
    <div
      className={`${plexSerif.variable} ${plexSans.variable} ${plexMono.variable} bg-[#F2F4F1] font-[family-name:var(--font-body)] text-[#12182B]`}
    >
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-[#D8DCD3]/70 bg-[#F2F4F1]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-baseline gap-2">
            <span className="font-[family-name:var(--font-display)] text-lg font-semibold">KrossCheck</span>
            <span className="hidden text-[11px] uppercase tracking-wide text-[#4B5568] sm:inline">
              for Organizations
            </span>
          </div>
          <nav className="hidden items-center gap-7 text-[13px] font-medium text-[#4B5568] md:flex">
            <a href="#modules" className="hover:text-[#12182B]">Modules</a>
            <a href="#how-it-works" className="hover:text-[#12182B]">How it works</a>
            <a href="#plans" className="hover:text-[#12182B]">Plans</a>
            <a href="#faq" className="hover:text-[#12182B]">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-[13px] font-medium text-[#4B5568] hover:text-[#12182B] sm:inline">
              Sign in
            </Link>
            <Link
              href="/organizations/register"
              className="rounded-md bg-[#12182B] px-3.5 py-2 text-[13px] font-medium text-[#F2F4F1] transition-colors hover:bg-[#1F2740]"
            >
              Register your organization
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent, transparent 34px, #D8DCD3 35px)',
          }}
        />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 py-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-24">
          <Reveal>
            <span className="inline-block rounded-full border border-[#B8862F]/40 bg-[#B8862F]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#B8862F]">
              For schools & organizations
            </span>
            <h1 className="mt-5 font-[family-name:var(--font-display)] text-[40px] font-semibold leading-[1.08] tracking-tight sm:text-[52px]">
              Every school
              <br />
              operation, one register.
            </h1>
            <p className="mt-5 max-w-md text-[16px] leading-7 text-[#4B5568]">
              KrossCheck brings CBT exams, academic records, eLearning, and payments into a
              single ledger your whole institution can trust.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/organizations/register"
                className="group inline-flex items-center gap-2 rounded-md bg-[#12182B] px-5 py-3 text-[14px] font-medium text-[#F2F4F1] transition-colors hover:bg-[#1F2740]"
              >
                Register your organization
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#plans"
                className="inline-flex items-center rounded-md border border-[#D8DCD3] bg-white px-5 py-3 text-[14px] font-medium text-[#12182B] transition-colors hover:border-[#B8862F]/50"
              >
                View plans
              </a>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#4B5568]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#0F5C52]" strokeWidth={3} /> Pay securely via Paystack
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#0F5C52]" strokeWidth={3} /> Upgrade anytime
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#0F5C52]" strokeWidth={3} /> One wallet, every module
              </span>
            </div>
          </Reveal>

          <Reveal delay={150}>
            <div className="rounded-xl border border-[#D8DCD3] bg-white shadow-[0_1px_0_#D8DCD3,0_12px_32px_-16px_rgba(18,24,43,0.25)]">
              <div className="flex items-center justify-between border-b border-[#D8DCD3] px-4 py-3">
                <span className="font-[family-name:var(--font-display)] text-[13px] font-semibold">
                  Enrollment Register
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-[#4B5568]">
                  Live
                </span>
              </div>
              {LEDGER_ROWS.map((row, i) => (
                <LedgerRow key={row.org} row={row} delay={i * 180} />
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Modules ────────────────────────────────────────── */}
      <section id="modules" className="border-t border-[#D8DCD3] bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Reveal className="max-w-lg">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B8862F]">
              One ledger, every operation
            </span>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-[30px] font-semibold leading-tight">
              Everything your institution runs, under one roof.
            </h2>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {MODULES.map((mod, i) => (
              <Reveal key={mod.title} delay={i * 100}>
                <div className="h-full rounded-xl border border-[#D8DCD3] p-6">
                  <div className="flex items-start justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#12182B]/5">
                      <mod.icon className="h-5 w-5 text-[#0F5C52]" strokeWidth={1.75} />
                    </span>
                    <span className="rounded-full border border-[#D8DCD3] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-[#4B5568]">
                      {mod.tier}
                    </span>
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-[18px] font-semibold">
                    {mod.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-6 text-[#4B5568]">{mod.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={200}>
            <p className="mt-6 text-[12px] text-[#4B5568]">
              Individual staff and students can also access ProjectHub, our project marketplace,
              independent of your organization's plan.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────── */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-20">
        <Reveal className="max-w-lg">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B8862F]">
            Getting started
          </span>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-[30px] font-semibold leading-tight">
            Four entries, and you're enrolling students.
          </h2>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-0 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { n: '01', t: 'Register', d: 'Tell us your organization\'s name and details.' },
            { n: '02', t: 'Choose a plan', d: 'Pick the seats, sectors, and modules you need.' },
            { n: '03', t: 'Pay & activate', d: 'Secure checkout via Paystack, instant activation.' },
            { n: '04', t: 'Start enrolling', d: 'Add staff, add students, open your first sector.' },
          ].map((step, i) => (
            <Reveal key={step.n} delay={i * 120}>
              <div className="border-t-2 border-[#12182B] px-1 py-5 pr-6">
                <span className="font-[family-name:var(--font-mono)] text-[13px] text-[#B8862F]">
                  Entry {step.n}
                </span>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-[17px] font-semibold">
                  {step.t}
                </h3>
                <p className="mt-1.5 text-[13px] leading-6 text-[#4B5568]">{step.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Plans ──────────────────────────────────────────── */}
      <section id="plans" className="border-t border-[#D8DCD3] bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Reveal className="max-w-lg">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B8862F]">
              Plans
            </span>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-[30px] font-semibold leading-tight">
              Priced for where your institution is today.
            </h2>
          </Reveal>

          {plansLoading ? (
            <div className="mt-12 flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-[#4B5568]" />
            </div>
          ) : plansError ? (
            <p className="mt-8 text-[14px] text-[#4B5568]">{plansError}</p>
          ) : (
            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-3">
              {plans.map((plan, i) => {
                const maxStudents = getEntitlementValue<number | null>(plan, 'maxStudents', 0)
                const maxStaff = getEntitlementValue<number | null>(plan, 'maxStaff', 0)
                const maxSectors = getEntitlementValue<number | null>(plan, 'maxSectors', 0)
                const moduleAcademicRecords = getEntitlementValue(plan, 'moduleAcademicRecords', false)
                const moduleElearning = getEntitlementValue(plan, 'moduleElearning', false)
                const isFeatured = i === 1

                return (
                  <Reveal key={plan.id} delay={i * 120}>
                    <div
                      className={`relative flex h-full flex-col rounded-xl border p-6 ${
                        isFeatured ? 'border-[#12182B]' : 'border-[#D8DCD3]'
                      }`}
                    >
                      <span
                        className="absolute -right-2 -top-2 flex h-14 w-14 rotate-[-10deg] items-center justify-center rounded-full border-2 border-[#B8862F] bg-white text-center font-[family-name:var(--font-mono)] text-[9px] font-semibold uppercase leading-tight text-[#B8862F]"
                      >
                        {plan.code.replace('ORG_', '')}
                      </span>

                      <h3 className="font-[family-name:var(--font-display)] text-[18px] font-semibold">
                        {plan.name}
                      </h3>
                      <p className="mt-2 font-[family-name:var(--font-mono)] text-[26px] font-semibold">
                        ₦{plan.price.toLocaleString()}
                        <span className="text-[12px] font-normal text-[#4B5568]"> /month</span>
                      </p>

                      <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#4B5568]">
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 flex-shrink-0 text-[#0F5C52]" strokeWidth={3} />
                          {maxStudents === null ? 'Unlimited' : maxStudents.toLocaleString()} students
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 flex-shrink-0 text-[#0F5C52]" strokeWidth={3} />
                          {maxStaff === null ? 'Unlimited' : maxStaff} staff
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 flex-shrink-0 text-[#0F5C52]" strokeWidth={3} />
                          {maxSectors === null ? 'Unlimited' : maxSectors} exam sectors
                        </li>
                        {moduleAcademicRecords && (
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 flex-shrink-0 text-[#0F5C52]" strokeWidth={3} />
                            Academic Records module
                          </li>
                        )}
                        {moduleElearning && (
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 flex-shrink-0 text-[#0F5C52]" strokeWidth={3} />
                            eLearning module
                          </li>
                        )}
                      </ul>

                      <Link
                        href="/organizations/register"
                        className={`mt-6 inline-flex items-center justify-center rounded-md px-4 py-2.5 text-[13px] font-medium transition-colors ${
                          isFeatured
                            ? 'bg-[#12182B] text-[#F2F4F1] hover:bg-[#1F2740]'
                            : 'border border-[#D8DCD3] text-[#12182B] hover:border-[#B8862F]/50'
                        }`}
                      >
                        Get started
                      </Link>
                    </div>
                  </Reveal>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────── */}
      <section id="faq" className="mx-auto max-w-3xl px-5 py-20">
        <Reveal>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B8862F]">
            Questions
          </span>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-[30px] font-semibold leading-tight">
            Before you register
          </h2>
        </Reveal>

        <Reveal delay={100} className="mt-10">
          <div>
            {FAQ_ITEMS.map((item, i) => (
              <FaqItem
                key={item.q}
                item={item}
                isOpen={openFaq === i}
                onToggle={() => setOpenFaq(openFaq === i ? null : i)}
              />
            ))}
          </div>
        </Reveal>
      </section>

      {/* ── Final CTA ──────────────────────────────────────── */}
      <section className="bg-[#12182B]">
        <div className="mx-auto max-w-6xl px-5 py-20 text-center">
          <Reveal>
            <h2 className="font-[family-name:var(--font-display)] text-[32px] font-semibold text-[#F2F4F1] sm:text-[38px]">
              Ready to bring your institution online?
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-[#F2F4F1]/70">
              Register today, choose your plan, and start enrolling students within minutes.
            </p>
            <Link
              href="/organizations/register"
              className="mt-8 inline-flex items-center gap-2 rounded-md bg-[#B8862F] px-6 py-3.5 text-[14px] font-semibold text-[#12182B] transition-colors hover:bg-[#CB9A3E]"
            >
              Register your organization
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="border-t border-[#D8DCD3] bg-[#F2F4F1]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-[12px] text-[#4B5568] sm:flex-row">
          <span>© {new Date().getFullYear()} KrossCheck. All rights reserved.</span>
          <div className="flex gap-5">
            <Link href="/login" className="hover:text-[#12182B]">Sign in</Link>
            <a href="#plans" className="hover:text-[#12182B]">Plans</a>
            <a href="#faq" className="hover:text-[#12182B]">FAQ</a>
          </div>
        </div>
      </footer>

      <style jsx>{`
        .ledger-stamp {
          transform: rotate(-8deg) scale(0.6);
        }
        .stamp-in {
          animation: stampIn 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes stampIn {
          0% {
            transform: rotate(-8deg) scale(0.6);
            opacity: 0;
          }
          60% {
            transform: rotate(-4deg) scale(1.08);
            opacity: 1;
          }
          100% {
            transform: rotate(-6deg) scale(1);
            opacity: 1;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .stamp-in {
            animation: none;
            transform: rotate(-6deg) scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}