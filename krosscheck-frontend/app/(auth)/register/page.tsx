// app/(auth)/signup/page.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Icons } from '@/components/icons'
import { useAuth } from '@/contexts/AuthContext'

export default function SignupPage() {
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const { signup } = useAuth()
    const router = useRouter()

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: '',
        organization: '',
    })

    async function onSubmit(event: React.FormEvent) {
        event.preventDefault()
        setError('')

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match')
            return
        }

        setIsLoading(true)

        try {
            await signup({
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: formData.email,
                password: formData.password,
                organization: formData.organization || undefined,
            })
            router.push('/dashboard')
        } catch (error: any) {
            setError(error.message)
        } finally {
            setIsLoading(false)
        }
    }


    function handleInputChange(field: string, value: string) {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-4 py-12">
            <div className="max-w-md w-full space-y-8">
                {/* Header */}
                <div className="text-center">
                    <Link href="/" className="inline-flex items-center space-x-2 mb-8">
                        <Icons.logo />
                    </Link>
                    <h2 className="text-3xl font-bold text-slate-800">Create your account</h2>
                    <p className="mt-2 text-sm text-slate-600">
                        Join thousands of educators using KrossCheck
                    </p>
                </div>

                {/* Signup Form */}
                <form onSubmit={onSubmit} className="mt-8 space-y-6">
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="firstName" className="text-slate-700">
                                    First name
                                </Label>
                                <Input
                                    id="firstName"
                                    name="firstName"
                                    type="text"
                                    required
                                    value={formData.firstName}
                                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                                    className="mt-1 border-slate-300 focus:border-blue-500 focus:ring-blue-500"
                                    placeholder="First name"
                                />
                            </div>

                            <div>
                                <Label htmlFor="lastName" className="text-slate-700">
                                    Last name
                                </Label>
                                <Input
                                    id="lastName"
                                    name="lastName"
                                    type="text"
                                    required
                                    value={formData.lastName}
                                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                                    className="mt-1 border-slate-300 focus:border-blue-500 focus:ring-blue-500"
                                    placeholder="Last name"
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="email" className="text-slate-700">
                                Email address
                            </Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={formData.email}
                                onChange={(e) => handleInputChange('email', e.target.value)}
                                className="mt-1 border-slate-300 focus:border-blue-500 focus:ring-blue-500"
                                placeholder="Enter your email"
                            />
                        </div>

                        <div>
                            <Label htmlFor="organization" className="text-slate-700">
                                Organization (optional)
                            </Label>
                            <Input
                                id="organization"
                                name="organization"
                                type="text"
                                value={formData.organization}
                                onChange={(e) => handleInputChange('organization', e.target.value)}
                                className="mt-1 border-slate-300 focus:border-blue-500 focus:ring-blue-500"
                                placeholder="School or institution name"
                            />
                        </div>

                        <div>
                            <Label htmlFor="password" className="text-slate-700">
                                Password
                            </Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                required
                                value={formData.password}
                                onChange={(e) => handleInputChange('password', e.target.value)}
                                className="mt-1 border-slate-300 focus:border-blue-500 focus:ring-blue-500"
                                placeholder="Create a password"
                            />
                        </div>

                        <div>
                            <Label htmlFor="confirmPassword" className="text-slate-700">
                                Confirm password
                            </Label>
                            <Input
                                id="confirmPassword"
                                name="confirmPassword"
                                type="password"
                                required
                                value={formData.confirmPassword}
                                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                                className="mt-1 border-slate-300 focus:border-blue-500 focus:ring-blue-500"
                                placeholder="Confirm your password"
                            />
                        </div>
                    </div>

                    <div className="flex items-center">
                        <input
                            id="terms"
                            name="terms"
                            type="checkbox"
                            required
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                        />
                        <label htmlFor="terms" className="ml-2 block text-sm text-slate-600">
                            I agree to the{' '}
                            <Link href="/terms" className="text-blue-600 hover:text-blue-500">
                                Terms of Service
                            </Link>{' '}
                            and{' '}
                            <Link href="/privacy" className="text-blue-600 hover:text-blue-500">
                                Privacy Policy
                            </Link>
                        </label>
                    </div>

                    <Button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-700"
                        loading={isLoading}
                    >
                        {isLoading ? (
                            <>
                                <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                                Creating account...
                            </>
                        ) : (
                            'Create account'
                        )}
                    </Button>

                    <div className="text-center">
                        <p className="text-sm text-slate-600">
                            Already have an account?{' '}
                            <Link
                                href="/login"
                                className="font-medium text-blue-600 hover:text-blue-500"
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>
                </form>
            </div>
        </div>
    )
}