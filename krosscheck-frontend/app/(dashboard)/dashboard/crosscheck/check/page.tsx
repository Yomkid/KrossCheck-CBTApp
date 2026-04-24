'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Clock } from 'lucide-react'
import { CheckForm, type CheckResult } from './components/check-form'
import { ResultPanel } from './components/result-panel'
import { CheckFAB } from './components/check-fab'

export default function CheckPage() {
    const [result, setResult] = useState<CheckResult | null>(null)
    const [checking, setChecking] = useState(false)

    function handleResult(r: CheckResult) {
        setResult(r)
        setChecking(false)
    }

    function handleRecheck() {
        setResult(null)
        setChecking(false)
    }

    return (
        <>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; }

        .cp-root {
          font-family: 'DM Sans', sans-serif;
          background: #fafaf9;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          color: #1a1917;
        }

        /* ── Header ── */
        .cp-header {
          height: 52px;
          border-bottom: 1px solid #e2e2dd;
          background: #fff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 20px;
          flex-shrink: 0;
          position: sticky;
          top: 0;
          z-index: 30;
        }
        .cp-breadcrumb {
          display: flex; align-items: center; gap: 6px;
          font-size: 12px; color: #7a7772;
        }
        .cp-breadcrumb a { color: inherit; text-decoration: none; }
        .cp-breadcrumb a:hover { color: #1a1917; }
        .cp-breadcrumb .active { color: #1a1917; font-weight: 500; }
        .cp-breadcrumb svg { color: #c5c0b8; }
        .cp-header-right { display: flex; align-items: center; gap: 10px; }
        .cp-history-link {
          display: inline-flex; align-items: center; gap: 5px;
          font-size: 12px; color: #7a7772; text-decoration: none;
          padding: 5px 10px; border: 1px solid #e2e2dd; border-radius: 3px;
          transition: border-color 0.12s, color 0.12s;
        }
        .cp-history-link:hover { border-color: #2563eb; color: #2563eb; }

        /* ── Split layout ── */
        .cp-split {
          flex: 1;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          min-height: 0;
        }

        /* ── Left panel ── */
        .cp-left {
          border-right: 1px solid #e2e2dd;
          display: flex;
          flex-direction: column;
          min-height: 0;
          height: calc(100vh - 52px);
          position: sticky;
          top: 52px;
          overflow: hidden;
        }
        .cp-left-header {
          padding: 16px 20px 14px;
          border-bottom: 1px solid #e2e2dd;
          flex-shrink: 0;
        }
        .cp-left-title {
          font-family: 'DM Serif Display', serif;
          font-size: 18px;
          font-weight: 400;
          color: #1a1917;
          margin-bottom: 3px;
        }
        .cp-left-sub {
          font-size: 12px;
          color: #7a7772;
          font-weight: 300;
        }

        /* CheckForm fills the rest */
        .cp-form-wrap {
          flex: 1;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        /* ── Right panel ── */
        .cp-right {
          display: flex;
          flex-direction: column;
          min-height: 0;
          height: calc(100vh - 52px);
          position: sticky;
          top: 52px;
          overflow: hidden;
          background: #fafaf9;
        }

        /* ── Mobile: stack vertically ── */
        @media (max-width: 768px) {
          .cp-split {
            grid-template-columns: 1fr;
            grid-template-rows: auto auto;
          }
          .cp-left {
            position: relative;
            top: 0;
            height: auto;
            min-height: 0;
          }
          .cp-right {
            position: relative;
            top: 0;
            height: auto;
            min-height: 480px;
            border-top: 1px solid #e2e2dd;
          }
          /* On mobile, show result panel only when result or checking */
          .cp-right.idle-mobile {
            display: none;
          }
        }

        @media (max-width: 480px) {
          .cp-header { padding: 0 14px; }
          .cp-left-header { padding: 12px 14px 10px; }
        }
      `}</style>

            <div className="cp-root">

                {/* Header */}
                <header className="cp-header">
                    <nav className="cp-breadcrumb">
                        <Link href="/dashboard">Dashboard</Link>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                        <Link href="/dashboard/crosscheck">CrossCheck</Link>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                        <span className="active">Eligibility Check</span>
                    </nav>
                    <div className="cp-header-right">
                        <Link href="/dashboard/crosscheck/history" className="cp-history-link">
                            <Clock size={12} />
                            History
                        </Link>
                    </div>
                </header>

                {/* Split body */}
                <div className="cp-split">

                    {/* Left: form */}
                    <div className="cp-left">
                        <div className="cp-left-header">
                            <div className="cp-left-title">Eligibility Check</div>
                            <div className="cp-left-sub">Enter your details to check if you qualify for your chosen course.</div>
                        </div>
                        <div className="cp-form-wrap">
                            <CheckForm
                                onResult={handleResult}
                                onChecking={setChecking}
                            />
                        </div>
                    </div>

                    {/* Right: result */}
                    <div className={`cp-right${!result && !checking ? ' idle-mobile' : ''}`}>
                        <ResultPanel
                            result={result}
                            checking={checking}
                            onRecheck={handleRecheck}
                        />
                    </div>

                </div>

                <CheckFAB />
            </div>
        </>
    )
}