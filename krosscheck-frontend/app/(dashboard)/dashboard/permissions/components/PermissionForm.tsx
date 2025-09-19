// app/(dashboard)/dashboard/permissions/components/PermissionForm.tsx
'use client';

import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { permissionService, Permission, CreatePermissionDto, UpdatePermissionDto } from '@/lib/services/permissions.service';

interface Props {
    permission?: Permission | null;
    orgId?: string;
    onClose: () => void;
    onSaved: () => void;
}

export default function PermissionForm({ permission, orgId, onClose, onSaved }: Props) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (permission) {
            setName(permission.name);
            setDescription(permission.description ?? '');
        } else {
            setName('');
            setDescription('');
        }
    }, [permission]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!orgId) return;
        setLoading(true);
        try {
            if (permission) {
                const dto: UpdatePermissionDto = { description };
                await permissionService.update(orgId, permission.id, dto);
                toast({ title: 'Permission updated', description: `${permission.name} updated.` });
            } else {
                const dto: CreatePermissionDto = { name: name.toUpperCase().trim(), description };
                await permissionService.create(orgId, dto);
                toast({ title: 'Permission created', description: `${dto.name} created.` });
            }
            onSaved();
        } catch (err: any) {
            toast({
                title: 'Save failed',
                description: err.response?.data?.message || err.message || 'Please try again',
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{permission ? 'Edit Permission' : 'Create Permission'}</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-sm font-medium">Name</label>
                        <Input
                            value={name}
                            onChange={(e) => setName(e.target.value.toUpperCase())}
                            placeholder="PERMISSION_NAME"
                            required
                            disabled={!!permission} // disallow changing name on edit
                        />
                        <p className="text-xs text-gray-500 mt-1">Uppercase underscore format recommended (e.g. PERMISSION_READ)</p>
                    </div>

                    <div>
                        <label className="text-sm font-medium">Description</label>
                        <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" />
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
                        <Button type="submit" disabled={loading}>{loading ? 'Saving...' : permission ? 'Update' : 'Create'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
