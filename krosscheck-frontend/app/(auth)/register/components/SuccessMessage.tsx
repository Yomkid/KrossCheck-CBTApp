'use client'

import Link from 'next/link'
import { Icons } from '@/components/icons'

interface SuccessMessageProps {
    email: string
}

export default function SuccessMessage({ email }: SuccessMessageProps) {
    return (
        <div className="text-center space-y-6">
            {/* Success Icon */}
            <div className="flex justify-center">
                <div className="w-20 h-20 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                    <Icons.logo />
                </div>
            </div>

            {/* Success Message */}
            <div className="space-y-3">
                <h3 className="text-2xl font-bold text-gray-900">Check Your Email</h3>
                <p className="text-gray-600">
                    We've sent a verification link to{' '}
                    <span className="font-medium text-blue-600">{email}</span>
                </p>
                <p className="text-sm text-gray-500">
                    Please verify your email address to activate your account and start using KrossCheck.
                </p>
            </div>

            {/* Actions */}
            <div className="space-y-4">
                <Link
                    href="/login"
                    className="inline-flex items-center justify-center w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                    Go to Login
                </Link>

                <div className="text-sm text-gray-500">
                    Didn't receive the email?{' '}
                    <button className="text-blue-600 hover:text-blue-500 font-medium">
                        Resend verification
                    </button>
                </div>
            </div>
        </div>
    )
}