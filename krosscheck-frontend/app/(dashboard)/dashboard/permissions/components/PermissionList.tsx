// app/(dashboard)/dashboard/permissions/components/PermissionList.tsx
'use client';

import { Permission } from '@/lib/services/permissions.service';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, Edit } from 'lucide-react';

interface Props {
    loading: boolean;
    system: Permission[];
    org: Permission[];
    onEdit: (p: Permission) => void;
    onDelete: (p: Permission) => void;
    onRefresh?: () => void;
}

export default function PermissionList({ loading, system, org, onEdit, onDelete }: Props) {
    if (loading) return <div>Loading permissions...</div>;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <h3 className="text-lg font-semibold mb-2">System Permissions</h3>
                <div className="space-y-2">
                    {system.map((p) => (
                        <div key={p.id} className="flex items-center justify-between p-3 border rounded">
                            <div>
                                <div className="font-mono">{p.name}</div>
                                <div className="text-sm text-gray-600">{p.description}</div>
                            </div>
                            <div className="flex gap-2 items-center">
                                <Badge variant="secondary">system</Badge>
                            </div>
                        </div>
                    ))}
                    {system.length === 0 && <div className="text-sm text-gray-500">No system permissions</div>}
                </div>
            </div>

            <div>
                <h3 className="text-lg font-semibold mb-2">Org Permissions</h3>
                <div className="space-y-2">
                    {org.map((p) => (
                        <div key={p.id} className="flex items-center justify-between p-3 border rounded">
                            <div>
                                <div className="font-mono">{p.name}</div>
                                <div className="text-sm text-gray-600">{p.description}</div>
                            </div>
                            <div className="flex gap-2 items-center">
                                <Button size="sm" variant="ghost" onClick={() => onEdit(p)}>
                                    <Edit className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="destructive" onClick={() => onDelete(p)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                    {org.length === 0 && <div className="text-sm text-gray-500">No org permissions</div>}
                </div>
            </div>
        </div>
    );
}
