// /src/app/organizations/register/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { Loader2, Check } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { subscriptionService, Plan, getEntitlementValue } from '@/lib/services/subscriptions'
import { organizationService } from '@/lib/services/organizationService'

export default function RegisterOrganizationPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    subscriptionService
      .getPlansByProduct('PLATFORM_ORG')
      .then((data) => {
        const sorted = data.sort((a, b) => Number(a.price) - Number(b.price))
        setPlans(sorted)
        if (sorted.length > 0) setSelectedPlanId(sorted[0].id)
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load plans'))
      .finally(() => setLoading(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPlanId) return
    try {
      setSubmitting(true)
      setError(null)
      const result = await organizationService.registerWithPlan({ name, description, planId: selectedPlanId })
      if (result.payment?.authorization_url) {
        window.location.href = result.payment.authorization_url
      } else {
        window.location.href = `/orgs/${result.org.id}?welcome=true`
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register organization')
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl pb-10">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-foreground">Bring your school onto the platform</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a plan, tell us about your organization, and start enrolling students
        </p>
      </div>

      {error && <p className="mb-4 text-center text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {plans.map((plan) => {
          const maxStudents = getEntitlementValue<number | null>(plan, 'maxStudents', 0)
          const maxStaff = getEntitlementValue<number | null>(plan, 'maxStaff', 0)
          const maxSectors = getEntitlementValue<number | null>(plan, 'maxSectors', 0)
          const moduleAcademicRecords = getEntitlementValue(plan, 'moduleAcademicRecords', false)
          const moduleElearning = getEntitlementValue(plan, 'moduleElearning', false)
          const selected = selectedPlanId === plan.id

          return (
            <button
              type="button"
              key={plan.id}
              onClick={() => setSelectedPlanId(plan.id)}
              className={`flex flex-col rounded-xl border bg-card p-5 text-left transition-all ${
                selected ? 'border-primary ring-2 ring-primary/20' : 'hover:border-primary/40'
              }`}
            >
              <h2 className="text-sm font-semibold text-foreground">{plan.name}</h2>
              <p className="mt-2 text-2xl font-bold text-foreground">
                ₦{plan.price.toLocaleString()}
                <span className="text-xs font-normal text-muted-foreground">/month</span>
              </p>

              <ul className="mt-4 flex-1 space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                  {maxStudents === null ? 'Unlimited' : maxStudents} students
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                  {maxStaff === null ? 'Unlimited' : maxStaff} staff
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                  {maxSectors === null ? 'Unlimited' : maxSectors} exam sectors
                </li>
                {moduleAcademicRecords && (
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                    Academic records module
                  </li>
                )}
                {moduleElearning && (
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                    eLearning module
                  </li>
                )}
              </ul>

              {selected && (
                <span className="mt-4 rounded-full bg-primary/10 px-2.5 py-1 text-center text-[11px] font-medium text-primary">
                  Selected
                </span>
              )}
            </button>
          )
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-xl border bg-card p-5">
        <div>
          <label className="text-xs font-medium text-foreground">Organization name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1" />
        </div>
        <div>
          <label className="text-xs font-medium text-foreground">Description (optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <Button type="submit" disabled={submitting || !selectedPlanId} className="w-full rounded-full">
          {submitting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
          Continue to payment
        </Button>
      </form>
    </div>
  )
}