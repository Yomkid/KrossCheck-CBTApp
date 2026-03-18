'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check, Building2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'

export function OrgSelector() {
  const [isOpen, setIsOpen] = useState(false)
  const [switchingOrgId, setSwitchingOrgId] = useState<string | null>(null) // Track which org is being switched to
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { org: activeOrg, memberships, switchOrg, isLoading: authLoading } = useAuth()

  // Helper functions to safely access membership data
  const getOrgId = (membership: any): string => {
    return membership.org?.id || membership.orgId || ''
  }

  const getOrgName = (membership: any): string => {
    return membership.org?.name || membership.orgName || 'Unknown'
  }

  const getRoleDisplay = (membership: any): string => {
    if (!membership) return 'Member'
    
    if (membership.role?.name) {
      return membership.role.name
    }
    if (typeof membership.role === 'string') {
      return membership.role
    }
    return 'Member'
  }

  const getActiveOrgRole = (): string => {
    const membership = memberships.find(m => getOrgId(m) === activeOrg?.id)
    return getRoleDisplay(membership)
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const getInitials = (name: string) => {
    if (!name) return '?'
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const getOrgColor = (orgId: string) => {
    const colors = [
      'bg-blue-500',
      'bg-green-500',
      'bg-purple-500',
      'bg-orange-500',
      'bg-pink-500',
      'bg-indigo-500',
      'bg-teal-500',
      'bg-amber-500',
    ]
    const index = memberships.findIndex(m => getOrgId(m) === orgId) % colors.length
    return colors[index]
  }

  const handleOrgSwitch = async (orgId: string) => {
    // Don't do anything if already switching or if it's the current org
    if (switchingOrgId || orgId === activeOrg?.id) {
      setIsOpen(false)
      return
    }

    setSwitchingOrgId(orgId)
    try {
      await switchOrg(orgId)
      // Close dropdown after successful switch
      setIsOpen(false)
    } catch (error) {
      console.error('Failed to switch organization:', error)
    } finally {
      setSwitchingOrgId(null)
    }
  }

  if (!activeOrg || memberships.length === 0) return null

  return (
    <div className="mb-6" ref={dropdownRef}>
      {/* Active Org Button */}
      <Button
        variant="ghost"
        onClick={() => setIsOpen(!isOpen)}
        disabled={authLoading || switchingOrgId !== null}
        className="w-full justify-between p-3 h-auto hover:bg-slate-50/80 border border-slate-200/60 rounded-xl transition-all duration-200 group bg-white/50 backdrop-blur-sm"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Org Avatar */}
          <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${getOrgColor(activeOrg.id)} flex items-center justify-center text-white font-semibold text-sm shadow-sm`}>
            {switchingOrgId ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              getInitials(activeOrg.name)
            )}
          </div>
          
          {/* Org Info */}
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {activeOrg.name}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {getActiveOrgRole()}
            </p>
          </div>
        </div>

        {/* Chevron Icon */}
        <ChevronDown 
          className={`flex-shrink-0 h-4 w-4 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          } group-hover:text-slate-600`} 
        />
      </Button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute z-50 mt-1 w-full max-w-xs bg-white/95 backdrop-blur-xl border border-slate-200/60 rounded-xl shadow-lg shadow-black/5 overflow-hidden"
            style={{ position: 'absolute', width: 'calc(100% - 2rem)' }}
          >
            <div className="p-2">
              {/* Header */}
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Switch Organization
                </p>
              </div>

              {/* Organization List */}
              <div className="max-h-60 overflow-y-auto">
                {memberships.map((membership) => {
                  const membershipOrgId = getOrgId(membership)
                  const membershipOrgName = getOrgName(membership)
                  const membershipRole = getRoleDisplay(membership)
                  const isActive = membershipOrgId === activeOrg.id
                  const isSwitching = switchingOrgId === membershipOrgId
                  
                  return (
                    <button
                      key={membershipOrgId}
                      onClick={() => handleOrgSwitch(membershipOrgId)}
                      disabled={authLoading || switchingOrgId !== null}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all duration-200 ${
                        isActive 
                          ? 'bg-blue-50/80 border border-blue-200/60' 
                          : 'hover:bg-slate-50/80 border border-transparent'
                      } ${(authLoading || switchingOrgId !== null) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      {/* Org Avatar */}
                      <div className={`flex-shrink-0 w-8 h-8 rounded-lg ${getOrgColor(membershipOrgId)} flex items-center justify-center text-white font-medium text-xs shadow-sm`}>
                        {isSwitching ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          getInitials(membershipOrgName)
                        )}
                      </div>

                      {/* Org Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-sm font-medium truncate ${
                            isActive ? 'text-blue-900' : 'text-slate-900'
                          }`}>
                            {membershipOrgName}
                          </p>
                          {isActive && !isSwitching && (
                            <Check className="h-3 w-3 text-blue-600 flex-shrink-0" />
                          )}
                          {isSwitching && (
                            <span className="text-xs text-blue-600">Switching...</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate capitalize">
                          {membershipRole.toLowerCase()}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Footer */}
              <div className="px-3 py-2 border-t border-slate-100">
                <p className="text-xs text-slate-400 text-center">
                  {memberships.length} organization{memberships.length !== 1 ? 's' : ''} available
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}