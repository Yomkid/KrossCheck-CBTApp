'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/system/switch';
import { Eye, EyeOff, User, Mail, Phone, Lock, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (userData: any) => Promise<void>;
}

/* password strength helper */
function strength(pw: string): { score: number; label: string; color: string } {
  let s = 0;
  if (pw.length >= 8)            s++;
  if (/[A-Z]/.test(pw))          s++;
  if (/[0-9]/.test(pw))          s++;
  if (/[^A-Za-z0-9]/.test(pw))   s++;
  const map = [
    { label: '',        color: 'bg-slate-200' },
    { label: 'Weak',    color: 'bg-red-400'   },
    { label: 'Fair',    color: 'bg-amber-400' },
    { label: 'Good',    color: 'bg-blue-400'  },
    { label: 'Strong',  color: 'bg-emerald-500'},
  ];
  return { score: s, ...map[s] };
}

export function CreateUserDialog({ open, onOpenChange, onSubmit }: CreateUserDialogProps) {
  const [loading, setLoading]   = useState(false);
  const [showPw, setShowPw]     = useState(false);
  const [noEmail, setNoEmail]   = useState(false);
  const [sendInvite, setSend]   = useState(true);
  const [error, setError]       = useState('');
  const [form, setForm]         = useState({
    email: '', password: '', firstName: '', lastName: '', phone: '',
  });

  const pw = strength(form.password);
  const f = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onSubmit({ ...form, sendInvite: !noEmail && sendInvite });
      setForm({ email: '', password: '', firstName: '', lastName: '', phone: '' });
      setNoEmail(false);
      setSend(true);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden gap-0">
        {/* header stripe */}
        <div className="h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />

        <div className="px-6 pt-5 pb-2">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-blue-50 flex items-center justify-center">
                <User className="h-4 w-4 text-blue-600" />
              </div>
              Add New Member
            </DialogTitle>
            <p className="text-xs text-slate-400 mt-1">Fill in the details below. Fields marked * are required.</p>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4">
          {/* Name row */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="First Name" icon={<User className="h-3.5 w-3.5" />}>
              <Input id="fn" value={form.firstName} placeholder="Jane"
                onChange={e => f('firstName', e.target.value)}
                className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
            </Field>
            <Field label="Last Name" icon={<User className="h-3.5 w-3.5" />}>
              <Input id="ln" value={form.lastName} placeholder="Doe"
                onChange={e => f('lastName', e.target.value)}
                className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
            </Field>
          </div>

          {/* No-email toggle */}
          <div className="flex items-center justify-between bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Info className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span className="text-xs text-amber-700 font-medium">Student has no email address</span>
            </div>
            <Switch checked={noEmail} onCheckedChange={v => { setNoEmail(v); if (v) f('email', ''); }} />
          </div>

          {/* Email */}
          {!noEmail && (
            <Field label="Email *" icon={<Mail className="h-3.5 w-3.5" />}>
              <Input id="email" type="email" required={!noEmail} value={form.email}
                placeholder="jane@school.edu"
                onChange={e => f('email', e.target.value)}
                className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
            </Field>
          )}

          {noEmail && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-500">
              A username-based login will be generated. The student can set a password later in-person.
            </div>
          )}

          {/* Password */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-700">Password *</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input id="pw" type={showPw ? 'text' : 'password'} required minLength={6}
                value={form.password} placeholder="Min. 6 characters"
                onChange={e => f('password', e.target.value)}
                className="pl-8 pr-9 h-9 text-sm border-slate-200 rounded-lg" />
              <button type="button" onClick={() => setShowPw(s => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            {form.password && (
              <div className="flex items-center gap-2 mt-1">
                <div className="flex gap-0.5 flex-1">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={cn('h-1 flex-1 rounded-full transition-colors',
                      i <= pw.score ? pw.color : 'bg-slate-200')} />
                  ))}
                </div>
                {pw.label && <span className="text-[11px] text-slate-500">{pw.label}</span>}
              </div>
            )}
          </div>

          {/* Phone */}
          <Field label="Phone" icon={<Phone className="h-3.5 w-3.5" />} optional>
            <Input id="phone" type="tel" value={form.phone} placeholder="+234 800 000 0000"
              onChange={e => f('phone', e.target.value)}
              className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
          </Field>

          {/* Send invite toggle */}
          {!noEmail && form.email && (
            <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-blue-700">Send invite email</p>
                  <p className="text-[11px] text-blue-500">User will receive a link to set their password</p>
                </div>
              </div>
              <Switch checked={sendInvite} onCheckedChange={setSend} />
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}
              className="rounded-lg border-slate-200 text-slate-600">
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={loading}
              className="rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 min-w-[100px]">
              {loading ? (
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating…
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Create Member
                </span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* tiny helper to wrap icon-inside-input pattern */
function Field({ label, icon, children, optional }: {
  label: string; icon: React.ReactNode; children: React.ReactNode; optional?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-slate-700 flex items-center gap-1">
        {label} {optional && <span className="text-slate-400 font-normal">(optional)</span>}
      </Label>
      <div className="relative">
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </span>
        {children}
      </div>
    </div>
  );
}