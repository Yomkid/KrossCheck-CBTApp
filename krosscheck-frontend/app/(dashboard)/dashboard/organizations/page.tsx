"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
import { organizationService, UserOrg } from "@/lib/services/organizationService"
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Loader2, 
  Plus, 
  Building2, 
  CheckCircle2, 
  AlertCircle,
  Users,
  Calendar,
  Shield,
  Star,
  RefreshCw
} from "lucide-react"
import { formatDistanceToNow } from 'date-fns'

// Debounce function with proper typing
function debounce<T extends (...args: any[]) => any>(func: T, wait: number) {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export default function OrganizationsPage() {
  const { org: activeOrg, switchOrg, user } = useAuth()
  const [orgs, setOrgs] = useState<UserOrg[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [switchingOrgId, setSwitchingOrgId] = useState<string | null>(null)
  const [newOrgName, setNewOrgName] = useState("")
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [clickCount, setClickCount] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  // Load organizations with error handling
  async function loadOrgs(showRefreshing = false) {
    if (showRefreshing) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)
    
    try {
      const data = await organizationService.listUserOrgs()
      setOrgs(data)
    } catch (err: any) {
      setError(err.message || "Failed to load organizations")
      console.error("Error loading orgs:", err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // Initial load
  useEffect(() => {
    loadOrgs()
  }, [])

  // Create organization with validation
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!newOrgName.trim()) return
    
    setCreating(true)
    setCreateError(null)
    
    try {
      const created = await organizationService.createOrg({ 
        name: newOrgName.trim(),
        slug: newOrgName.trim().toLowerCase().replace(/\s+/g, '-')
      })
      
      // Add new org to the list
      setOrgs((prev) => [...prev, { 
        org: created, 
        role: { id: "owner", name: "Owner" }, 
        membershipId: `temp-${Date.now()}`, 
        isDefault: prev.length === 0, // Make default if first org
        status: "ACTIVE", 
        joinedAt: new Date().toISOString() 
      }])
      
      setNewOrgName("")
      
      // If this is the first org, automatically switch to it
      if (orgs.length === 0) {
        await handleSwitch(created.id)
      }
    } catch (err: any) {
      setCreateError(err.message || "Failed to create organization")
    } finally {
      setCreating(false)
    }
  }

  // Debounced switch function
  const debouncedSwitch = useCallback(
    debounce(async (orgId: string) => {
      setSwitchingOrgId(orgId)
      setError(null)
      
      try {
        await switchOrg(orgId)
        await loadOrgs(true) // Refresh the list after switching
      } catch (err: any) {
        setError(err.message || "Failed to switch organization")
        console.error("Failed to switch organization:", err)
      } finally {
        setSwitchingOrgId(null)
        setClickCount(0)
      }
    }, 300),
    [switchOrg]
  )

  const handleSwitch = (orgId: string) => {
    if (switchingOrgId || orgId === activeOrg?.id) return
    
    setClickCount(prev => prev + 1)
    debouncedSwitch(orgId)
  }

  // Sort organizations: active first, then by name
  const sortedOrgs = useMemo(() => {
    return [...orgs].sort((a, b) => {
      if (a.org.id === activeOrg?.id) return -1
      if (b.org.id === activeOrg?.id) return 1
      return a.org.name.localeCompare(b.org.name)
    })
  }, [orgs, activeOrg?.id])

  // Get role badge variant
  const getRoleVariant = (roleName: string) => {
    switch (roleName.toLowerCase()) {
      case 'owner':
        return 'destructive'
      case 'admin':
        return 'default'
      case 'member':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Organizations</h1>
          <p className="text-muted-foreground mt-1">
            Manage and switch between your organizations
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => loadOrgs(true)}
          disabled={refreshing}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Create Organization Card */}
      <Card className="border-2 border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Plus className="h-5 w-5 text-primary" />
            </div>
            Create New Organization
          </CardTitle>
          <CardDescription>
            Start a new organization to collaborate with your team
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  placeholder="Enter organization name"
                  value={newOrgName}
                  onChange={(e) => {
                    setNewOrgName(e.target.value)
                    setCreateError(null)
                  }}
                  disabled={creating}
                  className="w-full"
                  autoComplete="off"
                />
                {createError && (
                  <p className="text-sm text-destructive mt-2">{createError}</p>
                )}
              </div>
              <Button 
                type="submit" 
                disabled={!newOrgName.trim() || creating}
                className="min-w-[100px]"
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Creating...
                  </>
                ) : (
                  'Create'
                )}
              </Button>
            </div>
            
            {/* Character count and hint */}
            {newOrgName && (
              <p className="text-xs text-muted-foreground">
                {newOrgName.length}/50 characters
                {newOrgName.length < 3 && ' · Minimum 3 characters'}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Organizations List Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Your Organizations
              </CardTitle>
              <CardDescription>
                You have access to {orgs.length} organization{orgs.length !== 1 ? 's' : ''}
              </CardDescription>
            </div>
            
            {/* Multiple clicks warning */}
            {clickCount > 1 && (
              <Badge variant="outline" className="text-amber-600 border-amber-100 bg-amber-50">
                <AlertCircle className="h-3 w-3 mr-1" />
                Processing...
              </Badge>
            )}
          </div>
        </CardHeader>
        
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-10 w-10 animate-spin text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading your organizations...</p>
            </div>
          ) : orgs.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                <Building2 className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No organizations yet</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
                Create your first organization to start managing your team and projects
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedOrgs.map((membership) => {
                const isActive = activeOrg?.id === membership.org.id
                const isSwitching = switchingOrgId === membership.org.id
                const joinedDate = new Date(membership.joinedAt)
                const timeAgo = formatDistanceToNow(joinedDate, { addSuffix: true })
                
                return (
                  <div
                    key={membership.org.id}
                    className={`
                      group relative rounded-lg p-5 transition-all
                      ${isActive 
                        ? 'border-primary bg-primary/5 shadow-sm' 
                        : 'hover:border-muted-foreground/25 hover:bg-accent/50'
                      }
                      ${isSwitching ? 'opacity-70 pointer-events-none' : ''}
                    `}
                  >
                    {/* Active Indicator */}
                    {isActive && (
                      <div className="absolute -top-[1px] -right-[1px]">
                        <Badge className="rounded-tl-none rounded-br-none bg-primary">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Organization Info */}
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-lg">
                            {membership.org.name}
                          </h3>
                          {membership.isDefault && (
                            <Badge variant="outline" className="gap-1">
                              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
                              Default
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          {/* Role Badge */}
                          <Badge variant={getRoleVariant(membership.role.name)} className="gap-1">
                            <Shield className="h-3 w-3" />
                            {membership.role.name}
                          </Badge>

                          {/* Joined Date */}
                          <span className="text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            Joined {timeAgo}
                          </span>

                          {/* Status */}
                          <span className={`
                            flex items-center gap-1
                            ${membership.status === 'ACTIVE' ? 'text-green-600' : 'text-amber-600'}
                          `}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              membership.status === 'ACTIVE' ? 'bg-green-600' : 'bg-amber-600'
                            }`} />
                            {membership.status}
                          </span>
                        </div>

                        {/* Organization Slug */}
                        <p className="text-xs text-muted-foreground">
                          {membership.org.slug}
                        </p>
                      </div>

                      {/* Action Button */}
                      <Button
                        variant={isActive ? "outline" : "default"}
                        size="lg"
                        onClick={() => handleSwitch(membership.org.id)}
                        disabled={isSwitching || switchingOrgId !== null}
                        className={`
                          min-w-[100px] transition-all
                          ${isActive ? 'border-primary text-primary hover:bg-primary/10' : ''}
                        `}
                      >
                        {isSwitching ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Switching...
                          </>
                        ) : isActive ? (
                          'Current'
                        ) : (
                          'Switch'
                        )}
                      </Button>
                    </div>

                    {/* Switching Overlay */}
                    {isSwitching && (
                      <div className="absolute inset-0 bg-background/50 rounded-lg flex items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Footer */}
      {orgs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{orgs.length}</div>
              <p className="text-xs text-muted-foreground">Total Organizations</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">
                {orgs.filter(o => o.role.name === 'Owner').length}
              </div>
              <p className="text-xs text-muted-foreground">Owner Role</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">
                {orgs.filter(o => o.status === 'ACTIVE').length}
              </div>
              <p className="text-xs text-muted-foreground">Active Organizations</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}