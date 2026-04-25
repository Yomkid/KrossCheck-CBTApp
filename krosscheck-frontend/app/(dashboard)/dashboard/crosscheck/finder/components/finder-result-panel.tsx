'use client'

import type { FinderResult, FinderTab } from '../page'

interface Props {
    result: FinderResult | null
    loading: boolean
    tab: FinderTab
    onReset: () => void
}

// ── Idle placeholder ───────────────────────────────────────────────────────────
function IdlePlaceholder({ tab }: { tab: FinderTab }) {
    const hints: Record<FinderTab, { icon: string; title: string; sub: string }> = {
        score: { icon: '↑', title: 'Enter your JAMB score', sub: 'See every course whose cutoff you clear.' },
        jamb: { icon: '✦', title: 'Select your JAMB subjects', sub: 'Find courses that accept your combination.' },
        olevel: { icon: '✦', title: "Add your O'Level results", sub: "See courses your grades qualify you for." },
        consistency: { icon: '✓', title: 'Check your subjects', sub: "Verify JAMB subjects are backed by O'Level credits." },
    }
    const h = hints[tab]

    return (
        <div className="flex flex-col items-center justify-center gap-3.5 h-full px-6 py-10 text-center">
            <div className="w-12 h-12 border border-stone-200 rounded-sm flex items-center justify-center text-xl text-stone-300">
                {h.icon}
            </div>
            <div className="text-[14px] font-medium text-stone-500">{h.title}</div>
            <div className="text-[12px] text-stone-400 leading-relaxed max-w-[200px]">{h.sub}</div>
        </div>
    )
}

// ── Loading animation ──────────────────────────────────────────────────────────
function LoadingState() {
    return (
        <div className="flex flex-col items-center justify-center gap-7 h-full px-6 py-10">
            <div className="w-10 h-10 border-2 border-stone-200 border-t-blue-600 rounded-full animate-spin" />
            <div>
                <div className="text-[14px] font-medium text-stone-900 text-center">Searching courses…</div>
                <div className="text-[12px] text-stone-500 text-center mt-1">Matching your criteria</div>
            </div>
            <div className="flex flex-col gap-1.5 w-full max-w-[220px]">
                {['Subject match', 'Cutoff check', 'O\'Level requirements'].map((label, i) => (
                    <div key={label} className="flex items-center gap-2.5 px-3 py-2 border border-stone-200 rounded-sm text-[12px] text-stone-500 animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-stone-300 shrink-0" />
                        {label}
                    </div>
                ))}
            </div>
        </div>
    )
}

// ── Score-based results ────────────────────────────────────────────────────────
function ScoreResults({ result }: { result: FinderResult }) {
    const groups: any[] = result.data

    return (
        <div className="flex flex-col gap-4">
            {/* Summary */}
            {result.meta && (
                <div className="grid grid-cols-3 gap-px bg-stone-200 border border-stone-200 rounded-sm overflow-hidden">
                    {[
                        { label: 'Your score', val: result.meta.score, color: '' },
                        { label: 'Eligible', val: result.meta.eligible, color: 'text-green-700' },
                        { label: 'Not eligible', val: (result.meta.total ?? 0) - (result.meta.eligible ?? 0), color: 'text-red-700' },
                    ].map(cell => (
                        <div key={cell.label} className="bg-white px-3 py-2.5">
                            <div className="text-[10px] text-stone-500">{cell.label}</div>
                            <div className={`text-[20px] font-medium ${cell.color || 'text-stone-900'}`}>{cell.val}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Groups */}
            {groups.map((group: any, gi: number) => (
                <div key={gi} className="flex flex-col gap-1">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-stone-400 px-0.5">
                        {group.schoolName ?? group.category}
                    </div>
                    {group.courses.map((course: any, ci: number) => (
                        <CourseRow
                            key={ci}
                            name={course.name}
                            sub={course.category}
                            eligible={course.eligible !== false}
                            detail={course.cutoff ? `Cutoff: ${course.cutoff}` : undefined}
                        />
                    ))}
                </div>
            ))}
        </div>
    )
}

// ── JAMB-based results ─────────────────────────────────────────────────────────
function JambResults({ result }: { result: FinderResult }) {
    return (
        <div className="flex flex-col gap-4">
            {result.meta && (
                <div className="grid grid-cols-3 gap-px bg-stone-200 border border-stone-200 rounded-sm overflow-hidden">
                    {[
                        { label: 'Total courses', val: result.meta.total, color: '' },
                        { label: 'Eligible', val: result.meta.eligible, color: 'text-green-700' },
                        { label: 'Not eligible', val: (result.meta.total ?? 0) - (result.meta.eligible ?? 0), color: 'text-red-700' },
                    ].map(cell => (
                        <div key={cell.label} className="bg-white px-3 py-2.5">
                            <div className="text-[10px] text-stone-500">{cell.label}</div>
                            <div className={`text-[20px] font-medium ${cell.color || 'text-stone-900'}`}>{cell.val}</div>
                        </div>
                    ))}
                </div>
            )}
            <div className="flex flex-col gap-1">
                {result.data.map((r: any, i: number) => (
                    <CourseRow
                        key={i}
                        name={r.course.name}
                        sub={r.course.category}
                        eligible={r.eligible}
                        detail={
                            r.jambMatch?.missingSubjects?.length
                                ? `Missing: ${r.jambMatch.missingSubjects.length} subject(s)`
                                : r.cutoff?.required ? `Cutoff: ${r.cutoff.required}` : undefined
                        }
                    />
                ))}
            </div>
        </div>
    )
}

// ── O'Level results ────────────────────────────────────────────────────────────
function OlevelResults({ result }: { result: FinderResult }) {
    return (
        <div className="flex flex-col gap-4">
            {result.meta && (
                <div className="grid grid-cols-3 gap-px bg-stone-200 border border-stone-200 rounded-sm overflow-hidden">
                    {[
                        { label: 'Total courses', val: result.meta.total, color: '' },
                        { label: 'Eligible', val: result.meta.eligible, color: 'text-green-700' },
                        { label: 'Not eligible', val: (result.meta.total ?? 0) - (result.meta.eligible ?? 0), color: 'text-red-700' },
                    ].map(cell => (
                        <div key={cell.label} className="bg-white px-3 py-2.5">
                            <div className="text-[10px] text-stone-500">{cell.label}</div>
                            <div className={`text-[20px] font-medium ${cell.color || 'text-stone-900'}`}>{cell.val}</div>
                        </div>
                    ))}
                </div>
            )}
            <div className="flex flex-col gap-1">
                {result.data.map((r: any, i: number) => (
                    <CourseRow
                        key={i}
                        name={r.course.name}
                        sub={r.course.category}
                        eligible={r.eligible}
                        detail={
                            r.olevelCheck?.fails?.length
                                ? `${r.olevelCheck.fails.length} requirement(s) not met`
                                : `${r.olevelCheck?.metRequirements} / ${r.olevelCheck?.totalRequirements} requirements met`
                        }
                    />
                ))}
            </div>
        </div>
    )
}

// ── Consistency result ─────────────────────────────────────────────────────────
function ConsistencyResult({ result }: { result: FinderResult }) {
    const data = result.data[0]
    if (!data) return null

    return (
        <div className="flex flex-col gap-4">
            {/* Status hero */}
            <div className={`flex items-center gap-3 px-4 py-3 border rounded-sm ${data.isValid ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                }`}>
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 ${data.isValid ? 'bg-green-700 text-white' : 'bg-red-700 text-white'
                    }`}>
                    {data.isValid ? '✓' : '✗'}
                </span>
                <div>
                    <div className={`text-[13px] font-medium ${data.isValid ? 'text-green-800' : 'text-red-800'}`}>
                        {data.isValid ? 'All JAMB subjects valid' : `${data.summary?.invalidCount} subject(s) need attention`}
                    </div>
                    <div className={`text-[11px] mt-0.5 ${data.isValid ? 'text-green-700' : 'text-red-700'}`}>
                        {data.isValid
                            ? "Your JAMB subjects are backed by O'Level credit passes."
                            : "Some JAMB subjects lack matching O'Level credit passes."}
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-px bg-stone-200 border border-stone-200 rounded-sm overflow-hidden">
                {[
                    { label: 'Total JAMB', val: data.summary?.totalJambSubjects, color: '' },
                    { label: 'Valid', val: data.summary?.validCount, color: 'text-green-700' },
                    { label: 'Invalid', val: data.summary?.invalidCount, color: 'text-red-700' },
                ].map(cell => (
                    <div key={cell.label} className="bg-white px-3 py-2.5">
                        <div className="text-[10px] text-stone-500">{cell.label}</div>
                        <div className={`text-[20px] font-medium ${cell.color || 'text-stone-900'}`}>{cell.val}</div>
                    </div>
                ))}
            </div>

            {/* Valid subjects */}
            {data.validSubjects?.length > 0 && (
                <div className="flex flex-col gap-2">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Valid subjects</div>
                    <div className="flex flex-col gap-1">
                        {data.validSubjects.map((s: any, i: number) => (
                            <div key={i} className="flex items-center gap-2.5 px-3 py-2 border border-green-200 rounded-sm bg-green-50">
                                <span className="text-[11px] font-bold text-green-700">✓</span>
                                <span className="text-[13px] text-stone-900 flex-1">{s.subjectName ?? s.subjectId}</span>
                                <span className="text-[11px] text-green-700">{s.gradeText}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Inconsistencies */}
            {data.inconsistencies?.length > 0 && (
                <div className="flex flex-col gap-2">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Issues to address</div>
                    <div className="flex flex-col gap-1">
                        {data.inconsistencies.map((s: any, i: number) => (
                            <div key={i} className="flex items-start gap-2.5 px-3 py-2.5 border border-red-200 rounded-sm bg-red-50">
                                <span className="text-[11px] font-bold text-red-700 mt-0.5">✗</span>
                                <div className="flex-1 min-w-0">
                                    <div className="text-[13px] font-medium text-stone-900">{s.subjectName ?? s.subjectId}</div>
                                    <div className="text-[11px] text-red-700 mt-0.5">{s.issue}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Recommendation */}
            {!data.isValid && (
                <div className="px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-sm text-[12px] text-amber-800 leading-relaxed">
                    Consider changing your JAMB subjects to ones you have credit passes in, or improve your O'Level grades in the affected subjects.
                </div>
            )}
        </div>
    )
}

// ── Shared course row ──────────────────────────────────────────────────────────
function CourseRow({ name, sub, eligible, detail }: {
    name: string; sub?: string; eligible: boolean; detail?: string
}) {
    return (
        <div className={`flex items-center gap-2.5 px-3 py-2.5 border rounded-sm bg-white ${eligible ? 'border-green-200' : 'border-red-200'
            }`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${eligible ? 'bg-green-700 text-white' : 'bg-red-700 text-white'
                }`}>
                {eligible ? '✓' : '✗'}
            </span>
            <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-stone-900 truncate">{name}</div>
                {(sub || detail) && (
                    <div className="text-[11px] text-stone-500 mt-0.5">
                        {detail ?? sub}
                    </div>
                )}
            </div>
            <span className={`text-[11px] px-2 py-0.5 rounded-sm border shrink-0 ${eligible
                ? 'bg-green-50 text-green-700 border-green-200'
                : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                {eligible ? 'Eligible' : 'Not eligible'}
            </span>
        </div>
    )
}

// ── Main panel ─────────────────────────────────────────────────────────────────
export function FinderResultPanel({ result, loading, tab, onReset }: Props) {
    const totalResults =
        result?.tab === 'consistency'
            ? 1
            : result?.meta?.total ?? 0

    return (
        <div className="h-full flex flex-col">

            {/* Panel header */}
            <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between shrink-0 bg-white">
                <span className="text-[12px] font-semibold uppercase tracking-widest text-stone-500">Results</span>
                {result && (
                    <div className="flex items-center gap-3">
                        <span className="text-[12px] text-stone-500">
                            {result.tab === 'consistency' ? '1 check complete' : `${totalResults} courses`}
                        </span>
                        <button onClick={onReset} className="text-[12px] text-blue-600 hover:underline">
                            Clear →
                        </button>
                    </div>
                )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4">
                {loading && <LoadingState />}
                {!loading && !result && <IdlePlaceholder tab={tab} />}
                {!loading && result && (
                    <>
                        {result.tab === 'score' && <ScoreResults result={result} />}
                        {result.tab === 'jamb' && <JambResults result={result} />}
                        {result.tab === 'olevel' && <OlevelResults result={result} />}
                        {result.tab === 'consistency' && <ConsistencyResult result={result} />}
                    </>
                )}
            </div>

            {/* Footer actions */}
            {result && !loading && (
                <div className="shrink-0 flex gap-2 flex-wrap px-4 py-3.5 border-t border-stone-200 bg-white">
                    <button
                        onClick={() => navigator.clipboard.writeText(window.location.href)}
                        className="flex-1 min-w-[100px] px-3 py-2 border border-stone-200 rounded-sm text-[12px] font-medium text-stone-700 bg-white hover:border-blue-500 hover:text-blue-600 transition-colors text-center"
                    >
                        Copy link
                    </button>
                    <button
                        onClick={onReset}
                        className="flex-1 min-w-[100px] px-3 py-2 border border-stone-200 rounded-sm text-[12px] font-medium text-stone-700 bg-white hover:border-stone-400 transition-colors text-center"
                    >
                        New search
                    </button>

                    <a href="/dashboard/crosscheck/history"
                        className="flex-1 min-w-[100px] px-3 py-2 border border-blue-600 rounded-sm text-[12px] font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors text-center"
                    >
                        View history
                    </a>
                </div>
            )
            }
        </div >
    )
}