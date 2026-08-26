'use client'

import { useState } from 'react'
import { referralAdminService } from '@/lib/services/referral.service'
import type { CommissionRule } from '@/types/referral'

interface CommissionRulesTableProps {
  rules: CommissionRule[]
  onChanged: () => void
}

export function CommissionRulesTable({ rules, onChanged }: CommissionRulesTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftValue, setDraftValue] = useState('')

  function startEdit(rule: CommissionRule) {
    setEditingId(rule.id)
    setDraftValue(String(rule.commissionValue))
  }

  async function saveEdit(id: string) {
    await referralAdminService.update(id, { commissionValue: Number(draftValue) })
    setEditingId(null)
    onChanged()
  }

  async function toggleActive(rule: CommissionRule) {
    await referralAdminService.update(rule.id, { isActive: !rule.isActive })
    onChanged()
  }

  if (rules.length === 0) {
    return <p className="text-sm text-muted-foreground">No commission rules yet — add one above.</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left text-muted-foreground">
            <th className="px-4 py-2 font-medium">Service</th>
            <th className="px-4 py-2 font-medium">Role</th>
            <th className="px-4 py-2 font-medium">Rate</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium" />
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => (
            <tr key={rule.id} className="border-b last:border-0">
              <td className="px-4 py-2">{rule.serviceKey}</td>
              <td className="px-4 py-2">{rule.referrerRole}</td>
              <td className="px-4 py-2">
                {editingId === rule.id ? (
                  <input
                    type="number"
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    className="w-20 rounded border px-2 py-0.5 text-sm"
                  />
                ) : (
                  `${rule.commissionValue}%`
                )}
              </td>
              <td className="px-4 py-2">
                <button
                  onClick={() => toggleActive(rule)}
                  className={rule.isActive ? 'text-green-600' : 'text-muted-foreground'}
                >
                  {rule.isActive ? 'Active' : 'Inactive'}
                </button>
              </td>
              <td className="px-4 py-2 text-right">
                {editingId === rule.id ? (
                  <button onClick={() => saveEdit(rule.id)} className="text-sm font-medium text-primary">
                    Save
                  </button>
                ) : (
                  <button
                    onClick={() => startEdit(rule)}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    Edit
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}