// app/(dashboard)/dashboard/permissions/page.tsx
'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { permissionService, Permission } from '@/lib/services/permissions.service';
import { usePermissions } from '@/hooks/usePermissions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import PermissionList from './components/PermissionList';
import PermissionForm from './components/PermissionForm';
import PermissionDeleteDialog from './components/PermissionDeleteDialog';
import RolePermissionManager from './components/RolePermissionManager';
import { Plus, RefreshCw } from 'lucide-react';

export default function PermissionsPage() {
    const { org: activeOrg } = useAuth();
    const { toast } = useToast();

    const { loading, permissions, refresh } = usePermissions(activeOrg?.id);
    const [openForm, setOpenForm] = useState(false);
    const [editing, setEditing] = useState<Permission | null>(null);
    const [openDelete, setOpenDelete] = useState(false);
    const [deleting, setDeleting] = useState<Permission | null>(null);

    const openCreate = () => {
        setEditing(null);
        setOpenForm(true);
    };

    const handleEdit = (p: Permission) => {
        setEditing(p);
        setOpenForm(true);
    };

    const handleDelete = (p: Permission) => {
        setDeleting(p);
        setOpenDelete(true);
    };

    return (
        <div className="container mx-auto p-6">
            <Card>
                <CardHeader className="flex items-center justify-between">
                    <div>
                        <CardTitle>Permissions</CardTitle>
                        <div className="text-sm text-gray-600">Manage system & org permissions</div>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => refresh()}>
                            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
                        </Button>
                        <Button onClick={openCreate}>
                            <Plus className="h-4 w-4 mr-2" /> New Permission
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <PermissionList
                        loading={loading}
                        system={permissions.system}
                        org={permissions.org}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onRefresh={() => refresh()}
                    />

                    <div className="mt-6">
                        <RolePermissionManager orgId={activeOrg?.id} />
                    </div>
                </CardContent>
            </Card>

            {openForm && (
                <PermissionForm
                    permission={editing}
                    orgId={activeOrg?.id}
                    onClose={() => setOpenForm(false)}
                    onSaved={() => { setOpenForm(false); refresh(); }}
                />
            )}

            {openDelete && deleting && (
                <PermissionDeleteDialog
                    permission={deleting}
                    orgId={activeOrg?.id}
                    onClose={() => setOpenDelete(false)}
                    onDeleted={() => { setOpenDelete(false); refresh(); }}
                />
            )}
        </div>
    );
}
