'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'

interface PhoneCollectionModalProps {
  open: boolean
  onClose: () => void
  onSkip: () => void
  onSuccess?: () => void  // ← ADD THIS
}

export function PhoneCollectionModal({ 
  open, 
  onClose, 
  onSkip, 
  onSuccess 
}: PhoneCollectionModalProps) {
  const [phone, setPhone] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const { updateProfile, refreshProfile } = useAuth()

  const normalizePhoneNumber = (input: string): string => {
    const cleaned = input.replace(/\D/g, '')
    
    if (cleaned.length === 11 && cleaned.startsWith('0')) {
      return `+234${cleaned.slice(1)}`
    }
    
    if (cleaned.length === 13 && cleaned.startsWith('234')) {
      return `+${cleaned}`
    }
    
    if (cleaned.length === 14 && cleaned.startsWith('234')) {
      return `+${cleaned}`
    }
    
    if (input.startsWith('+')) {
      return input
    }
    
    if (cleaned.length === 11) {
      return `+234${cleaned.slice(1)}`
    }
    
    return input
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const normalized = normalizePhoneNumber(phone)
      await updateProfile({ phone: normalized })
      await refreshProfile()
      
      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess()
      }
      
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to save phone number. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onSkip()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Complete Your Profile</DialogTitle>
          <DialogDescription className="text-gray-600">
            Add your phone number to continue with this action.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 text-sm text-gray-600">
          <ul className="list-disc pl-5 space-y-1">
            <li>Exam updates and notifications</li>
            <li>Subscription reminders</li>
            <li>Important account alerts</li>
            <li>Required for subscriptions and payments</li>
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="phone-collection" className="text-sm font-medium">
              Phone Number <span className="text-red-500">*</span>
            </Label>
            <Input
              id="phone-collection"
              type="tel"
              placeholder="08012345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1"
              disabled={isLoading}
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              Enter a valid Nigerian phone number (e.g., 08012345678)
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onSkip}
              disabled={isLoading}
              className="w-full sm:w-auto order-2 sm:order-1"
            >
              Maybe Later
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !phone}
              className="w-full sm:w-auto order-1 sm:order-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white"
            >
              {isLoading ? 'Saving...' : 'Save & Continue'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}