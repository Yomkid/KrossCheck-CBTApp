'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ChevronRight, ShieldCheck, CreditCard, Wallet,
  Lock, CheckCircle2, BookOpen, Code2, Layers,
  AlertCircle, ArrowLeft, Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/system/separator'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { formatCurrency, cn } from '@/lib/utils/projecthub'
import { MOCK_PROJECTS } from '@/lib/api/mock-data'
import type { ProjectType } from '@/types/1projecthub'

// Mock wallet balance
const WALLET_BALANCE = 35000

type PaymentMethod = 'PAYSTACK' | 'WALLET'
type CheckoutStep = 'review' | 'pay' | 'success'

const CATEGORY_ICON = { ACADEMIC: BookOpen, PRACTICAL: Code2, HYBRID: Layers }
const CATEGORY_BG = { ACADEMIC: 'bg-blue-50', PRACTICAL: 'bg-emerald-50', HYBRID: 'bg-amber-50' }
const CATEGORY_ICON_COLOR = { ACADEMIC: 'text-blue-400', PRACTICAL: 'text-emerald-400', HYBRID: 'text-amber-400' }

export default function CheckoutPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const projectId = searchParams.get('project') ?? '1'
  const orderId = searchParams.get('order')

  // Get project details
  const project = MOCK_PROJECTS.find(p => p.id === projectId) ?? MOCK_PROJECTS[0]

  const [step, setStep] = useState<CheckoutStep>('review')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PAYSTACK')
  const [processing, setProcessing] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)

  const price = project.price
  const platformFee = Math.round(price * 0.2)
  const total = price // buyer pays full price; platform takes fee from creator's share
  const walletSufficient = WALLET_BALANCE >= total

  const Icon = CATEGORY_ICON[project.category as ProjectType]

  async function handlePay() {
    if (!agreedToTerms) return
    setProcessing(true)

    if (paymentMethod === 'WALLET') {
      // Deduct from wallet — instant
      await new Promise(r => setTimeout(r, 1500))
      setStep('success')
    } else {
      // In production: call projecthubService.payments.initiate(orderId, 'PAYSTACK')
      // then redirect to Paystack checkout URL
      await new Promise(r => setTimeout(r, 1200))
      // Simulate redirect back after payment
      setStep('success')
    }

    setProcessing(false)
  }

  if (step === 'success') {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-5">
        {/* Success icon */}
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 mx-auto">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground">Payment successful!</h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            Your payment of <strong>{formatCurrency(total)}</strong> has been received and held in escrow.
            You now have access to your project files.
          </p>
        </div>

        {/* Project summary */}
        <div className="rounded-xl border bg-card p-4 text-left space-y-3">
          <div className="flex items-center gap-3">
            <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg flex-shrink-0', CATEGORY_BG[project.category as ProjectType])}>
              <Icon className={cn('h-5 w-5', CATEGORY_ICON_COLOR[project.category as ProjectType])} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground line-clamp-2">{project.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {project.creator?.user?.firstName} {project.creator?.user?.lastName}
              </p>
            </div>
          </div>
          <Separator />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Amount paid</span>
            <span className="font-semibold text-foreground">{formatCurrency(total)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Escrow status</span>
            <span className="text-emerald-600 font-medium flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Held securely
            </span>
          </div>
        </div>

        {/* Next steps */}
        <div className="rounded-xl bg-muted/50 border p-4 text-left space-y-2.5">
          <p className="text-xs font-semibold text-foreground">What happens next?</p>
          {project.creator ? (
            // Custom order
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex items-start gap-2">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold flex-shrink-0 mt-0.5">1</span>
                <span>Your project room is now open — send the creator your full requirements</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold flex-shrink-0 mt-0.5">2</span>
                <span>The creator delivers the work within the agreed deadline</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold flex-shrink-0 mt-0.5">3</span>
                <span>You review, approve, and payment is released to the creator</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Your files are ready to download immediately. Go to your order to access them.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Button asChild className="w-full">
            <Link href="/projecthub/orders/ord-1">
              {project.creator ? 'Open project room' : 'Download files'} →
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/projecthub/orders">View all orders</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/projecthub/projects/${project.slug}`} className="hover:text-foreground line-clamp-1">
          {project.title}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">Checkout</span>
      </nav>

      <div>
        <h1 className="text-xl font-bold text-foreground">Complete your purchase</h1>
        <p className="text-sm text-muted-foreground mt-1">Your payment is held in escrow and only released when you approve the delivery.</p>
      </div>

      {/* Order summary */}
      <div className="rounded-2xl border bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Order summary</h2>

        {/* Project preview */}
        <div className="flex items-start gap-3">
          <div className={cn(
            'flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl',
            CATEGORY_BG[project.category as ProjectType],
          )}>
            <Icon className={cn('h-7 w-7', CATEGORY_ICON_COLOR[project.category as ProjectType])} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground leading-snug line-clamp-2">{project.title}</p>
            <div className="flex items-center gap-2 mt-1">
              <CategoryBadge category={project.category as ProjectType} />
              {project.institutionLevel && (
                <span className="text-[11px] text-muted-foreground">{project.institutionLevel}</span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <CreatorAvatar
                user={project.creator?.user}
                creatorId={project.creatorId}
                isVerified={project.creator?.isVerified}
                size="sm"
                showBadge={false}
              />
              <span className="text-xs text-muted-foreground">
                {project.creator?.user?.firstName} {project.creator?.user?.lastName}
              </span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Price breakdown */}
        <div className="space-y-2.5">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Project price</span>
            <span className="text-foreground">{formatCurrency(price)}</span>
          </div>
          {project.originalPrice && (
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Original price</span>
              <span className="text-muted-foreground line-through">{formatCurrency(project.originalPrice)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Escrow protection</span>
            <span className="text-emerald-600 text-xs font-medium">Included</span>
          </div>
          <Separator />
          <div className="flex justify-between text-base font-bold">
            <span className="text-foreground">Total</span>
            <span className="text-foreground">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      {/* Payment method */}
      <div className="rounded-2xl border bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Payment method</h2>

        <div className="space-y-2.5">
          {/* Paystack */}
          <button
            type="button"
            onClick={() => setPaymentMethod('PAYSTACK')}
            className={cn(
              'w-full flex items-start gap-3 rounded-xl border p-4 text-left transition-all',
              paymentMethod === 'PAYSTACK'
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'border-border hover:border-foreground/30',
            )}
          >
            <div className={cn(
              'flex h-5 w-5 items-center justify-center rounded-full border-2 flex-shrink-0 mt-0.5 transition-colors',
              paymentMethod === 'PAYSTACK' ? 'border-primary' : 'border-muted-foreground/30',
            )}>
              {paymentMethod === 'PAYSTACK' && (
                <div className="h-2.5 w-2.5 rounded-full bg-primary" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <CreditCard className="h-4 w-4 text-foreground" />
                <span className="text-sm font-medium text-foreground">Pay with card / bank transfer</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Debit card, USSD, bank transfer via Paystack. Safe and instant.
              </p>
            </div>
          </button>

          {/* Wallet */}
          <button
            type="button"
            onClick={() => setPaymentMethod('WALLET')}
            disabled={!walletSufficient}
            className={cn(
              'w-full flex items-start gap-3 rounded-xl border p-4 text-left transition-all',
              !walletSufficient && 'opacity-50 cursor-not-allowed',
              paymentMethod === 'WALLET'
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'border-border hover:border-foreground/30',
            )}
          >
            <div className={cn(
              'flex h-5 w-5 items-center justify-center rounded-full border-2 flex-shrink-0 mt-0.5 transition-colors',
              paymentMethod === 'WALLET' ? 'border-primary' : 'border-muted-foreground/30',
            )}>
              {paymentMethod === 'WALLET' && (
                <div className="h-2.5 w-2.5 rounded-full bg-primary" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-foreground" />
                  <span className="text-sm font-medium text-foreground">KrossCheck wallet</span>
                </div>
                <span className={cn(
                  'text-xs font-medium',
                  walletSufficient ? 'text-emerald-600' : 'text-rose-500',
                )}>
                  {formatCurrency(WALLET_BALANCE)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {walletSufficient
                  ? 'Instant payment from your wallet balance. No card needed.'
                  : `Insufficient balance — you need ${formatCurrency(total - WALLET_BALANCE)} more.`}
              </p>
              {!walletSufficient && (
                <Link href="/wallet/fund" className="text-xs text-primary hover:underline mt-1 block">
                  Top up wallet →
                </Link>
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Trust signals */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: ShieldCheck, label: 'Escrow protected', desc: 'Money held until you approve' },
          { icon: Lock, label: 'Secure payment', desc: 'SSL encrypted transaction' },
          { icon: AlertCircle, label: 'Dispute support', desc: 'We resolve any issues fairly' },
        ].map(t => (
          <div key={t.label} className="rounded-xl bg-muted/40 border p-3 text-center space-y-1">
            <t.icon className="h-4 w-4 text-muted-foreground mx-auto" />
            <p className="text-[11px] font-medium text-foreground">{t.label}</p>
            <p className="text-[10px] text-muted-foreground leading-tight">{t.desc}</p>
          </div>
        ))}
      </div>

      {/* Terms checkbox */}
      <label className="flex items-start gap-3 cursor-pointer">
        <div className="relative mt-0.5">
          <input
            type="checkbox"
            className="sr-only"
            checked={agreedToTerms}
            onChange={e => setAgreedToTerms(e.target.checked)}
          />
          <div className={cn(
            'h-4 w-4 rounded border-2 flex items-center justify-center transition-colors',
            agreedToTerms ? 'border-primary bg-primary' : 'border-muted-foreground/30',
          )}>
            {agreedToTerms && (
              <svg className="h-2.5 w-2.5 text-white" fill="none" viewBox="0 0 12 12">
                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </div>
        <span className="text-xs text-muted-foreground leading-relaxed">
          I agree to the{' '}
          <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>
          {' '}and{' '}
          <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
          . I understand my payment will be held in escrow and released to the creator only after I approve their delivery.
        </span>
      </label>

      {/* Pay button */}
      <div className="space-y-3">
        <Button
          className="w-full"
          size="lg"
          onClick={handlePay}
          disabled={processing || !agreedToTerms || (paymentMethod === 'WALLET' && !walletSufficient)}
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processing payment…
            </>
          ) : (
            <>
              <Lock className="h-4 w-4 mr-2" />
              Pay {formatCurrency(total)} securely
            </>
          )}
        </Button>

        <Button variant="ghost" className="w-full text-muted-foreground" asChild>
          <Link href={`/projecthub/projects/${project.slug}`}>
            <ArrowLeft className="h-3.5 w-3.5 mr-2" /> Back to project
          </Link>
        </Button>
      </div>

      {/* Bottom note */}
      <p className="text-center text-[11px] text-muted-foreground pb-4">
        <ShieldCheck className="h-3 w-3 inline mr-1 text-emerald-500" />
        Your payment is protected by KrossCheck escrow. You will not be charged until you confirm payment above.
      </p>
    </div>
  )
}