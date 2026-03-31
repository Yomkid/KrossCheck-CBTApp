'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Upload, FileSpreadsheet, X, CheckCircle2, AlertCircle,
  Download, Info, ChevronDown, ChevronUp,
} from 'lucide-react';
import { userService } from '@/lib/services/users';
import { cn } from '@/lib/utils';

interface BulkImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string;
  onComplete: () => void;
}

interface ParsedRow {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  _error?: string;
}

interface ImportResult {
  success: number;
  failed: { row: number; email: string; error: string }[];
}

/* ── very light CSV parser (no deps) ── */
function parseCSV(text: string): string[][] {
  return text.trim().split('\n').map(line => {
    const cells: string[] = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; continue; }
      if (ch === ',' && !inQ) { cells.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  });
}

function rowsToUsers(rows: string[][]): ParsedRow[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.toLowerCase().replace(/\s+/g, ''));
  const col = (name: string) => {
    const aliases: Record<string, string[]> = {
      firstName:  ['firstname', 'first_name', 'first'],
      lastName:   ['lastname', 'last_name', 'last'],
      email:      ['email', 'emailaddress'],
      phone:      ['phone', 'phonenumber', 'mobile'],
      password:   ['password', 'pass'],
    };
    return headers.findIndex(h => (aliases[name] ?? [name]).includes(h));
  };

  const fIdx = col('firstName'), lIdx = col('lastName'), eIdx = col('email'),
        phIdx = col('phone'), pwIdx = col('password');

  return rows.slice(1).filter(r => r.some(Boolean)).map((r): ParsedRow => {
    const email = eIdx >= 0 ? r[eIdx] : undefined;
    if (!email && !r[fIdx]) return { _error: 'Missing required fields' };
    return {
      firstName: fIdx >= 0 ? r[fIdx] : undefined,
      lastName:  lIdx >= 0 ? r[lIdx] : undefined,
      email:     email,
      phone:     phIdx >= 0 ? r[phIdx] : undefined,
      password:  pwIdx >= 0 ? r[pwIdx] : 'TempPass@123',
    };
  });
}

export function BulkImportDialog({ open, onOpenChange, orgId, onComplete }: BulkImportDialogProps) {
  const [step, setStep]           = useState<'upload' | 'preview' | 'importing' | 'done'>('upload');
  const [dragging, setDragging]   = useState(false);
  const [file, setFile]           = useState<File | null>(null);
  const [parsed, setParsed]       = useState<ParsedRow[]>([]);
  const [progress, setProgress]   = useState(0);
  const [result, setResult]       = useState<ImportResult | null>(null);
  const [showErrors, setShowErr]  = useState(false);
  const inputRef                  = useRef<HTMLInputElement>(null);

  function reset() { setStep('upload'); setFile(null); setParsed([]); setProgress(0); setResult(null); }

  function readFile(f: File) {
    setFile(f);
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target?.result as string;
      const rows = parseCSV(text);
      setParsed(rowsToUsers(rows));
      setStep('preview');
    };
    reader.readAsText(f);
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) readFile(f);
  }, []);

  async function startImport() {
    setStep('importing');
    setProgress(0);
    const valid = parsed.filter(r => !r._error && (r.email || r.firstName));
    const failed: ImportResult['failed'] = [];
    let success = 0;

    for (let i = 0; i < valid.length; i++) {
      const row = valid[i];
      try {
        await userService.createUser(orgId, {
          email: row.email ?? `student-${Date.now()}-${i}@noemail.local`,
          password: row.password ?? 'TempPass@123',
          firstName: row.firstName,
          lastName: row.lastName,
          phone: row.phone,
        });
        success++;
      } catch (err: any) {
        failed.push({ row: i + 2, email: row.email ?? '—', error: err?.response?.data?.message ?? 'Failed' });
      }
      setProgress(Math.round(((i + 1) / valid.length) * 100));
    }

    setResult({ success, failed });
    setStep('done');
    if (success > 0) onComplete();
  }

  function downloadTemplate() {
    const csv = ['firstName,lastName,email,phone,password', 'Jane,Doe,jane@school.edu,+2348000000000,TempPass@123',
      'John,Smith,,+2348000000001,'].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'users-import-template.csv';
    a.click();
  }

  const valid = parsed.filter(r => !r._error);
  const invalid = parsed.filter(r => r._error);

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-[580px] p-0 overflow-hidden gap-0">
        <div className="h-1 bg-gradient-to-r from-teal-500 to-blue-500" />

        <div className="px-6 pt-5 pb-3">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-teal-50 flex items-center justify-center">
                <Upload className="h-4 w-4 text-teal-600" />
              </div>
              Bulk Import Members
            </DialogTitle>
          </DialogHeader>
        </div>

        {/* Step: upload */}
        {step === 'upload' && (
          <div className="px-6 pb-6 space-y-4">
            {/* drop zone */}
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={cn(
                'border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-3 py-12 cursor-pointer transition-colors',
                dragging ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50',
              )}
            >
              <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <FileSpreadsheet className="h-6 w-6 text-slate-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-slate-700">Drop your CSV file here</p>
                <p className="text-xs text-slate-400 mt-0.5">or click to browse · CSV, XLS, XLSX</p>
              </div>
              <input ref={inputRef} type="file" accept=".csv,.xls,.xlsx" className="hidden"
                onChange={e => e.target.files?.[0] && readFile(e.target.files[0])} />
            </div>

            {/* Info box */}
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700 space-y-1">
              <p className="font-medium flex items-center gap-1.5"><Info className="h-3.5 w-3.5" />CSV format guidelines</p>
              <ul className="list-disc list-inside space-y-0.5 text-blue-600">
                <li>Columns: <code className="bg-blue-100 px-1 rounded">firstName, lastName, email, phone, password</code></li>
                <li>Students without email: leave email column empty — a temp account will be created</li>
                <li>If password omitted, a default temporary password is assigned</li>
              </ul>
            </div>

            <div className="flex items-center justify-between pt-1">
              <Button variant="ghost" size="sm" className="text-xs text-slate-500 rounded-lg" onClick={downloadTemplate}>
                <Download className="h-3 w-3 mr-1.5" /> Download template
              </Button>
              <Button variant="outline" size="sm" className="rounded-lg border-slate-200" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Step: preview */}
        {step === 'preview' && (
          <div className="px-6 pb-6 space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs px-2.5 py-1 rounded-full font-medium">
                <CheckCircle2 className="h-3 w-3" /> {valid.length} valid
              </span>
              {invalid.length > 0 && (
                <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs px-2.5 py-1 rounded-full font-medium">
                  <AlertCircle className="h-3 w-3" /> {invalid.length} skipped
                </span>
              )}
              <span className="text-xs text-slate-400 ml-auto truncate max-w-[180px]">{file?.name}</span>
            </div>

            {/* preview table */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto max-h-56">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      {['First', 'Last', 'Email', 'Phone'].map(h => (
                        <th key={h} className="text-left px-3 py-2 font-medium text-slate-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {valid.slice(0, 20).map((r, i) => (
                      <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                        <td className="px-3 py-2 text-slate-700">{r.firstName ?? '—'}</td>
                        <td className="px-3 py-2 text-slate-700">{r.lastName ?? '—'}</td>
                        <td className="px-3 py-2 text-slate-500 truncate max-w-[140px]">{r.email ?? <span className="text-amber-500">no email</span>}</td>
                        <td className="px-3 py-2 text-slate-500">{r.phone ?? '—'}</td>
                      </tr>
                    ))}
                    {valid.length > 20 && (
                      <tr><td colSpan={4} className="px-3 py-2 text-center text-slate-400">+{valid.length - 20} more…</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" className="rounded-lg border-slate-200" onClick={reset}>
                <X className="h-3.5 w-3.5 mr-1.5" /> Change file
              </Button>
              <Button size="sm" disabled={valid.length === 0}
                className="rounded-lg bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700"
                onClick={startImport}>
                Import {valid.length} members
              </Button>
            </div>
          </div>
        )}

        {/* Step: importing */}
        {step === 'importing' && (
          <div className="px-6 pb-8 pt-2 flex flex-col items-center gap-5">
            <div className="h-14 w-14 rounded-2xl bg-blue-50 flex items-center justify-center">
              <Upload className="h-6 w-6 text-blue-500 animate-bounce" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-slate-800">Importing members…</p>
              <p className="text-xs text-slate-400 mt-0.5">{progress}% complete</p>
            </div>
            <div className="w-full">
              <Progress value={progress} className="h-2 rounded-full" />
            </div>
          </div>
        )}

        {/* Step: done */}
        {step === 'done' && result && (
          <div className="px-6 pb-6 space-y-4">
            <div className="flex flex-col items-center py-4 gap-3">
              <div className={cn('h-14 w-14 rounded-2xl flex items-center justify-center',
                result.success > 0 ? 'bg-emerald-50' : 'bg-red-50')}>
                {result.success > 0
                  ? <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                  : <AlertCircle className="h-7 w-7 text-red-500" />}
              </div>
              <div className="text-center">
                <p className="text-base font-bold text-slate-800">
                  {result.success > 0 ? `${result.success} members imported!` : 'Import failed'}
                </p>
                {result.failed.length > 0 && (
                  <p className="text-xs text-slate-400 mt-0.5">{result.failed.length} rows could not be imported</p>
                )}
              </div>
            </div>

            {result.failed.length > 0 && (
              <div>
                <button className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 mb-2"
                  onClick={() => setShowErr(s => !s)}>
                  {showErrors ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  {showErrors ? 'Hide' : 'Show'} failed rows
                </button>
                {showErrors && (
                  <div className="rounded-lg border border-red-100 overflow-hidden">
                    {result.failed.slice(0, 5).map((f, i) => (
                      <div key={i} className="flex items-center gap-3 px-3 py-2 border-b border-red-50 last:border-0 text-xs">
                        <span className="text-slate-400 w-12">Row {f.row}</span>
                        <span className="text-slate-600 flex-1 truncate">{f.email}</span>
                        <span className="text-red-500 truncate max-w-[160px]">{f.error}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" className="rounded-lg border-slate-200" onClick={reset}>
                Import more
              </Button>
              <Button size="sm" className="rounded-lg" onClick={() => { onOpenChange(false); reset(); }}>
                Done
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}