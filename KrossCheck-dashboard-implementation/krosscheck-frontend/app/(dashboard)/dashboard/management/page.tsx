'use client'

import Link from 'next/link'
import {
  Users,
  Settings,
  GraduationCap,
  ClipboardList,
  BookOpen,
  Wallet,
  UserCog,
  ShieldCheck,
  ArrowRight,
  Building2,
  MessageSquare,
  FileCheck,
  BriefcaseBusiness,
  FileBarChart,
  ReceiptText,
  FileQuestion,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

const managementCards = [
  {
    key: 'users',
    title: 'Users and Members',
    description: 'Manage members and their organization access.',
    href: '/dashboard/users',
    icon: Users,
  },
  {
    key: 'organizationSettings',
    title: 'Organization Settings',
    description: 'Manage organization configuration, roles and permissions.',
    href: '/dashboard/settings',
    icon: Settings,
  },
  {
    key: 'academic',
    title: 'Academic Management',
    description: 'Manage academic sectors and learning structure.',
    href: '/dashboard/exam-base',
    icon: GraduationCap,
  },
  {
    key: 'exams',
    title: 'Examinations',
    description: 'Create, manage and review examinations.',
    href: '/dashboard/exams',
    icon: ClipboardList,
  },
  {
    key: 'questions',
    title: 'Question Bank',
    description: 'Create, maintain and review examination questions.',
    href: '/dashboard/questions',
    icon: FileQuestion,
  },
  {
    key: 'courses',
    title: 'Courses',
    description: 'Manage courses and course content.',
    href: '/dashboard/courses',
    icon: BookOpen,
  },
  {
    key: 'finance',
    title: 'Finance and Transactions',
    description: 'Review available organization financial records.',
    href: '/dashboard/transactions',
    icon: Wallet,
  },
  {
    key: 'subscriptions',
    title: 'Subscriptions and Billing',
    description: 'Review plans, subscriptions and billing records.',
    href: '/dashboard/billing/subscriptions',
    icon: ReceiptText,
  },
  {
    key: 'agents',
    title: 'Agent Management',
    description: 'Manage agent operations and administration.',
    href: '/dashboard/agent/admin',
    icon: UserCog,
  },
  {
    key: 'organizations',
    title: 'Platform Organizations',
    description: 'Review and administer organizations across KrossCheck.',
    href: '/dashboard/organizations',
    icon: Building2,
  },
  {
    key: 'crosscheck',
    title: 'CrossCheck Administration',
    description: 'Manage platform-level CrossCheck operations.',
    href: '/dashboard/crosscheck/admin',
    icon: ShieldCheck,
  },
  {
    key: 'projecthub',
    title: 'ProjectHub Administration',
    description: 'Review creators, verifications, marketplace activity and disputes.',
    href: '/projecthub/admin',
    icon: BriefcaseBusiness,
  },
  {
    key: 'feedback',
    title: 'User Feedback',
    description: 'Review and manage feedback submitted by KrossCheck users.',
    href: '/dashboard/feedback',
    icon: MessageSquare,
  },
  {
    key: 'pastQuestions',
    title: 'Past Question Review',
    description: 'Review submissions and moderate the past-question library.',
    href: '/dashboard/admin/past-questions',
    icon: FileCheck,
  },
  {
    key: 'reports',
    title: 'Reports and Exports',
    description: 'Access permitted transaction and examination reports.',
    href: '/dashboard/transactions',
    icon: FileBarChart,
  },
]

export default function ManagementPage() {
  const { managementContext, managementContextLoading } = useAuth()

  if (managementContextLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-slate-100" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className="h-36 animate-pulse rounded-xl border bg-slate-100" />
          ))}
        </div>
      </div>
    )
  }

  if (!managementContext?.access.canAccessManagement) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-4 text-xl font-semibold text-slate-900">
          Management access unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Your active organization does not currently grant access to management features.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Return to dashboard
        </Link>
      </div>
    )
  }

  const visibleCards = managementCards.filter(
    (card) => managementContext.access.sections[card.key] === true
  )

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Building2 className="h-4 w-4" />
          <span>
            {managementContext.scope === 'platform'
              ? 'Platform administration'
              : 'Organization management'}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Management
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Manage the features and resources available to your active workspace.
        </p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active workspace
          </p>
          <p className="mt-1 font-semibold text-slate-900">
            {managementContext.organization.name}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {managementContext.membership.roleName}
            {managementContext.access.isSystemAdmin ? ' · System Administrator' : ''}
          </p>
        </div>
      </div>

      {visibleCards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => {
            const Icon = card.icon

            return (
              <Link
                key={card.key}
                href={card.href}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Icon className="h-5 w-5" />
                </div>

                <h2 className="mt-4 font-semibold text-slate-900">
                  {card.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {card.description}
                </p>

                <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  Open section
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Management access is available, but no overview sections have been
          configured for this workspace yet.
        </div>
      )}
    </div>
  )
}
