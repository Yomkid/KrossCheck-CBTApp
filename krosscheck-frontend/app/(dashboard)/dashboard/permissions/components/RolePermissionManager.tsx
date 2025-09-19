// app/(dashboard)/dashboard/permissions/components/RolePermissionManager.tsx
'use client';

import { useEffect, useState } from 'react';
import { permissionService, Permission } from '@/lib/services/permissions.service';
import { roleService } from '@/lib/services/roles.service'; // assume you already have this
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

interface Props {
    orgId?: string;
}

export default function RolePermissionManager({ orgId }: Props) {
    const { toast } = useToast();
    const [roles, setRoles] = useState<any[]>([]);
    const [allPerms, setAllPerms] = useState<Permission[]>([]);
    const [rolePermIds, setRolePermIds] = useState<string[]>([]);
    const [selectedRole, setSelectedRole] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!orgId) return;
        (async () => {
            try {
                const r = await roleService.list(orgId); // returns array of roles
                setRoles(r);
                const perms = await permissionService.list(orgId);
                setAllPerms([...(perms.system || []), ...(perms.org || [])]);
            } catch (err) {
                console.error(err);
            }
        })();
    }, [orgId]);

    useEffect(() => {
        if (!selectedRole || !orgId) return;
        (async () => {
            setLoading(true);
            try {
                const assigned = await permissionService.listRolePermissions(orgId, selectedRole);
                setRolePermIds(assigned.map((p) => p.id));
            } finally {
                setLoading(false);
            }
        })();
    }, [selectedRole, orgId]);

    const toggle = async (permId: string) => {
        if (!selectedRole || !orgId) return;
        try {
            if (rolePermIds.includes(permId)) {
                await permissionService.removePermissionFromRole(orgId, selectedRole, permId);
                setRolePermIds((s) => s.filter((id) => id !== permId));
            } else {
                await permissionService.assignPermission(orgId, selectedRole, permId);
                setRolePermIds((s) => [...s, permId]);
            }
        } catch (err: any) {
            toast({ title: 'Action failed', description: err.response?.data?.message || 'Please try again', variant: 'destructive' });
        }
    };

    return (
        <div className="p-4 border rounded">
            <h3 className="font-semibold mb-2">Assign Permissions to Role</h3>

            <div className="mb-3">
                <Select onValueChange={(v) => setSelectedRole(v)} value={selectedRole ?? ''}>
                    <SelectTrigger className="w-64">
                        <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                        {roles.map((r) => (
                            <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {!selectedRole ? (
                <div className="text-sm text-gray-500">Pick a role to manage its permissions</div>
            ) : loading ? (
                <div>Loading role permissions...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {allPerms.map((p) => (
                        <label key={p.id} className="flex items-center gap-2 p-2 border rounded">
                            <Checkbox checked={rolePermIds.includes(p.id)} onCheckedChange={() => toggle(p.id)} />
                            <div className="text-sm">
                                <div className="font-mono">{p.name}</div>
                                <div className="text-xs text-gray-600">{p.description}</div>
                            </div>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
