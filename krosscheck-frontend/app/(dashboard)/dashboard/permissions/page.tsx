// app/(dashboard)/dashboard/permissions/page.tsx
'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { permissionService, Permission } from '@/lib/services/permissions.service';
import { usePermissions } from '@/hooks/usePermissions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import PermissionList from './components/PermissionList';
import PermissionForm from './components/PermissionForm';
import PermissionDeleteDialog from './components/PermissionDeleteDialog';
import RolePermissionManager from './components/RolePermissionManager';
import { Plus, RefreshCw, Shield, Building2, KeyRound } from 'lucide-react';

export default function PermissionsPage() {
  const { org: activeOrg, role } = useAuth();  // ← Get role from useAuth
  const { toast } = useToast();
  const { loading, permissions, refresh } = usePermissions(activeOrg?.id);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<Permission | null>(null);
  const [openDelete, setOpenDelete] = useState(false);
  const [deleting, setDeleting] = useState<Permission | null>(null);
  const [selectedTab, setSelectedTab] = useState('permissions');

  // ✅ Correct way - use role.isSystem from your AuthContext
  const isSystemAdmin = role?.isSystem === true;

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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent">
              Permission Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage system-wide and organization-specific permissions, and assign them to roles
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => refresh()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button onClick={openCreate} className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              New Permission
            </Button>
          </div>
        </div>

        {/* System Admin Info Banner */}
        {isSystemAdmin && (
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-purple-900 dark:text-purple-100">System Administrator Access</h3>
                <p className="text-sm text-purple-700 dark:text-purple-300">
                  As a System Administrator, you have automatic access to ALL permissions (including newly created ones). 
                  You don't need to assign permissions to your role - the system bypasses permission checks for you.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="permissions" className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              Permissions
            </TabsTrigger>
            <TabsTrigger value="assignments" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Role Assignments
            </TabsTrigger>
          </TabsList>

          {/* Permissions Tab */}
          <TabsContent value="permissions" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* System Permissions Card */}
              <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800">
                <CardHeader className="border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg">
                        <Shield className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">System Permissions</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          Global permissions that apply across all organizations
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                      {permissions.system?.length || 0} total
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <PermissionList
                    permissions={permissions.system || []}
                    type="system"
                    loading={loading}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    canEdit={isSystemAdmin}
                    canDelete={isSystemAdmin}
                  />
                </CardContent>
              </Card>

              {/* Organization Permissions Card */}
              <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800">
                <CardHeader className="border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg">
                        <Building2 className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Organization Permissions</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          Permissions specific to {activeOrg?.name || 'your organization'}
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                      {permissions.org?.length || 0} total
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <PermissionList
                    permissions={permissions.org || []}
                    type="org"
                    loading={loading}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    canEdit={true}
                    canDelete={true}
                  />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Role Assignments Tab */}
          <TabsContent value="assignments">
            <RolePermissionManager 
              orgId={activeOrg?.id}
              isSystemAdmin={isSystemAdmin}
              onPermissionAssigned={() => refresh()}
            />
          </TabsContent>
        </Tabs>

        {/* Dialogs */}
        {openForm && (
          <PermissionForm
            permission={editing}
            orgId={activeOrg?.id}
            onClose={() => setOpenForm(false)}
            onSaved={() => {
              setOpenForm(false);
              refresh();
            }}
          />
        )}

        {openDelete && deleting && (
          <PermissionDeleteDialog
            permission={deleting}
            orgId={activeOrg?.id}
            onClose={() => setOpenDelete(false)}
            onDeleted={() => {
              setOpenDelete(false);
              refresh();
            }}
          />
        )}
      </div>
    </div>
  );
}

// Helper Badge component
function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {children}
    </span>
  );
}