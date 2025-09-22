'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { membershipsService, Member } from '@/lib/services/memberships.service'
import { roleService } from '@/lib/services/roles.service'
import { useToast } from '@/components/ui/use-toast'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Trash, RefreshCw } from 'lucide-react'

export default function MembersPage() {
    const { org: activeOrg } = useAuth()
    const { toast } = useToast()
    const [members, setMembers] = useState<Member[]>([])
    const [roles, setRoles] = useState<{ id: string; name: string }[]>([])
    const [loading, setLoading] = useState(true)
    const [refresh, setRefresh] = useState(0)
    const [changing, setChanging] = useState<string | null>(null)

    const fetchData = async () => {
        if (!activeOrg?.id) return
        setLoading(true)
        try {
            const [membersRes, rolesRes] = await Promise.all([
                membershipsService.list(activeOrg.id),
                roleService.list(activeOrg.id),
            ])
            setMembers(membersRes)
            // FIX: rolesRes is already an array, no .items property
            setRoles(Array.isArray(rolesRes) ? rolesRes : [])
        } catch (err: any) {
            toast({
                title: 'Failed to load members',
                description: err.message,
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [activeOrg?.id, refresh])

    const handleRoleChange = async (memberId: string, roleId: string) => {
        if (!activeOrg?.id) return
        setChanging(memberId)
        try {
            await membershipsService.changeRole(activeOrg.id, memberId, roleId)
            toast({ title: 'Role updated' })
            setRefresh(r => r + 1)
        } catch (err: any) {
            toast({ title: 'Failed to update role', description: err.message, variant: 'destructive' })
        } finally {
            setChanging(null)
        }
    }

    const handleRemove = async (memberId: string) => {
        if (!activeOrg?.id) return
        if (!confirm('Remove this member?')) return
        try {
            await membershipsService.remove(activeOrg.id, memberId)
            toast({ title: 'Member removed' })
            setRefresh(r => r + 1)
        } catch (err: any) {
            toast({ title: 'Failed to remove member', description: err.message, variant: 'destructive' })
        }
    }

    if (loading) return <div className="p-4">Loading members...</div>

    return (
        <div className="p-4">
            <div className="flex justify-between mb-4">
                <h1 className="text-xl font-bold">Organization Members</h1>
                <Button onClick={() => setRefresh(r => r + 1)}>
                    <RefreshCw className="w-4 h-4 mr-2" /> Refresh
                </Button>
                <Button
                    variant="outline"
                    onClick={async () => {
                        if (!activeOrg?.id) return
                        if (!confirm('Are you sure you want to leave this org?')) return
                        try {
                            await membershipsService.leave(activeOrg.id)
                            toast({ title: 'You left the organization' })
                            // maybe redirect to org switcher
                        } catch (err: any) {
                            toast({ title: 'Failed to leave org', description: err.message, variant: 'destructive' })
                        }
                    }}
                >
                    Leave Organization
                </Button>

            </div>

            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Action</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {members.map(m => (
                        <TableRow key={m.id}>
                            <TableCell>{m.user.firstName} {m.user.lastName}</TableCell>
                            <TableCell>{m.user.email}</TableCell>
                            <TableCell>
                                <Select
                                    value={m.role?.id}
                                    onValueChange={(val) => handleRoleChange(m.id, val)}
                                >
                                    {/* FIX: Move disabled prop to SelectTrigger */}
                                    <SelectTrigger disabled={changing === m.id}>
                                        <SelectValue placeholder="Select role" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {roles.map(r => (
                                            <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </TableCell>
                            <TableCell>
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleRemove(m.id)}
                                >
                                    <Trash className="w-4 h-4 mr-1" /> Remove
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}