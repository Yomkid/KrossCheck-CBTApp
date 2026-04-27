// app/dashboard/crosscheck/check/_components/check-fab.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ListChecks, X, GraduationCap, School, BookOpen, HistoryIcon } from 'lucide-react'

const ITEMS = [
    { label: 'Eligibility Check', href: '/dashboard/crosscheck/check', icon: GraduationCap },
    { label: 'School Cutoff Mark', href: '/dashboard/crosscheck/school-cutoffs', icon: School },
    { label: 'Course Finder', href: '/dashboard/crosscheck/finder', icon: BookOpen },
    { label: 'History', href: '/dashboard/crosscheck/history', icon: HistoryIcon },
]

export function CheckFAB() {
    const [open, setOpen] = useState(false)

    return (
        <>
            <style>{`
        .fab-root { position: fixed; bottom: 24px; right: 24px; z-index: 100; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }

        .fab-menu { display: flex; flex-direction: column; gap: 6px; align-items: flex-end; margin-bottom: 4px; }
        .fab-item {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 8px 14px 8px 12px;
          background: #fff; border: 1px solid #e2e2dd; border-radius: 3px;
          font-size: 13px; font-weight: 500; color: #1a1917;
          text-decoration: none; white-space: nowrap;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
          transition: border-color 0.12s, color 0.12s;
          animation: fab-slide 0.18s ease both;
        }
        .fab-item:hover { border-color: #2563eb; color: #2563eb; }
        @keyframes fab-slide {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fab-item:nth-child(1) { animation-delay: 0ms; }
        .fab-item:nth-child(2) { animation-delay: 40ms; }
        .fab-item:nth-child(3) { animation-delay: 80ms; }

        .fab-btn {
          width: 46px; height: 46px; border-radius: 50%;
          background: #2563eb; border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: #fff; box-shadow: 0 2px 8px rgba(37,99,235,0.25);
          transition: background 0.15s, transform 0.2s;
        }
        .fab-btn:hover { background: #1d4ed8; }
        .fab-btn.open { transform: rotate(45deg); }

        .fab-backdrop {
          position: fixed; inset: 0; z-index: 99;
          background: transparent;
        }
      `}</style>

            {open && <div className="fab-backdrop" onClick={() => setOpen(false)} />}

            <div className="fab-root">
                {open && (
                    <div className="fab-menu">
                        {ITEMS.map((item) => {
                            const Icon = item.icon
                            return (
                                <Link key={item.label} href={item.href} className="fab-item" onClick={() => setOpen(false)}>
                                    <Icon size={14} />
                                    {item.label}
                                </Link>
                            )
                        })}
                    </div>
                )}

                <button className={`fab-btn${open ? ' open' : ''}`} onClick={() => setOpen(o => !o)}>
                    {open ? <X size={18} /> : <ListChecks size={18} />}
                </button>
            </div>
        </>
    )
}