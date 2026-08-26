'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Icons } from '@/components/icons'
import { useAuth } from '@/contexts/AuthContext'
import { handleApiError } from '@/lib/utils/error-handler'

interface RegistrationFormProps {
  onSuccess: (email: string) => void
}

export default function RegistrationForm({ onSuccess }: RegistrationFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const { signup } = useAuth()

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    organization: '',
  })

  function handleInputChange(
    field: keyof typeof formData,
    value: string
  ) {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))

    // Clear previous error when user starts correcting the form
    setError('')
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    // ============================================================
    // CLIENT-SIDE VALIDATION
    // ============================================================

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    // ============================================================
    // SUBMIT
    // ============================================================

    setIsLoading(true)

    try {
      await signup({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        password: formData.password,
        organization: formData.organization.trim() || undefined,
      })

      // Registration succeeded
      onSuccess(formData.email.trim())
    } catch (err: unknown) {
      // ============================================================
      // CENTRALIZED API ERROR HANDLING
      // ============================================================

      const errorMessage = handleApiError(
        err,
        'Signup failed. Please try again.'
      ).message

      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full">
      {/* Mobile Logo */}
      <div className="lg:hidden flex justify-center mb-8">
        <div className="flex items-center space-x-3">
          <Icons.logo />
        </div>
      </div>

      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900">
          Create Account
        </h2>

        <p className="mt-2 text-sm text-gray-600">
          Join our community of educators
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg"
        >
          <div className="flex items-center">
            <Icons.alertCircle className="h-5 w-5 text-red-500 mr-2 flex-shrink-0" />

            <span className="text-sm text-red-600">
              {error}
            </span>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={onSubmit} className="space-y-6">
        {/* First Name + Last Name */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label
              htmlFor="firstName"
              className="text-sm font-medium text-gray-700"
            >
              First Name
            </Label>

            <Input
              id="firstName"
              type="text"
              required
              autoComplete="given-name"
              value={formData.firstName}
              onChange={(e) =>
                handleInputChange('firstName', e.target.value)
              }
              className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              placeholder="John"
              disabled={isLoading}
            />
          </div>

          <div>
            <Label
              htmlFor="lastName"
              className="text-sm font-medium text-gray-700"
            >
              Last Name
            </Label>

            <Input
              id="lastName"
              type="text"
              required
              autoComplete="family-name"
              value={formData.lastName}
              onChange={(e) =>
                handleInputChange('lastName', e.target.value)
              }
              className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              placeholder="Doe"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <Label
            htmlFor="email"
            className="text-sm font-medium text-gray-700"
          >
            Email Address
          </Label>

          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={formData.email}
            onChange={(e) =>
              handleInputChange('email', e.target.value)
            }
            className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            placeholder="john@example.com"
            disabled={isLoading}
          />
        </div>

        {/* Phone */}
        <div>
          <Label
            htmlFor="phone"
            className="text-sm font-medium text-gray-700"
          >
            Phone Number{' '}
            <span className="text-gray-400">(Optional)</span>
          </Label>

          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            value={formData.phone}
            onChange={(e) =>
              handleInputChange('phone', e.target.value)
            }
            className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            placeholder="08012345678"
            disabled={isLoading}
          />

          <p className="mt-1 text-xs text-gray-500">
            Add your phone number to receive important account updates.
          </p>
        </div>

        {/* Organization */}
        <div>
          <Label
            htmlFor="organization"
            className="text-sm font-medium text-gray-700"
          >
            Organization (Optional)
          </Label>

          <Input
            id="organization"
            type="text"
            value={formData.organization}
            onChange={(e) =>
              handleInputChange('organization', e.target.value)
            }
            className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            placeholder="University of Education"
            disabled={isLoading}
          />
        </div>

        {/* Password */}
        <div>
          <Label
            htmlFor="password"
            className="text-sm font-medium text-gray-700"
          >
            Password
          </Label>

          <Input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={formData.password}
            onChange={(e) =>
              handleInputChange('password', e.target.value)
            }
            className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            placeholder="••••••••"
            disabled={isLoading}
          />
        </div>

        {/* Confirm Password */}
        <div>
          <Label
            htmlFor="confirmPassword"
            className="text-sm font-medium text-gray-700"
          >
            Confirm Password
          </Label>

          <Input
            id="confirmPassword"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={(e) =>
              handleInputChange('confirmPassword', e.target.value)
            }
            className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            placeholder="••••••••"
            disabled={isLoading}
          />
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-[1.02]"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
              Creating Account...
            </>
          ) : (
            'Create Account'
          )}
        </Button>

        {/* Login Link */}
        <div className="text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}

            <Link
              href="/login"
              className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </form>
    </div>
  )
}