// app/(dashboard)/dashboard/permissions/components/PermissionList.tsx
'use client';

import { Permission } from '@/lib/services/permissions.service';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, Edit, Lock, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  permissions: Permission[];
  type: 'system' | 'org';
  loading: boolean;
  onEdit: (p: Permission) => void;
  onDelete: (p: Permission) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export default function PermissionList({ 
  permissions, 
  type, 
  loading, 
  onEdit, 
  onDelete, 
  canEdit = true, 
  canDelete = true 
}: Props) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-lg"></div>
          </div>
        ))}
      </div>
    );
  }

  if (permissions.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-muted-foreground">No permissions found</div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {permissions.map((permission) => (
        <div
          key={permission.id}
          className={cn(
            "group flex items-center justify-between p-3 rounded-lg transition-all duration-200",
            "hover:shadow-md border border-slate-200 dark:border-slate-700",
            "bg-white dark:bg-slate-800/50"
          )}
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <code className="text-sm font-mono font-semibold text-slate-700 dark:text-slate-300">
                {permission.name}
              </code>
              {type === 'system' && (
                <Badge variant="secondary" className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300 text-xs">
                  <Lock className="h-3 w-3 mr-1" />
                  System
                </Badge>
              )}
              {type === 'org' && (
                <Badge variant="outline" className="text-xs">
                  <Unlock className="h-3 w-3 mr-1" />
                  Organization
                </Badge>
              )}
            </div>
            {permission.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                {permission.description}
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {canEdit && type === 'org' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onEdit(permission)}
                className="h-8 w-8 p-0"
              >
                <Edit className="h-4 w-4" />
              </Button>
            )}
            {canDelete && type === 'org' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDelete(permission)}
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            {type === 'system' && (
              <span className="text-xs text-muted-foreground ml-2">
                Built-in
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}