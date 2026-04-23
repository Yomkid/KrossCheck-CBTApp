// app/dashboard/crosscheck/result/[id]/page.tsx

'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
    CheckCircle2, XCircle, AlertTriangle, ArrowRight,
    GraduationCap, Target, TrendingUp, ArrowLeft,
    Share2, RotateCcw, Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { crosscheckService, type EligibilityResponse, type EligibilityStatus } from '@/lib/services/crosscheck.service'

// ── Status config ─────────────────────────────────────────────
const STATUS_CONFIG = {
    eligible: {
        icon: CheckCircle2,
        iconColor: 'text-emerald-500',
        bg: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800',
        title: 'You Are Eligible',
        titleColor: 'text-emerald-700 dark:text-emerald-400',
        badge: <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-sm px-3 py-1">✓ Eligible</Badge>,
    },
    partial: {
        icon: AlertTriangle,
        iconColor: 'text-amber-500',
        bg: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800',
        title: 'Partially Eligible',
        titleColor: 'text-amber-700 dark:text-amber-400',
        badge: <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-sm px-3 py-1">⚠ Partial</Badge>,
    },
    not_eligible: {
        icon: XCircle,
        iconColor: 'text-red-500',
        bg: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800',
        title: 'Not Eligible',
        titleColor: 'text-red-700 dark:text-red-400',
        badge: <Badge className="bg-red-100 text-red-700 border-red-200 text-sm px-3 py-1">✗ Not Eligible</Badge>,
    },
}

// ── Score bar ─────────────────────────────────────────────────
function ScoreBar({
    score, cutoff,
}: {
    score: number; cutoff: number | null
}) {
    if (!cutoff) return null
    const pct = Math.min(100, Math.round((score / 400) * 100))
    const cutoffPct = Math.min(100, Math.round((cutoff / 400) * 100))
    const above = score >= cutoff

    return (
        <div className="space-y-2">
            <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Your score: <strong className="text-foreground">{score}</strong></span>
                <span className="text-muted-foreground">Required: <strong className="text-foreground">{cutoff}</strong></span>
            </div>
            <div className="relative h-3 rounded-full bg-muted overflow-visible">
                {/* Score fill */}
                <div
                    className={`h-full rounded-full transition-all ${above ? 'bg-emerald-500' : score >= cutoff - 10 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${pct}%` }}
                />
                {/* Cutoff marker */}
                <div
                    className="absolute top-1/2 -translate-y-1/2 w-0.5 h-5 bg-foreground/60 rounded-full"
                    style={{ left: `${cutoffPct}%` }}
                >
                    <span className="absolute -top-5 -translate-x-1/2 text-xs text-muted-foreground whitespace-nowrap">
                        cutoff
                    </span>
                </div>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
                <span>0</span>
                <span
                    className={`font-semibold ${above ? 'text-emerald-600' : score >= cutoff - 10 ? 'text-amber-600' : 'text-red-600'}`}
                >
                    {above ? `+${score - cutoff} above cutoff` : `${score - cutoff} below cutoff`}
                </span>
                <span>400</span>
            </div>
        </div>
    )
}

// ── Check Gate Row ────────────────────────────────────────────
function GateRow({
    icon: Icon,
    label,
    passed,
    message,
    fails,
    warnings,
}: {
    icon: React.ComponentType<{ className?: string }>
    label: string
    passed: boolean
    message: string
    fails?: string[]
    warnings?: string[]
}) {
    const [expanded, setExpanded] = useState(!passed)

    return (
        <div className={`rounded-xl border overflow-hidden transition-all ${passed
                ? 'border-emerald-200 dark:border-emerald-800'
                : 'border-red-200 dark:border-red-800'
            }`}>
            <button
                onClick={() => setExpanded(e => !e)}
                className={`w-full flex items-center gap-4 p-4 text-left transition-colors ${passed
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                        : 'bg-red-50/50 dark:bg-red-950/20 hover:bg-red-50 dark:hover:bg-red-950/30'
                    }`}
            >
                <div className={`p-2 rounded-lg shrink-0 ${passed ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-red-100 dark:bg-red-900/40'}`}>
                    <Icon className={`h-4 w-4 ${passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {passed
                        ? <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-xs gap-1">
                            <CheckCircle2 className="h-3 w-3" />Passed
                        </Badge>
                        : <Badge className="bg-red-100 text-red-700 border-red-200 text-xs gap-1">
                            <XCircle className="h-3 w-3" />Failed
                        </Badge>
                    }
                </div>
            </button>

            {expanded && ((fails && fails.length > 0) || (warnings && warnings.length > 0)) && (
                <div className="px-4 pb-4 pt-1 space-y-2 border-t border-current/10">
                    {(fails ?? []).map((f, i) => (
                        <div key={i} className="flex gap-2 text-sm text-red-700 dark:text-red-400">
                            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>{f}</span>
                        </div>
                    ))}
                    {(warnings ?? []).map((w, i) => (
                        <div key={i} className="flex gap-2 text-sm text-amber-700 dark:text-amber-400">
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>{w}</span>
                        </div>
                    ))}
                </div>
            )}

            {expanded && passed && (
                <div className="px-4 pb-4 pt-1 border-t border-current/10">
                    <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />All requirements met for this check.
                    </p>
                </div>
            )}
        </div>
    )
}

// ── Skeleton ──────────────────────────────────────────────────
function ResultSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <div className="space-y-3">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
            </div>
        </div>
    )
}

// ── Main Page ─────────────────────────────────────────────────
export default function ResultPage() {
    const params = useParams()
    const id = params.id as string

    const [data, setData] = useState<EligibilityResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        crosscheckService.check.getResult(id)
            .then(r => setData(r as EligibilityResponse))
            .catch(e => setError(e?.response?.data?.message || 'Could not load result.'))
            .finally(() => setLoading(false))
    }, [id])

    function handleShare() {
        navigator.clipboard.writeText(window.location.href)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    if (loading) {
        return (
            <div className="min-h-screen py-10 px-4">
                <div className="max-w-2xl mx-auto space-y-6">
                    <Skeleton className="h-6 w-24" />
                    <ResultSkeleton />
                </div>
            </div>
        )
    }

    if (error || !data) {
        return (
            <div className="min-h-screen py-10 px-4">
                <div className="max-w-2xl mx-auto text-center py-20">
                    <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                    <p className="text-muted-foreground">{error ?? 'Result not found.'}</p>
                    <Button asChild className="mt-4">
                        <Link href="/dashboard/crosscheck/check">Try Again</Link>
                    </Button>
                </div>
            </div>
        )
    }

    const status = data.eligibilityStatus as EligibilityStatus
    const cfg = STATUS_CONFIG[status]
    const StatusIcon = cfg.icon
    const checks = data.checks

    // Extract JAMB score from checks
    const jambScore = checks?.cutoff?.details?.jambScore ?? 0

    return (
        <div className="min-h-screen py-10 px-4">
            <div className="max-w-2xl mx-auto space-y-6">

                {/* Back */}
                <Button variant="ghost" size="sm" asChild className="-ml-2">
                    <Link href="/dashboard/crosscheck/history">
                        <ArrowLeft className="h-4 w-4 mr-2" />My History
                    </Link>
                </Button>

                {/* Status Hero */}
                <div className={`rounded-2xl border p-6 text-center ${cfg.bg}`}>
                    <StatusIcon className={`h-12 w-12 mx-auto mb-3 ${cfg.iconColor}`} />
                    <h1 className={`text-2xl font-bold mb-1 ${cfg.titleColor}`}>{cfg.title}</h1>
                    <p className="text-sm text-muted-foreground mb-4">
                        {data.course?.name ?? 'Unknown Course'}
                        {data.school && <> &middot; {data.school.name}</>}
                    </p>
                    {cfg.badge}
                </div>

                {/* Score Bar */}
                {jambScore > 0 && checks?.cutoff && (
                    <Card>
                        <CardContent className="p-5">
                            <p className="text-sm font-semibold mb-4 text-muted-foreground uppercase tracking-wide">Score Overview</p>
                            <ScoreBar score={jambScore} cutoff={data.finalCutoff} />
                            {data.finalCutoff && (
                                <div className="mt-4 grid grid-cols-3 gap-3 text-center pt-4 border-t">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Your Score</p>
                                        <p className="text-xl font-bold tabular-nums mt-0.5">{jambScore}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Cutoff Score</p>
                                        <p className="text-xl font-bold tabular-nums mt-0.5">{data.finalCutoff}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Difference</p>
                                        <p className={`text-xl font-bold tabular-nums mt-0.5 ${jambScore >= data.finalCutoff ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {jambScore >= data.finalCutoff ? '+' : ''}{jambScore - data.finalCutoff}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Check Breakdown */}
                <div>
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Check Breakdown</p>
                    <div className="space-y-3">
                        {checks?.olevel && (
                            <GateRow
                                icon={GraduationCap}
                                label="O'Level Requirements"
                                passed={checks.olevel.passed}
                                message={checks.olevel.message}
                                fails={checks.olevel.details?.fails}
                                warnings={checks.olevel.details?.warnings}
                            />
                        )}
                        {checks?.jamb && (
                            <GateRow
                                icon={Target}
                                label="JAMB Subject Combination"
                                passed={checks.jamb.passed}
                                message={checks.jamb.message}
                                fails={checks.jamb.details?.fails}
                            />
                        )}
                        {checks?.cutoff && (
                            <GateRow
                                icon={TrendingUp}
                                label="JAMB Cutoff Score"
                                passed={checks.cutoff.passed}
                                message={checks.cutoff.message}
                                fails={!checks.cutoff.passed ? [checks.cutoff.message] : []}
                            />
                        )}
                    </div>
                </div>

                {/* Fail Reasons (if any) */}
                {data.failReasons && data.failReasons.length > 0 && (
                    <Card className="border-red-200 dark:border-red-800">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold text-red-700 dark:text-red-400">
                                Why you did not qualify
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {data.failReasons.map((r, i) => (
                                <div key={i} className="flex gap-2 text-sm">
                                    <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                                    <div>
                                        <span className="font-medium capitalize text-red-700 dark:text-red-400">{r.reasonType}: </span>
                                        <span className="text-muted-foreground">{r.message}</span>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <Button variant="outline" className="flex-1" onClick={handleShare}>
                        <Share2 className="h-4 w-4 mr-2" />
                        {copied ? 'Link Copied!' : 'Share Result'}
                    </Button>
                    <Button variant="outline" className="flex-1" asChild>
                        <Link href="/dashboard/crosscheck/check">
                            <RotateCcw className="h-4 w-4 mr-2" />Check Another Course
                        </Link>
                    </Button>
                    <Button className="flex-1" asChild>
                        <Link href="/dashboard/crosscheck/history">
                            View History <ArrowRight className="h-4 w-4 ml-2" />
                        </Link>
                    </Button>
                </div>

                {/* Date */}
                <p className="text-center text-xs text-muted-foreground">
                    Checked on {new Date(data.createdAt).toLocaleString()}
                </p>
            </div>
        </div>
    )
}