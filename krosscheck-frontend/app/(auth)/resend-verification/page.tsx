'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Icons } from '@/components/icons'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { authService } from '@/lib/services/auth.service'
import { handleApiError } from '@/lib/utils/error-handler'

type Status = 'idle' | 'success' | 'error'

/** A small reusable message component */
function MessageBox({ status, message }: { status: Status; message: string }) {
  if (!message) return null
  const classes =
    status === 'success'
      ? 'bg-green-100 text-green-700 border border-green-200'
      : 'bg-red-100 text-red-700 border border-red-200'

  return (
    <div
      role={status === 'error' ? 'alert' : 'status'}
      className={`p-3 rounded-md text-sm ${classes}`}
    >
      {message}
    </div>
  )
}

export default function ResendVerificationPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)
    setMessage('')
    setStatus('idle')

    try {
      const result = await authService.resendVerificationEmail(email)
      setStatus('success')
      setMessage(
        result.message ||
        'Verification email sent successfully! Please check your inbox.'
      )
    } catch (error: unknown) {
      setStatus('error')
      const apiError = handleApiError(error, 'Failed to send verification email. Please try again.')
      setMessage(apiError.message)
    } finally {
      setIsLoading(false)
    }

  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value)
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <Card className="w-full max-w-md shadow-lg rounded-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Icons.logo aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl font-bold">Resend Verification Email</CardTitle>
          <CardDescription>
            Enter your email address to receive a new verification link
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={handleChange}
                required
                disabled={isLoading}
                className="border-slate-300 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <MessageBox status={status} message={message} />

            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send Verification Email'
              )}
            </Button>
          </form>

          <div className="text-center pt-4 border-t border-slate-200">
            <Link
              href="/login"
              className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
            >
              Back to Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
