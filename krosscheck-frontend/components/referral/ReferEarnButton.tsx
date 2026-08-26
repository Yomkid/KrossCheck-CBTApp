'use client';

import { useState } from 'react';

interface ReferEarnButtonProps {
  referralCode: string;
  className?: string;
}

/**
 * Drop this on any page (sector page, course page, ProjectHub listing, etc).
 * It builds a link to the CURRENT page carrying the user's referral code,
 * so the link both attributes the referral AND deep-links the new visitor
 * to whatever page they were invited from.
 */
export function ReferEarnButton({ referralCode, className }: ReferEarnButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = `${window.location.origin}${window.location.pathname}?ref=${referralCode}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join me on KrossCheck', url });
      } catch {
        // User dismissed the native share sheet — not an error, do nothing.
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard denied — nothing more we can do without user interaction.
    }
  }

  return (
    <button
      onClick={handleShare}
      className={
        className ??
        'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-muted'
      }
    >
      {copied ? 'Link copied!' : 'Refer & Earn'}
    </button>
  );
}