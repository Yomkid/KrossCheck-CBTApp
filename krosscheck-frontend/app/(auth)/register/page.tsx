'use client'

import { useState } from 'react'
import BackgroundSide from './components/BackgroundSide'
import RegistrationForm from './components/RegistrationForm'
import SuccessMessage from './components/SuccessMessage'

export default function RegisterPage() {
  const [isSuccess, setIsSuccess] = useState(false)
  const [userEmail, setUserEmail] = useState('')

  const handleSuccess = (email: string) => {
    setUserEmail(email)
    setIsSuccess(true)
  }

  return (
    <div className="min-h-screen flex">
      {/* Background Side - Elegant Design */}
      <BackgroundSide />
      
      {/* Registration Form Section */}
      <div className="flex-1 flex items-center justify-center px-8 py-12 bg-white">
        <div className="w-full max-w-md">
          {isSuccess ? (
            <SuccessMessage email={userEmail} />
          ) : (
            <RegistrationForm onSuccess={handleSuccess} />
          )}
        </div>
      </div>
    </div>
  )
}