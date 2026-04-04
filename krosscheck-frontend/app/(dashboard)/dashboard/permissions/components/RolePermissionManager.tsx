// app/(dashboard)/dashboard/permissions/components/RolePermissionManager.tsx
'use client';

import { useEffect, useState } from 'react';
import { permissionService, Permission } from '@/lib/services/permissions.service';
import { roleService } from '@/lib/services/roles.service';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search, Building2, Save, AlertCircle, Shield } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Props {
  orgId?: string;
  isSystemAdmin?: boolean;
  onPermissionAssigned?: () => void;
}

export default function RolePermissionManager({ orgId, isSystemAdmin = false, onPermissionAssigned }: Props) {
  const { toast } = useToast();
  const [roles, setRoles] = useState<any[]>([]);
  const [allPerms, setAllPerms] = useState<Permission[]>([]);
  const [systemPerms, setSystemPerms] = useState<Permission[]>([]);
  const [orgPerms, setOrgPerms] = useState<Permission[]>([]);
  const [rolePermIds, setRolePermIds] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);

  // Fetch roles (excluding System Administrator)
  useEffect(() => {
    if (!orgId) return;
    
    const fetchRoles = async () => {
      try {
        const orgRoles = await roleService.list(orgId);
        // Filter out System Administrator role since it has automatic access
        const filteredRoles = orgRoles.filter(r => r.name !== 'System Administrator');
        setRoles(filteredRoles);
      } catch (err) {
        console.error(err);
      }
    };
    
    fetchRoles();
  }, [orgId]);

  // Fetch permissions
  useEffect(() => {
    if (!orgId) return;
    
    const fetchPermissions = async () => {
      try {
        const perms = await permissionService.list(orgId);
        setSystemPerms(perms.system || []);
        setOrgPerms(perms.org || []);
        setAllPerms([...(perms.system || []), ...(perms.org || [])]);
      } catch (err) {
        console.error(err);
      }
    };
    
    fetchPermissions();
  }, [orgId]);

  // Fetch role permissions when selected role changes
  useEffect(() => {
    if (!selectedRole || !orgId) return;
    
    const fetchRolePermissions = async () => {
      setLoading(true);
      try {
        const assigned = await permissionService.listRolePermissions(orgId, selectedRole);
        setRolePermIds(assigned.map((p) => p.id));
      } catch (err) {
        console.error(err);
        toast({ title: 'Error', description: 'Failed to load role permissions', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    
    fetchRolePermissions();
  }, [selectedRole, orgId, toast]);

  const togglePermission = async (permId: string) => {
    if (!selectedRole || !orgId) return;
    
    setSaving(true);
    try {
      const isAssigned = rolePermIds.includes(permId);
      
      if (isAssigned) {
        await permissionService.removePermissionFromRole(orgId, selectedRole, permId);
        setRolePermIds((prev) => prev.filter((id) => id !== permId));
        toast({ title: 'Permission removed', description: 'Permission has been removed from the role' });
      } else {
        await permissionService.assignPermission(orgId, selectedRole, permId);
        setRolePermIds((prev) => [...prev, permId]);
        toast({ title: 'Permission assigned', description: 'Permission has been assigned to the role' });
      }
      
      onPermissionAssigned?.();
    } catch (err: any) {
      toast({ 
        title: 'Action failed', 
        description: err.response?.data?.message || 'Please try again', 
        variant: 'destructive' 
      });
    } finally {
      setSaving(false);
    }
  };

  const assignAllPermissions = async () => {
    if (!selectedRole || !orgId) return;
    
    setSaving(true);
    try {
      const allPermIds = allPerms.map(p => p.id);
      const unassigned = allPermIds.filter(id => !rolePermIds.includes(id));
      
      for (const permId of unassigned) {
        await permissionService.assignPermission(orgId, selectedRole, permId);
      }
      
      setRolePermIds(allPermIds);
      toast({ title: 'Success', description: 'All permissions assigned to role' });
      onPermissionAssigned?.();
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || 'Could not assign all permissions', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const filteredPerms = allPerms.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.description?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const selectedRoleName = roles.find(r => r.id === selectedRole)?.name;

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Shield className="h-5 w-5 text-indigo-500" />
              Role Permission Assignments
            </CardTitle>
            <CardDescription className="mt-1">
              Select a role to view and manage its assigned permissions
            </CardDescription>
          </div>
          {isSystemAdmin && (
            <Badge variant="default" className="bg-gradient-to-r from-purple-500 to-indigo-600">
              <Shield className="h-3 w-3 mr-1" />
              System Admin has all permissions
            </Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-6 space-y-6">
        {/* Role Selector */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Select Role</label>
            <Select onValueChange={setSelectedRole} value={selectedRole ?? ''}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a role to manage permissions" />
              </SelectTrigger>
              <SelectContent>
                {roles.length === 0 ? (
                  <div className="px-2 py-4 text-center text-muted-foreground">
                    No roles available
                  </div>
                ) : (
                  roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3 w-3 text-emerald-500" />
                        {role.name}
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          
          <div className="sm:w-64">
            <label className="text-sm font-medium mb-2 block">Search Permissions</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </div>

        {/* Info Alert for System Admin */}
        {isSystemAdmin && !selectedRole && (
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
              <AlertCircle className="h-4 w-4" />
              <span>System Administrators have automatic access to all permissions and don't need assignments.</span>
            </div>
          </div>
        )}

        {/* Permission Assignment Area */}
        {!selectedRole ? (
          <div className="text-center py-12 border-2 border-dashed rounded-lg">
            <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">Select a role from the dropdown above to manage its permissions</p>
            <p className="text-xs text-muted-foreground mt-1">Note: System Administrator role is not shown as it has automatic access</p>
          </div>
        ) : loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-12 bg-slate-100 dark:bg-slate-800 rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Quick Actions */}
            <div className="flex justify-between items-center">
              <div className="text-sm">
                <span className="font-medium">{selectedRoleName}</span>
                <span className="text-muted-foreground ml-2">
                  has {rolePermIds.length} of {allPerms.length} permissions assigned
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={assignAllPermissions}
                disabled={saving || rolePermIds.length === allPerms.length}
              >
                <Save className="h-4 w-4 mr-2" />
                Assign All Permissions
              </Button>
            </div>

            {/* Permissions List with Tabs */}
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full max-w-md grid-cols-3">
                <TabsTrigger value="all">All ({filteredPerms.length})</TabsTrigger>
                <TabsTrigger value="system">System ({systemPerms.length})</TabsTrigger>
                <TabsTrigger value="org">Organization ({orgPerms.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-4">
                <div className="grid grid-cols-1 gap-2 max-h-[500px] overflow-y-auto pr-2">
                  {filteredPerms.map((perm) => (
                    <PermissionCheckboxItem
                      key={perm.id}
                      permission={perm}
                      isAssigned={rolePermIds.includes(perm.id)}
                      onToggle={() => togglePermission(perm.id)}
                      disabled={saving}
                    />
                  ))}
                  {filteredPerms.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No permissions match your search
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="system" className="mt-4">
                <div className="grid grid-cols-1 gap-2 max-h-[500px] overflow-y-auto pr-2">
                  {systemPerms.filter(p => 
                    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (p.description?.toLowerCase() || '').includes(searchTerm.toLowerCase())
                  ).map((perm) => (
                    <PermissionCheckboxItem
                      key={perm.id}
                      permission={perm}
                      isAssigned={rolePermIds.includes(perm.id)}
                      onToggle={() => togglePermission(perm.id)}
                      disabled={saving}
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="org" className="mt-4">
                <div className="grid grid-cols-1 gap-2 max-h-[500px] overflow-y-auto pr-2">
                  {orgPerms.filter(p => 
                    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (p.description?.toLowerCase() || '').includes(searchTerm.toLowerCase())
                  ).map((perm) => (
                    <PermissionCheckboxItem
                      key={perm.id}
                      permission={perm}
                      isAssigned={rolePermIds.includes(perm.id)}
                      onToggle={() => togglePermission(perm.id)}
                      disabled={saving}
                    />
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// Helper component for permission checkbox items
function PermissionCheckboxItem({ 
  permission, 
  isAssigned, 
  onToggle, 
  disabled 
}: { 
  permission: Permission; 
  isAssigned: boolean; 
  onToggle: () => void; 
  disabled: boolean;
}) {
  return (
    <label className={`
      flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer
      ${isAssigned 
        ? 'bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800' 
        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
      }
      ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
    `}>
      <Checkbox
        checked={isAssigned}
        onCheckedChange={onToggle}
        disabled={disabled}
        className="mt-0.5"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <code className="text-sm font-mono font-medium">{permission.name}</code>
          {permission.orgId === null && (
            <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
              System
            </Badge>
          )}
        </div>
        {permission.description && (
          <p className="text-sm text-muted-foreground mt-1">{permission.description}</p>
        )}
      </div>
    </label>
  );
}