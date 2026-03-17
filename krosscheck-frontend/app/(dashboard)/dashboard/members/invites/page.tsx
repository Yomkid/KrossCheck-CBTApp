'use client'

import { useState } from "react"
import { useAuth } from '@/contexts/AuthContext'; // ✅ get activeOrg from context
import { useInvites } from "@/hooks/useInvites"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2, Mail, X } from "lucide-react"

export default function OrgInvites() {
    const { org: activeOrg } = useAuth();
    if (!activeOrg) {
        return <p className="text-center text-muted-foreground">No active organization selected</p>
    }

    const { invites, inviteUser, cancelInvite, loading } = useInvites(activeOrg.id)

    const [email, setEmail] = useState("")

    async function handleInvite() {
        if (!email) return
        await inviteUser(email)
        setEmail("")
    }

    return (
        <Card className="max-w-2xl mx-auto shadow-md">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                    <Mail className="h-5 w-5 text-primary" />
                    Organization Invites
                </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* Invite form */}
                <div className="flex gap-2">
                    <Input
                        type="email"
                        placeholder="Enter user email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading}
                    />
                    <Button onClick={handleInvite} disabled={!email || loading}>
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Invite"}
                    </Button>
                </div>

                {/* Invites list */}
                {loading && <p className="text-sm text-muted-foreground">Loading...</p>}

                {invites.length > 0 ? (
                    <ul className="space-y-3">
                        {invites.map((inv) => (
                            <li
                                key={inv.id}
                                className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                            >
                                <div>
                                    <p className="font-medium">{inv.email}</p>
                                    <Badge
                                        variant={
                                            inv.status === "pending"
                                                ? "secondary"
                                                : inv.status === "accepted"
                                                    ? "success"
                                                    : "destructive"
                                        }
                                    >
                                        {inv.status}
                                    </Badge>
                                </div>
                                {inv.status === "pending" && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => cancelInvite(inv.id)}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-muted-foreground italic">
                        No invites yet. Send one above.
                    </p>
                )}
            </CardContent>
        </Card>
    )
}
