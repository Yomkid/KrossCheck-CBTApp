import { useAuth } from '@/contexts/AuthContext'
import { useState, useEffect } from 'react'

export function useRequirePhone() {
  const { user, refreshProfile } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const requirePhone = (): boolean => {
    if (!user?.phone || user.phone.trim() === '') {
      setShowModal(true)
      return false
    }
    return true
  }

  const handlePhoneSaved = async () => {
    setIsLoading(true)
    await refreshProfile()
    setIsLoading(false)
    setShowModal(false)
  }

  return { 
    requirePhone, 
    showModal, 
    setShowModal,
    handlePhoneSaved,
    isLoading 
  }
}