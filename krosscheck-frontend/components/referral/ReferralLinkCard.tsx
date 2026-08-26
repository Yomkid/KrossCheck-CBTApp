'use client';

import { useState } from 'react';

interface ReferralLinkCardProps {
  referralCode: string;
  link: string;
}

export function ReferralLinkCard({ referralCode, link }: ReferralLinkCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard permissions denied — fail silently, link is still visible/selectable
    }
  }

  return (
    <div className="rounded-lg border p-4">
      <p className="mb-1 text-sm text-muted-foreground">Your referral link</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 truncate rounded bg-muted px-3 py-2 text-sm">{link}</code>
        <button
          onClick={handleCopy}
          className="shrink-0 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Code: {referralCode}</p>
    </div>
  );
}