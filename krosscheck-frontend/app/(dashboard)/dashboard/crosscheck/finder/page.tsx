'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Clock } from 'lucide-react'
import { ScoreBasedFinder } from './components/score-based-finder'
import { JambOnlyFinder } from './components/jamb-only-finder'
import { OlevelOnlyFinder } from './components/olevel-only-finder'
import { ConsistencyChecker } from './components/consistency-checker'
import { FinderResultPanel } from './components/finder-result-panel'
import { CheckFAB } from '../check/components/check-fab'

export type FinderTab = 'score' | 'jamb' | 'olevel' | 'consistency'

export interface FinderResult {
  tab: FinderTab
  data: any[]
  meta?: {
    score?: number
    total?: number
    eligible?: number
  }
}

const TABS: { id: FinderTab; label: string }[] = [
  { id: 'score',       label: 'By Score' },
  { id: 'jamb',        label: 'JAMB Subjects' },
  { id: 'olevel',      label: "O'Level" },
  { id: 'consistency', label: 'Consistency' },
]

export default function FinderPage() {
  const [tab, setTab]         = useState<FinderTab>('score')
  const [result, setResult]   = useState<FinderResult | null>(null)
  const [loading, setLoading] = useState(false)

  function handleResult(r: FinderResult) {
    setResult(r)
    setLoading(false)
  }

  function handleReset() {
    setResult(null)
    setLoading(false)
  }

  function handleTabChange(t: FinderTab) {
    setTab(t)
    setResult(null)
    setLoading(false)
  }

  return (
    <div className="font-sans bg-stone-50 min-h-screen flex flex-col text-stone-900">

      {/* Header */}
      <header className="h-[52px] border-b border-stone-200 bg-white flex items-center justify-between px-5 shrink-0 sticky top-0 z-30">
        <nav className="flex items-center gap-1.5 text-xs text-stone-500">
          <Link href="/dashboard" className="hover:text-stone-900 transition-colors">Dashboard</Link>
          <span className="text-stone-300">›</span>
          <Link href="/dashboard/crosscheck" className="hover:text-stone-900 transition-colors">CrossCheck</Link>
          <span className="text-stone-300">›</span>
          <span className="text-stone-900 font-medium">Course Finder</span>
        </nav>
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/crosscheck/history"
            className="inline-flex items-center gap-1.5 text-xs text-stone-500 px-2.5 py-1.5 border border-stone-200 rounded-sm hover:border-blue-500 hover:text-blue-600 transition-colors"
          >
            <Clock size={12} />
            History
          </Link>
        </div>
      </header>

      {/* Split body */}
      <div className="flex-1 grid grid-cols-2 min-h-0 max-md:grid-cols-1">

        {/* Left panel */}
        <div className="border-r border-stone-200 flex flex-col h-[calc(100vh-52px)] sticky top-[52px] overflow-hidden max-md:relative max-md:top-0 max-md:h-auto">

          {/* Left header */}
          <div className="shrink-0 bg-white border-b border-stone-200">
            <div className="px-5 pt-4 pb-0">
              <div className="text-[18px] font-medium text-stone-900 mb-0.5">Course Finder</div>
              <div className="text-xs text-stone-500 font-light mb-3">Find courses that match your qualifications.</div>
            </div>
            {/* Tab strip */}
            <div className="flex overflow-x-auto px-5">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => handleTabChange(t.id)}
                  className={[
                    'px-3.5 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors',
                    tab === t.id
                      ? 'text-blue-600 border-blue-600'
                      : 'text-stone-500 border-transparent hover:text-stone-900',
                  ].join(' ')}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Form area */}
          <div className="flex-1 overflow-hidden flex flex-col bg-white">
            {tab === 'score'       && <ScoreBasedFinder   onResult={handleResult} onLoading={setLoading} />}
            {tab === 'jamb'        && <JambOnlyFinder      onResult={handleResult} onLoading={setLoading} />}
            {tab === 'olevel'      && <OlevelOnlyFinder    onResult={handleResult} onLoading={setLoading} />}
            {tab === 'consistency' && <ConsistencyChecker  onResult={handleResult} onLoading={setLoading} />}
          </div>
        </div>

        {/* Right panel */}
        <div className={[
          'flex flex-col h-[calc(100vh-52px)] sticky top-[52px] overflow-hidden bg-stone-50',
          'max-md:relative max-md:top-0 max-md:h-auto max-md:min-h-[480px] max-md:border-t max-md:border-stone-200',
          !result && !loading ? 'max-md:hidden' : '',
        ].join(' ')}>
          <FinderResultPanel
            result={result}
            loading={loading}
            tab={tab}
            onReset={handleReset}
          />
        </div>

      </div>

      <CheckFAB />
    </div>
  )
}