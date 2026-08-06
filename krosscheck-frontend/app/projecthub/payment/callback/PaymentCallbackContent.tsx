// /src/app/projecthub/payment/callback/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { projecthubService } from '@/lib/services/projecthub.service'

export default function PaymentCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const verifyPayment = async () => {
      const reference = searchParams.get('reference')
      const orderId = searchParams.get('orderId')
      const paymentId = searchParams.get('paymentId')

      if (!reference) {
        setStatus('error')
        setMessage('No payment reference found')
        return
      }

      try {
        // ✅ Verify payment with backend
        const result = await projecthubService.payments.verify(reference)
        
        if (result.success) {
          setStatus('success')
          setMessage('Payment verified successfully!')
          
          // Redirect to order page after 3 seconds
          setTimeout(() => {
            const orderId = result.orderId
            if (orderId) {
              router.push(`/projecthub/orders/${orderId}`)
            } else {
              router.push('/projecthub/orders')
            }
          }, 3000)
        } else {
          setStatus('error')
          setMessage('Payment verification failed. Please contact support.')
        }
      } catch (err: any) {
        console.error('Payment verification error:', err)
        setStatus('error')
        setMessage(err.response?.data?.message || 'Payment verification failed')
      }
    }

    verifyPayment()
  }, [searchParams, router])

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <h2 className="text-lg font-semibold text-foreground">Verifying your payment...</h2>
        <p className="text-sm text-muted-foreground mt-2">Please wait while we confirm your payment.</p>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <CheckCircle2 className="h-16 w-16 text-emerald-500 mb-4" />
        <h2 className="text-xl font-bold text-foreground">Payment Successful! 🎉</h2>
        <p className="text-sm text-muted-foreground mt-2">{message}</p>
        <p className="text-xs text-muted-foreground mt-1">Redirecting to your order...</p>
        <Button asChild className="mt-6">
          <Link href="/projecthub/orders">View My Orders</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <AlertCircle className="h-16 w-16 text-destructive mb-4" />
      <h2 className="text-xl font-bold text-foreground">Payment Failed</h2>
      <p className="text-sm text-muted-foreground mt-2">{message}</p>
      <div className="flex gap-4 mt-6">
        <Button asChild variant="outline">
          <Link href="/projecthub">Back to Marketplace</Link>
        </Button>
        <Button asChild>
          <Link href="/support">Contact Support</Link>
        </Button>
      </div>
    </div>
  )
}