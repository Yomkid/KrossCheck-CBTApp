'use client'

import { useState, useEffect, useRef } from 'react'
import type { CheckResult } from './check-form'

// ─── Typing hook ──────────────────────────────────────────────────────────────
function useTyping(text: string, speed = 18, active = true) {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)
  const idx = useRef(0)

  useEffect(() => {
    if (!active || !text) return
    idx.current = 0
    setDisplayed('')
    setDone(false)
    const timer = setInterval(() => {
      idx.current += 1
      setDisplayed(text.slice(0, idx.current))
      if (idx.current >= text.length) { clearInterval(timer); setDone(true) }
    }, speed)
    return () => clearInterval(timer)
  }, [text, active])

  return { displayed, done }
}

// ─── Checking animation ───────────────────────────────────────────────────────
function CheckingLoader() {
  const gates = ["O'Level", 'JAMB Subjects', 'Cutoff Score']
  const [active, setActive] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setActive(a => (a + 1) % gates.length), 900)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="rp-checking">
      <style>{`
        @keyframes rp-pulse { 0%,100% { opacity:1 } 50% { opacity:0.3 } }
        @keyframes rp-spin { to { transform: rotate(360deg) } }
        @keyframes rp-fadein { from { opacity:0; transform:translateY(4px) } to { opacity:1; transform:translateY(0) } }
        .rp-checking { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:28px; height:100%; padding:40px 24px; }
        .rp-checking-spinner { width:40px; height:40px; border:2px solid #e2e2dd; border-top-color:#2563eb; border-radius:50%; animation:rp-spin 0.7s linear infinite; }
        .rp-checking-title { font-size:14px; font-weight:600; color:#1a1917; text-align:center; }
        .rp-checking-sub { font-size:12px; color:#7a7772; text-align:center; margin-top:-16px; }
        .rp-gate-list { display:flex; flex-direction:column; gap:8px; width:100%; max-width:220px; }
        .rp-gate { display:flex; align-items:center; gap:10px; font-size:12px; padding:8px 12px; border:1px solid #e2e2dd; border-radius:3px; transition:all 0.3s; }
        .rp-gate.active { border-color:#2563eb; background:#eff6ff; color:#2563eb; font-weight:500; animation:rp-fadein 0.25s ease; }
        .rp-gate.done   { border-color:#d1fae5; background:#f0fdf4; color:#15803d; }
        .rp-gate-dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; }
        .rp-gate-dot.active { background:#2563eb; animation:rp-pulse 0.8s ease-in-out infinite; }
        .rp-gate-dot.done   { background:#22c55e; }
        .rp-gate-dot.idle   { background:#d1d5db; }
      `}</style>
      <div className="rp-checking-spinner" />
      <div>
        <div className="rp-checking-title">Running eligibility check</div>
        <div className="rp-checking-sub">Verifying across 3 gates...</div>
      </div>
      <div className="rp-gate-list">
        {gates.map((g, i) => {
          const state = i < active ? 'done' : i === active ? 'active' : 'idle'
          return (
            <div key={g} className={`rp-gate ${state}`}>
              <span className={`rp-gate-dot ${state}`} />
              {g}
              {state === 'done' && <span style={{ marginLeft: 'auto', fontSize: 11 }}>✓</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Idle placeholder ─────────────────────────────────────────────────────────
function IdlePlaceholder() {
  return (
    <div className="rp-idle">
      <style>{`
        .rp-idle { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; height:100%; padding:40px 24px; text-align:center; }
        .rp-idle-icon { width:48px; height:48px; border:1px solid #e2e2dd; border-radius:3px; display:flex; align-items:center; justify-content:center; font-size:22px; color:#c5c0b8; }
        .rp-idle-title { font-size:14px; font-weight:500; color:#7a7772; }
        .rp-idle-sub { font-size:12px; color:#aaa9a6; line-height:1.5; max-width:200px; }
        .rp-idle-steps { display:flex; flex-direction:column; gap:6px; width:100%; max-width:200px; margin-top:8px; }
        .rp-idle-step { display:flex; align-items:center; gap:8px; font-size:11px; color:#aaa9a6; padding:6px 10px; border:1px solid #f0ede8; border-radius:3px; }
        .rp-idle-step-num { font-size:10px; font-weight:700; color:#c5c0b8; min-width:14px; }
      `}</style>
      <div className="rp-idle-icon">✦</div>
      <div className="rp-idle-title">Result will appear here</div>
      <div className="rp-idle-sub">Complete the form on the left and run the check.</div>
      <div className="rp-idle-steps">
        {["O'Level check", "JAMB subjects", "Cutoff score"].map((s, i) => (
          <div key={s} className="rp-idle-step">
            <span className="rp-idle-step-num">0{i + 1}</span>
            {s}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Gate row ─────────────────────────────────────────────────────────────────
// Update GateRow component in result-panel.tsx
function GateRow({
  label,
  passed,
  message,
  fails = [],
  warnings = [],
  subjectDetails,
  studentSubjects,
  subjectNames,
  type,
  delay
}: {
  label: string;
  passed: boolean;
  message: string;
  fails?: string[];
  warnings?: string[];
  subjectDetails?: any[];
  studentSubjects?: any[];
  subjectNames?: Record<string, string>;
  type?: 'jamb' | 'olevel';
  delay: number;
}) {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(!passed);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  if (!visible) return null;

  const hasSubjectDetails = subjectDetails && subjectDetails.length > 0;

  return (
    <div className={`rp-gate-row ${passed ? 'pass' : 'fail'}`}
      style={{ animation: 'rp-slideup 0.3s ease forwards' }}>
      <button className="rp-gate-header" onClick={() => setExpanded(e => !e)}>
        <span className={`rp-gate-badge ${passed ? 'pass' : 'fail'}`}>
          {passed ? '✓' : '✗'}
        </span>
        <div className="rp-gate-header-text">
          <span className="rp-gate-label">{label}</span>
          <span className="rp-gate-msg">{message}</span>
        </div>
        <span className="rp-gate-toggle">{expanded ? '−' : '+'}</span>
      </button>

      {expanded && (
        <div className="rp-gate-body">
          {/* Show detailed subject table if available */}
          {hasSubjectDetails && studentSubjects && type && (
            <SubjectComparisonTable
              title={label}
              requiredSubjects={subjectDetails}
              studentSubjects={studentSubjects}
              subjectNames={subjectNames || {}}
              type={type}
            />
          )}

          {/* Show text fails/warnings as fallback */}
          {!hasSubjectDetails && fails.map((f, i) => (
            <div key={i} className="rp-gate-item fail">✗ {f}</div>
          ))}
          {!hasSubjectDetails && warnings.map((w, i) => (
            <div key={i} className="rp-gate-item warn">⚠ {w}</div>
          ))}
          {passed && !hasSubjectDetails && !fails.length && !warnings.length && (
            <div className="rp-gate-item pass">✓ All requirements met</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Score bar ────────────────────────────────────────────────────────────────
function ScoreBar({ score, cutoff }: { score: number; cutoff: number | null }) {
  const [animated, setAnimated] = useState(false)
  useEffect(() => { setTimeout(() => setAnimated(true), 200) }, [])
  if (!cutoff) return null

  const pct = Math.min(100, Math.round((score / 400) * 100))
  const cutoffPct = Math.min(100, Math.round((cutoff / 400) * 100))
  const above = score >= cutoff
  const barColor = above ? '#15803d' : score >= cutoff - 20 ? '#b45309' : '#b91c1c'

  return (
    <div className="rp-scorebar">
      <div className="rp-scorebar-track">
        <div className="rp-scorebar-fill" style={{ width: animated ? `${pct}%` : '0%', background: barColor }} />
        <div className="rp-scorebar-cutoff" style={{ left: `${cutoffPct}%` }}>
          <span className="rp-scorebar-cutoff-label">cutoff {cutoff}</span>
        </div>
      </div>
      <div className="rp-scorebar-labels">
        <span>0</span>
        <span style={{ color: barColor, fontWeight: 600 }}>
          {above ? `+${score - cutoff} above cutoff` : `${score - cutoff} below cutoff`}
        </span>
        <span>400</span>
      </div>
    </div>
  )
}

// Subject Comparison Table Component
// Add this helper function at the top of result-panel.tsx
function gradeToText(grade: number): string {
  const grades: Record<number, string> = {
    1: 'A1', 2: 'B2', 3: 'B3', 4: 'C4', 5: 'C5', 6: 'C6',
    7: 'D7', 8: 'E8', 9: 'F9'
  };
  return grades[grade] || String(grade);
}

// Subject Comparison Table Component
function SubjectComparisonTable({
  title,
  requiredSubjects,
  studentSubjects,
  subjectNames,
  type
}: {
  title: string;
  requiredSubjects: any[];
  studentSubjects: any[];
  subjectNames: Record<string, string>;
  type: 'jamb' | 'olevel';
}) {
  // Build the comparison data
  const comparisonData = requiredSubjects.map(req => {
    const studentMatch = studentSubjects.find(s => s.subjectId === req.subjectId);
    const subjectName = subjectNames[req.subjectId] || req.subjectId;

    let isMet = false;
    let studentDisplay = 'Not present';

    if (type === 'jamb') {
      isMet = !!studentMatch;
      studentDisplay = studentMatch ? '✓ Selected' : '✗ Not selected';
    } else {
      const studentGrade = studentMatch?.grade;
      const requiredMinGrade = req.minGrade || 6;
      isMet = studentMatch && studentGrade <= requiredMinGrade;
      studentDisplay = studentMatch
        ? `${gradeToText(studentGrade)} (${studentGrade})`
        : 'Not present';
    }

    return {
      subject: subjectName,
      isCompulsory: req.isCompulsory || false,
      required: type === 'jamb'
        ? (req.isCompulsory ? 'Compulsory' : 'Optional')
        : `Min ${gradeToText(req.minGrade || 6)}`,
      studentResult: studentDisplay,
      isMet,
    };
  });

  // Separate compulsory and optional for JAMB
  const compulsorySubjects = comparisonData.filter(s => s.isCompulsory);
  const optionalSubjects = comparisonData.filter(s => !s.isCompulsory);

  const displayData = type === 'jamb'
    ? [...compulsorySubjects, ...optionalSubjects]
    : comparisonData;

  return (
    <div className="rp-subject-table">
      <div className="rp-subject-table-title">{title}</div>
      <div className="rp-subject-table-header">
        <div>Subject</div>
        <div>Requirement</div>
        <div>Your Result</div>
        <div>Status</div>
      </div>
      {displayData.map((item, idx) => (
        <div key={idx} className={`rp-subject-table-row ${item.isMet ? 'met-row' : 'missed-row'}`}>
          <div className="rp-subject-name">
            {item.isCompulsory && type === 'jamb' && (
              <span className="required-badge" title="Compulsory">*</span>
            )}
            {item.subject}
          </div>
          <div className="rp-subject-required">{item.required}</div>
          <div className="rp-subject-student">{item.studentResult}</div>
          <div className={`rp-subject-status ${item.isMet ? 'met' : 'missed'}`}>
            {item.isMet ? '✓' : '✗'}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── ResultPanel ──────────────────────────────────────────────────────────────
interface ResultPanelProps {
  result: CheckResult | null
  checking: boolean
  onRecheck: () => void
}

export function ResultPanel({ result, checking, onRecheck }: ResultPanelProps) {
  const STATUS = {
    eligible: { label: 'Eligible', symbol: '✓', color: '#15803d', bg: '#f0fdf4', border: '#d1fae5' },
    partial: { label: 'Partially Eligible', symbol: '~', color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
    not_eligible: { label: 'Not Eligible', symbol: '✗', color: '#b91c1c', bg: '#fef2f2', border: '#fecaca' },
  }

  const cfg = result ? STATUS[result.eligibilityStatus] : null
  const jambScore = result?.checks?.cutoff?.details?.jambScore ?? 0

  // Build a plain-text summary for typing animation
  const summaryText = result
    ? result.eligibilityStatus === 'eligible'
      ? `Based on the information provided, you meet the eligibility requirements for ${result.course?.name ?? 'this course'}${result.school ? ' at ' + result.school.name : ''}. Your JAMB score of ${jambScore} meets the cutoff${result.finalCutoff ? ' of ' + result.finalCutoff : ''}, your subject combination matches, and your O'Level results satisfy the minimum requirements.`
      : result.eligibilityStatus === 'partial'
        ? `You partially meet the requirements for ${result.course?.name ?? 'this course'}. Some conditions are satisfied, but there are areas that need attention. Review the breakdown below to understand exactly what failed and consider addressing those gaps before applying.`
        : `Unfortunately, you do not currently meet the eligibility requirements for ${result.course?.name ?? 'this course'}${result.school ? ' at ' + result.school.name : ''}. Review the breakdown below to see which specific requirements were not met.`
    : ''

  const { displayed, done } = useTyping(summaryText, 16, !!result)

  return (
    <>
      <style>{`
        @keyframes rp-slideup { from { opacity:0; transform:translateY(6px) } to { opacity:1; transform:translateY(0) } }
        @keyframes rp-blink { 0%,100% { opacity:1 } 50% { opacity:0 } }

        .rp-root { height:100%; display:flex; flex-direction:column; font-family:'DM Sans',sans-serif; }

        /* Header */
        .rp-header { padding:12px 16px; border-bottom:1px solid #e2e2dd; display:flex; align-items:center; justify-content:space-between; flex-shrink:0; }
        .rp-header-title { font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:0.07em; color:#7a7772; }
        .rp-recheck-btn { font-size:12px; color:#2563eb; background:none; border:none; cursor:pointer; padding:0; font-family:inherit; }
        .rp-recheck-btn:hover { text-decoration:underline; }

        /* Body */
        .rp-body { flex:1; overflow-y:auto; }

        /* Status hero */
        .rp-status-hero { padding:20px 20px 16px; border-bottom:1px solid #e2e2dd; }
        .rp-status-badge { display:inline-flex; align-items:center; gap:7px; padding:5px 12px; border:1px solid; border-radius:2px; font-size:13px; font-weight:600; margin-bottom:12px; }
        .rp-status-course { font-size:14px; font-weight:600; color:#1a1917; margin-bottom:2px; }
        .rp-status-school { font-size:12px; color:#7a7772; }

        /* AI summary */
        .rp-summary { padding:16px 20px; border-bottom:1px solid #e2e2dd; }
        .rp-summary-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.07em; color:#7a7772; margin-bottom:8px; }
        .rp-summary-text { font-size:13px; color:#1a1917; line-height:1.65; font-weight:300; }
        .rp-cursor { display:inline-block; width:2px; height:13px; background:#2563eb; margin-left:1px; vertical-align:middle; animation:rp-blink 0.8s step-end infinite; }

        /* Score */
        .rp-score-section { padding:16px 20px; border-bottom:1px solid #e2e2dd; }
        .rp-score-section-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.07em; color:#7a7772; margin-bottom:12px; }
        .rp-score-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:1px; background:#e2e2dd; border:1px solid #e2e2dd; border-radius:2px; overflow:hidden; margin-bottom:12px; }
        .rp-score-cell { background:#fff; padding:10px 12px; }
        .rp-score-cell-label { font-size:10px; color:#7a7772; margin-bottom:3px; }
        .rp-score-cell-val { font-size:20px; font-weight:600; color:#1a1917; font-variant-numeric:tabular-nums; }

        .rp-scorebar { display:flex; flex-direction:column; gap:5px; }
        .rp-scorebar-track { position:relative; height:6px; background:#f0ede8; border-radius:1px; overflow:visible; }
        .rp-scorebar-fill { height:100%; border-radius:1px; transition:width 0.8s cubic-bezier(0.4,0,0.2,1); }
        .rp-scorebar-cutoff { position:absolute; top:50%; transform:translateY(-50%); width:1px; height:14px; background:#1a1917; }
        .rp-scorebar-cutoff-label { position:absolute; bottom:calc(100% + 4px); left:50%; transform:translateX(-50%); font-size:10px; color:#7a7772; white-space:nowrap; }
        .rp-scorebar-labels { display:flex; justify-content:space-between; font-size:11px; color:#7a7772; }

        /* Gates */
        .rp-gates { padding:16px 20px; display:flex; flex-direction:column; gap:6px; border-bottom:1px solid #e2e2dd; }
        .rp-gates-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.07em; color:#7a7772; margin-bottom:4px; }
        .rp-gate-row { border:1px solid #e2e2dd; border-radius:2px; overflow:hidden; }
        .rp-gate-row.pass { border-color:#d1fae5; }
        .rp-gate-row.fail { border-color:#fecaca; }
        .rp-gate-header { display:flex; align-items:center; gap:10px; padding:10px 12px; width:100%; background:none; border:none; cursor:pointer; text-align:left; }
        .rp-gate-row.pass .rp-gate-header { background:#f0fdf4; }
        .rp-gate-row.fail .rp-gate-header { background:#fef2f2; }
        .rp-gate-badge { width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; flex-shrink:0; }
        .rp-gate-badge.pass { background:#15803d; color:#fff; }
        .rp-gate-badge.fail { background:#b91c1c; color:#fff; }
        .rp-gate-header-text { flex:1; min-width:0; }
        .rp-gate-label { display:block; font-size:13px; font-weight:500; color:#1a1917; }
        .rp-gate-msg   { display:block; font-size:11px; color:#7a7772; margin-top:1px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .rp-gate-toggle { font-size:14px; color:#7a7772; flex-shrink:0; }
        .rp-gate-body { padding:8px 12px 10px 42px; border-top:1px solid #e2e2dd; display:flex; flex-direction:column; gap:5px; }
        .rp-gate-item { font-size:12px; line-height:1.4; }
        .rp-gate-item.fail { color:#b91c1c; }
        .rp-gate-item.warn { color:#b45309; }
        .rp-gate-item.pass { color:#15803d; }

        /* Fail reasons */
        .rp-fails { padding:0 20px 16px; }
        .rp-fails-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.07em; color:#7a7772; margin-bottom:8px; }
        .rp-fail-item { display:flex; gap:8px; font-size:12px; color:#b91c1c; padding:6px 0; border-bottom:1px solid #fecaca; }
        .rp-fail-item:last-child { border-bottom:none; }
        .rp-fail-type { font-weight:600; text-transform:capitalize; }

        /* Actions */
        .rp-actions { padding:14px 20px; border-top:1px solid #e2e2dd; display:flex; gap:8px; flex-wrap:wrap; flex-shrink:0; }
        .rp-action-btn { flex:1; min-width:120px; padding:8px 12px; border:1px solid #e2e2dd; border-radius:3px; font-size:12px; font-weight:500; color:#1a1917; background:#fff; cursor:pointer; font-family:inherit; text-align:center; text-decoration:none; display:inline-block; transition:border-color 0.12s; }
        .rp-action-btn:hover { border-color:#2563eb; color:#2563eb; }
        .rp-action-btn.primary { background:#2563eb; color:#fff; border-color:#2563eb; }
        .rp-action-btn.primary:hover { background:#1d4ed8; border-color:#1d4ed8; }


        /* Add to your styles in ResultPanel */
        .rp-subject-table {
          border: 1px solid #e2e2dd;
          border-radius: 4px;
          overflow: hidden;
          margin-bottom: 16px;
        }

        .rp-subject-table-title {
          padding: 10px 12px;
          background: #f5f4f0;
          font-size: 12px;
          font-weight: 600;
          border-bottom: 1px solid #e2e2dd;
        }

        .rp-subject-table-header {
          display: grid;
          grid-template-columns: 2fr 1.5fr 2fr 0.8fr;
          background: #fafaf9;
          padding: 8px 12px;
          font-size: 11px;
          font-weight: 600;
          color: #7a7772;
          border-bottom: 1px solid #e2e2dd;
        }

        .rp-subject-table-row {
          display: grid;
          grid-template-columns: 2fr 1.5fr 2fr 0.8fr;
          padding: 8px 12px;
          font-size: 12px;
          border-bottom: 1px solid #f0ede8;
        }

        .rp-subject-table-row:last-child {
          border-bottom: none;
        }

        .required-badge {
          color: #e53e3e;
          font-weight: bold;
          margin-right: 4px;
        }

        .rp-subject-status.met {
          color: #15803d;
          font-weight: bold;
        }

        .rp-subject-status.missed {
          color: #b91c1c;
          font-weight: bold;
        }
      `}</style>

      <div className="rp-root">
        {/* Header */}
        <div className="rp-header">
          <span className="rp-header-title">Result</span>
          {result && <button className="rp-recheck-btn" onClick={onRecheck}>Check another →</button>}
        </div>

        {/* Body */}
        <div className="rp-body">
          {checking && <CheckingLoader />}
          {!checking && !result && <IdlePlaceholder />}

          {!checking && result && cfg && (
            <>
              {/* Status hero */}
              <div className="rp-status-hero" style={{ animation: 'rp-slideup 0.3s ease' }}>
                <div className="rp-status-badge" style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.border }}>
                  <span>{cfg.symbol}</span>
                  {cfg.label}
                </div>
                <div className="rp-status-course">{result.course?.name ?? 'Unknown Course'}</div>
                {result.school && <div className="rp-status-school">{result.school.name}</div>}
              </div>

              {/* AI summary */}
              <div className="rp-summary">
                <div className="rp-summary-label">Assessment</div>
                <div className="rp-summary-text">
                  {displayed}
                  {!done && <span className="rp-cursor" />}
                </div>
              </div>

              {/* Score */}
              {jambScore > 0 && result.finalCutoff && (
                <div className="rp-score-section" style={{ animation: 'rp-slideup 0.35s ease 0.1s both' }}>
                  <div className="rp-score-section-label">Score Overview</div>
                  <div className="rp-score-grid">
                    <div className="rp-score-cell">
                      <div className="rp-score-cell-label">Your score</div>
                      <div className="rp-score-cell-val">{jambScore}</div>
                    </div>
                    <div className="rp-score-cell">
                      <div className="rp-score-cell-label">Cutoff</div>
                      <div className="rp-score-cell-val">{result.finalCutoff}</div>
                    </div>
                    <div className="rp-score-cell">
                      <div className="rp-score-cell-label">Difference</div>
                      <div className="rp-score-cell-val" style={{ color: jambScore >= result.finalCutoff ? '#15803d' : '#b91c1c' }}>
                        {jambScore >= result.finalCutoff ? '+' : ''}{jambScore - result.finalCutoff}
                      </div>
                    </div>
                  </div>
                  <ScoreBar score={jambScore} cutoff={result.finalCutoff} />
                </div>
              )}

              {/* Gate breakdown */}
              {result.checks && (
                <div className="rp-gates">
                  <div className="rp-gates-label">Check Breakdown</div>

                  {result.checks.olevel && (
                    <GateRow
                      label="O'Level Requirements"
                      passed={result.checks.olevel.passed}
                      message={result.checks.olevel.message}
                      fails={result.checks.olevel.details?.fails}
                      warnings={result.checks.olevel.details?.warnings}
                      subjectDetails={result.courseRequirements?.olevel}
                      studentSubjects={result.studentData?.olevel}
                      subjectNames={Object.fromEntries(
                        result.courseRequirements?.olevel?.map(r => [r.subjectId, r.subjectName]) || []
                      )}
                      type="olevel"
                      delay={0}
                    />
                  )}

                  {result.checks.jamb && (
                    <GateRow
                      label="JAMB Subject Combination"
                      passed={result.checks.jamb.passed}
                      message={result.checks.jamb.message}
                      fails={result.checks.jamb.details?.fails}
                      subjectDetails={result.courseRequirements?.jamb}
                      studentSubjects={result.studentData?.jamb}
                      subjectNames={Object.fromEntries(
                        result.courseRequirements?.jamb?.map(r => [r.subjectId, r.subjectName]) || []
                      )}
                      type="jamb"
                      delay={180}
                    />
                  )}
                  {result.checks.cutoff && (
                    <GateRow
                      label="JAMB Cutoff Score"
                      passed={result.checks.cutoff.passed}
                      message={result.checks.cutoff.message}
                      fails={!result.checks.cutoff.passed ? [result.checks.cutoff.message] : []}
                      delay={360}
                    />
                  )}
                </div>
              )}

              {/* Fail reasons */}
              {result.checks?.failReasons?.length > 0 && (
                <div className="rp-fails" style={{ animation: 'rp-slideup 0.3s ease 0.5s both' }}>
                  <div className="rp-fails-label">Why you didn't qualify</div>
                  {result.checks.failReasons.map((r, i) => (
                    <div key={i} className="rp-fail-item">
                      <span className="rp-fail-type">{r.type}:</span>
                      <span>{r.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        {result && !checking && (
          <div className="rp-actions">
            <button className="rp-action-btn" onClick={() => { navigator.clipboard.writeText(window.location.href) }}>
              Copy link
            </button>
            <button className="rp-action-btn" onClick={onRecheck}>
              Check another
            </button>
            <a className="rp-action-btn primary" href="/dashboard/crosscheck/history">
              View history
            </a>
          </div>
        )}
      </div>
    </>
  )
}