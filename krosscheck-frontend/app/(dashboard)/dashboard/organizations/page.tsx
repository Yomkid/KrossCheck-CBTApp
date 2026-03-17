"use client"

import { useEffect, useState } from "react"
import { organizationService, UserOrg } from "@/lib/services/organizationService"
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, Plus } from "lucide-react"

export default function OrganizationsPage() {
    const { org: activeOrg, switchOrg } = useAuth()
    const [orgs, setOrgs] = useState<UserOrg[]>([])
    const [loading, setLoading] = useState(false)
    const [newOrgName, setNewOrgName] = useState("")

    async function loadOrgs() {
        setLoading(true)
        try {
            const data = await organizationService.listUserOrgs()
            setOrgs(data)
        } finally {
            setLoading(false)
        }
    }

    async function handleCreate() {
        if (!newOrgName) return
        const created = await organizationService.createOrg({ name: newOrgName })
        setOrgs((prev) => [...prev, { org: created, role: { id: "", name: "Owner" }, membershipId: "", isDefault: false, status: "ACTIVE", joinedAt: new Date().toISOString() }])
        setNewOrgName("")
    }

    async function handleSwitch(orgId: string) {
        await switchOrg(orgId)
        loadOrgs()
    }

    useEffect(() => {
        loadOrgs()
    }, [])

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Plus className="h-5 w-5 text-primary" />
                        Create Organization
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex gap-2">
                    <Input
                        placeholder="Organization name"
                        value={newOrgName}
                        onChange={(e) => setNewOrgName(e.target.value)}
                    />
                    <Button onClick={handleCreate} disabled={!newOrgName}>
                        Create
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Your Organizations</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <Loader2 className="animate-spin h-5 w-5" />
                    ) : (
                        <ul className="space-y-3">
                            {orgs.map((m) => (
                                <li
                                    key={m.org.id}
                                    className={`flex items-center justify-between p-3 rounded-lg border ${activeOrg?.id === m.org.id ? "bg-primary/10" : "bg-muted/30"}`}
                                >
                                    <div>
                                        <p className="font-medium">{m.org.name}</p>
                                        <p className="text-sm text-muted-foreground">Role: {m.role.name}</p>
                                    </div>
                                    <Button
                                        variant={activeOrg?.id === m.org.id ? "destructive" : "outline"}
                                        size="sm"
                                        onClick={() => handleSwitch(m.org.id)}
                                    >
                                        {activeOrg?.id === m.org.id ? "Active" : "Switch"}
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
