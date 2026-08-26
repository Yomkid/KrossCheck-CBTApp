'use client'

import { useEffect, useState } from 'react'
import { referralAdminService } from '@/lib/services/referral.service'
import type { CommissionRule } from '@/types/referral'
import { CommissionRuleForm } from '@/components/referral/CommissionRuleForm'
import { CommissionRulesTable } from '@/components/referral/CommissionRulesTable'
// Adjust this import to wherever your AuthContext actually lives.
import { useAuth } from '@/contexts/AuthContext'

export default function ReferralRulesAdminPage() {
  const { permissions } = useAuth()
  const [rules, setRules] = useState<CommissionRule[]>([])
  const [isLoading, setIsLoading] = useState(true)

  async function load() {
    try {
      const data = await referralAdminService.list()
      setRules(data)
    } catch (err) {
      console.error('Failed to load commission rules:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Match whatever permission name your backend AdminGuard actually checks.
  const isAllowed = permissions.includes('REFERRAL_ADMIN') || permissions.includes('MENU_SYSTEM_CREATE')

  if (!isAllowed) {
    return <p className="p-6 text-sm text-muted-foreground">You don't have access to this page.</p>
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Referral Commission Rules</h1>
        <p className="text-muted-foreground">
          Set the commission % per service and referrer role. Changes apply to future payments only —
          past earnings keep the rate they were originally paid at.
        </p>
      </div>

      <CommissionRuleForm onCreated={load} />

      {isLoading ? (
        <div className="h-32 animate-pulse rounded-lg border bg-muted/40" />
      ) : (
        <CommissionRulesTable rules={rules} onChanged={load} />
      )}
    </div>
  )
}