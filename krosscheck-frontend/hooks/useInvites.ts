// hooks/useInvites.ts
import { useEffect, useState } from "react"
import { inviteService } from "@/lib/services/inviteService"

export function useInvites(orgId: string) {
  const [invites, setInvites] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  async function fetchInvites() {
    setLoading(true)
    try {
      const data = await inviteService.listInvites(orgId)
      setInvites(data)
    } finally {
      setLoading(false)
    }
  }

  async function inviteUser(email: string, roleId?: string) {
    await inviteService.inviteUser(orgId, email, roleId)
    await fetchInvites()
  }

  async function cancelInvite(id: string) {
    await inviteService.cancelInvite(id)
    await fetchInvites()
  }

  useEffect(() => {
    if (orgId) fetchInvites()
  }, [orgId])

  return { invites, loading, inviteUser, cancelInvite }
}
