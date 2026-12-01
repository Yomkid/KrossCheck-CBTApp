'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { authService } from '@/lib/services/auth.service'
import { handleApiError } from '@/lib/utils/error-handler'

type Status = 'loading' | 'success' | 'error'

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<Status>('loading')
  const [message, setMessage] = useState<string>('')
  const [token, setToken] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(3)
  const router = useRouter()

  // ✅ client-only: access searchParams inside useEffect
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const t = params.get('token')
    setToken(t)
  }, [])

  const verifyEmail = useCallback(async (t: string) => {
    try {
      const result = await authService.verifyEmail(t)
      setStatus('success')
      setMessage(result.message || 'Email verified successfully!')
    } catch (err: unknown) {
      const errorMessage = handleApiError(err, 'Failed to verify email').message
      setStatus('error')
      setMessage(errorMessage)
    }
  }, [])

  // ✅ run verification after token is set
  useEffect(() => {
    if (!token) return
    verifyEmail(token)
  }, [token, verifyEmail])

  // ✅ countdown + redirect

  // Countdown + redirect after successful verification
  useEffect(() => {
    if (status !== 'success') return

    const interval = setInterval(() => {
      setCountdown(prev => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    const timer = setTimeout(() => {
      router.push('/login')
    }, 3000)

    return () => {
      clearInterval(interval)
      clearTimeout(timer)
    }
  }, [status, router])


  // ✅ show spinner while token is null
  if (!token && status !== 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Icons.spinner className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <Card className="w-full max-w-md shadow-lg border border-slate-200">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4" aria-label="App logo">
            <Icons.logo />
          </div>
          <CardTitle className="text-2xl font-bold">Email Verification</CardTitle>
          <CardDescription>
            {status === 'loading' ? 'Verifying your email...' : 'Email verification status'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {status === 'loading' && (
            <div className="text-center">
              <Icons.spinner className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-slate-600">
                Please wait while we verify your email address.
              </p>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center space-y-4" aria-live="polite">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <Icons.checkCircle className="h-6 w-6 text-green-600" />
              </div>
              <p className="text-green-700 font-medium">{message}</p>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-600 h-2 transition-all duration-1000"
                  style={{ width: `${(countdown / 3) * 100}%` }}
                />
              </div>
              <Button asChild className="w-full bg-blue-600 hover:bg-blue-700">
                <Link href="/login">Continue to Login</Link>
              </Button>
              <p className="text-xs text-slate-500">Redirecting in {countdown}s...</p>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <Icons.alertCircle className="h-6 w-6 text-red-600" />
              </div>
              <p className="text-red-600 font-medium">{message}</p>
              <div className="space-y-2">
                <Button asChild variant="outline" className="w-full">
                  <Link href="/resend-verification">Resend Verification Email</Link>
                </Button>
                <Button asChild className="w-full bg-blue-600 hover:bg-blue-700">
                  <Link href="/login">Back to Login</Link>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
