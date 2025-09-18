'use client'

import React from 'react'
import { useAuth } from '@/contexts/AuthContext'

export default function OrgSwitcher() {
  const { memberships, org, switchOrg, isLoading } = useAuth()

  if (isLoading) return <div>Loading organizations...</div>

  if (!memberships || memberships.length <= 1) return null // nothing to switch

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedOrgId = e.target.value
    if (selectedOrgId !== org?.id) {
      try {
        await switchOrg(selectedOrgId)
      } catch (err) {
        console.error('Failed to switch org:', err)
      }
    }
  }

  return (
    <select value={org?.id} onChange={handleChange}>
      {memberships.map((m) => (
        <option key={m.orgId} value={m.orgId}>
          {m.orgName} ({m.role.name})
        </option>
      ))}
    </select>
  )
}
