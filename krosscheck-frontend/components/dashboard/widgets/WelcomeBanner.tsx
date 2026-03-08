'use client';

// components/dashboard/widgets/WelcomeBanner.tsx
// Banner adapts colour based on isSystemOrg (cosmetic only).
// Role name shown as a display badge — never used to gate anything.

import { Building2, Shield, User } from 'lucide-react';
import { ResolvedIdentity } from '@/lib/services/dashboard.service';

interface Props {
  greeting:   string;
  firstName:  string;
  orgName?:   string;
  identity:   ResolvedIdentity;
}

export function WelcomeBanner({ greeting, firstName, orgName, identity }: Props) {
  const isSystem = identity.isSystemOrg;

  const bg    = isSystem
    ? 'bg-gradient-to-r from-violet-600 to-indigo-600'
    : 'bg-gradient-to-r from-slate-700 to-slate-900';

  const Icon  = isSystem ? Shield : orgName ? Building2 : User;

  return (
    <div className={`${bg} rounded-2xl px-6 py-5 text-white shadow-md`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-white/60 text-sm font-medium tracking-wide uppercase">
            {greeting}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5 leading-tight">
            {firstName}
          </h1>
          {orgName && (
            <div className="flex items-center gap-1.5 mt-1.5 text-white/70 text-sm">
              <Building2 className="h-3.5 w-3.5" />
              <span>{orgName}</span>
            </div>
          )}
        </div>

        {identity.activeRoleName && (
          <div className="self-start sm:self-auto flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-sm font-medium text-white">
            <Icon className="h-3.5 w-3.5" />
            {identity.activeRoleName}
          </div>
        )}
      </div>
    </div>
  );
}