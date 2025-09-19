// app/(dashboard)/dashboard/permissions/components/PermissionDeleteDialog.tsx
'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { permissionService, Permission } from '@/lib/services/permissions.service';

interface Props {
    permission: Permission;
    orgId?: string;
    onClose: () => void;
    onDeleted: () => void;
}

export default function PermissionDeleteDialog({ permission, orgId, onClose, onDeleted }: Props) {
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handleDelete = async () => {
        if (!orgId) return;
        setLoading(true);
        try {
            await permissionService.remove(orgId, permission.id);
            toast({ title: 'Deleted', description: `${permission.name} deleted` });
            onDeleted();
        } catch (err: any) {
            toast({ title: 'Delete failed', description: err.response?.data?.message || 'Could not delete', variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Delete Permission</DialogTitle>
                </DialogHeader>

                <div className="py-4">
                    Are you sure you want to delete permission <strong>{permission.name}</strong>? This action cannot be undone.
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
                    <Button variant="destructive" onClick={handleDelete} disabled={loading}>{loading ? 'Deleting...' : 'Delete'}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
