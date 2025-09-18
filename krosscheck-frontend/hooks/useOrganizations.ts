// hooks/useOrganizations.ts
import { useEffect, useState } from "react"
import apiClient from "@/lib/api/client"

interface Organization {
  id: string
  name: string
  slug: string
  image?: string
  role?: string
}

interface OrgMembership {
  org: Organization
  membershipId: string
  role: string
}

export function useOrganizations() {
  const [orgs, setOrgs] = useState<OrgMembership[]>([])
  const [activeOrg, setActiveOrg] = useState<Organization | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchOrgs()
    fetchActiveOrg()
  }, [])

  const fetchOrgs = async () => {
    try {
      const res = await apiClient.get("/orgs", { withCredentials: true })
      setOrgs(res.data.list || res.data) // Handle both response formats
    } catch (error) {
      console.error("Failed to fetch organizations:", error)
      setOrgs([])
    }
  }

  const fetchActiveOrg = async () => {
    try {
      const res = await apiClient.get("/orgs/me", { withCredentials: true })
      setActiveOrg(res.data.org || res.data) // Handle both response formats
    } catch (error) {
      console.error("Failed to fetch active organization:", error)
      setActiveOrg(null)
    }
  }

  const switchOrg = async (orgId: string) => {
    setLoading(true)
    try {
      await apiClient.patch(`/orgs/${orgId}/switch`, {}, { withCredentials: true })
      
      // CRITICAL FIX: Immediately update activeOrg from local data
      // Find the organization we just switched to in our existing orgs list
      const newActiveOrg = orgs.find(membership => membership.org.id === orgId)?.org
      if (newActiveOrg) {
        setActiveOrg(newActiveOrg)
      } else {
        // If not found in local data, refetch from API
        await fetchActiveOrg()
      }
      
      return true
    } catch (error) {
      console.error("Failed to switch organization:", error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  return { orgs, activeOrg, switchOrg, loading }
}