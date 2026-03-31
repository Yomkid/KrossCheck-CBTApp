'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Mail, Phone, Lock, Eye, EyeOff, AlertCircle, Save } from 'lucide-react';
import { User as UserType } from '@/lib/services/users';
import { cn } from '@/lib/utils';

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserType | null;
  onSubmit: (id: string, userData: any) => Promise<void>;
}

export function EditUserDialog({ open, onOpenChange, user, onSubmit }: EditUserDialogProps) {
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);
  const [error, setError]     = useState('');
  const [form, setForm]       = useState({ email: '', firstName: '', lastName: '', phone: '', password: '' });

  useEffect(() => {
    if (user) setForm({ email: user.email, firstName: user.firstName ?? '', lastName: user.lastName ?? '', phone: user.phone ?? '', password: '' });
  }, [user]);

  if (!user) return null;
  const f = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!user) return;
      const payload: any = { email: form.email, firstName: form.firstName, lastName: form.lastName, phone: form.phone };
      if (form.password) payload.password = form.password;
      await onSubmit(user.id, payload);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? 'Update failed.');
    } finally {
      setLoading(false);
    }
  }

  const initials = ((user.firstName?.[0] ?? '') + (user.lastName?.[0] ?? '')).toUpperCase() || user.email[0].toUpperCase();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden gap-0">
        <div className="h-1 bg-gradient-to-r from-violet-500 to-blue-500" />

        <div className="px-6 pt-5 pb-2">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-semibold shadow-sm">
                {initials}
              </div>
              <div>
                <p className="leading-none">Edit Member</p>
                <p className="text-xs text-slate-400 font-normal mt-0.5">{user.email}</p>
              </div>
            </DialogTitle>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700">First Name</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input value={form.firstName} placeholder="Jane"
                  onChange={e => f('firstName', e.target.value)}
                  className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700">Last Name</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input value={form.lastName} placeholder="Doe"
                  onChange={e => f('lastName', e.target.value)}
                  className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-700">Email *</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input type="email" required value={form.email} placeholder="jane@school.edu"
                onChange={e => f('email', e.target.value)}
                className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-700 flex items-center justify-between">
              Phone <span className="text-slate-400 font-normal">optional</span>
            </Label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input type="tel" value={form.phone} placeholder="+234 800 000 0000"
                onChange={e => f('phone', e.target.value)}
                className="pl-8 h-9 text-sm border-slate-200 rounded-lg" />
            </div>
          </div>

          {/* Optional password change */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-700 flex items-center justify-between">
              New Password <span className="text-slate-400 font-normal">leave blank to keep current</span>
            </Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input type={showPw ? 'text' : 'password'} value={form.password} minLength={6}
                placeholder="••••••••"
                onChange={e => f('password', e.target.value)}
                className="pl-8 pr-9 h-9 text-sm border-slate-200 rounded-lg" />
              <button type="button" onClick={() => setShowPw(s => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}
              className="rounded-lg border-slate-200 text-slate-600">
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={loading}
              className="rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 min-w-[100px]">
              {loading ? (
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving…
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Save className="h-3.5 w-3.5" /> Save Changes
                </span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}