'use client'

import { useState } from 'react'

interface ReferralLinkCardProps {
  referralCode: string
  link: string
}

export function ReferralLinkCard({
  referralCode,
  link,
}: ReferralLinkCardProps) {
  const [copied, setCopied] =
    useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        link
      )

      setCopied(true)

      setTimeout(
        () => setCopied(false),
        2000
      )
    } catch {
      //
    }
  }

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join KrossCheck',
          text: 'Join KrossCheck using my referral link.',
          url: link,
        })

        return
      } catch {
        return
      }
    }

    await handleCopy()
  }

  return (
    <div className="rounded-lg border bg-card p-4 md:p-5">
      <div className="mb-3">
        <p className="font-medium">
          Your Referral Link
        </p>

        <p className="text-sm text-muted-foreground">
          Share this link with friends and
          earn when they make eligible
          payments.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-3 py-2.5 text-sm">
          {link}
        </code>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted sm:flex-none"
          >
            {copied
              ? 'Copied!'
              : 'Copy'}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex-1 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 sm:flex-none"
          >
            Share
          </button>
        </div>
      </div>

      <div className="mt-3 text-sm">
        <span className="text-muted-foreground">
          Referral code:
        </span>{' '}

        <span className="font-medium">
          {referralCode}
        </span>
      </div>
    </div>
  )
}