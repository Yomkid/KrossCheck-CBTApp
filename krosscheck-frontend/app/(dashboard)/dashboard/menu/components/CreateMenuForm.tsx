// src/app/dashboard/menus/components/CreateMenuForm.tsx
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/system/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CreateNavigationMenuDto } from '@/lib/services/navigation-menu.service';
import { NavigationMenu, navigationMenuService } from '@/lib/services/navigation-menu.service';
import { Permission, permissionService } from '@/lib/services/permissions.service';
import { Globe, Building, Shield, Loader2, AlertCircle } from 'lucide-react';

interface CreateMenuFormProps {
  onSubmit: (data: CreateNavigationMenuDto) => void;
  onCancel: () => void;
  user: any;
  activeOrg: any;
}

export function CreateMenuForm({ onSubmit, onCancel, user, activeOrg }: CreateMenuFormProps) {
  const [formData, setFormData] = useState<CreateNavigationMenuDto>({
    title: '',
    path: '',
    icon: '',
    parentId: null,
    order: 0,
    isVisible: true,
    permissionId: null,
  });

  const [loading, setLoading] = useState(false);
  const [parentMenus, setParentMenus] = useState<NavigationMenu[]>([]);
  const [permissions, setPermissions] = useState<{
    system: Permission[];
    org: Permission[];
    all: Permission[];
  }>({ system: [], org: [], all: [] });
  const [menuScope, setMenuScope] = useState<'global' | 'org' | 'system'>('org');
  const [fetchLoading, setFetchLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string>('');
  const [systemOrg, setSystemOrg] = useState<{ id: string; name: string; isSystem: boolean } | null>(null);

  useEffect(() => {
    loadDropdownData();
  }, [activeOrg?.id]);

  const loadDropdownData = async () => {
    if (!activeOrg?.id) {
      setFetchError('No active organization selected');
      setFetchLoading(false);
      return;
    }

    try {
      setFetchLoading(true);
      setFetchError('');

      const [parents, permissionsResponse, systemOrgData] = await Promise.all([
        navigationMenuService.getAvailableParents(activeOrg.id),
        permissionService.list(activeOrg.id),
        navigationMenuService.getSystemOrganization()
      ]);

      setParentMenus(parents);
      setPermissions({
        system: permissionsResponse.system || [],
        org: permissionsResponse.org || [],
        all: [...(permissionsResponse.system || []), ...(permissionsResponse.org || [])]
      });
      setSystemOrg(systemOrgData);
    } catch (error: any) {
      console.error('Error loading dropdown data:', error);
      setFetchError(error.response?.data?.message || 'Failed to load permissions and menus');
    } finally {
      setFetchLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Determine orgId based on scope selection
      let orgId: string | null = null;

      switch (menuScope) {
        case 'global':
          orgId = null;
          break;
        case 'system':
          if (!systemOrg?.id) {
            throw new Error('System organization not found. You may not have permission to create system menus.');
          }
          orgId = systemOrg.id;
          break;
        case 'org':
          orgId = activeOrg?.id;
          break;
      }

      const submitData: CreateNavigationMenuDto = {
        ...formData,
        orgId: orgId
      };

      console.log('Creating menu with data:', submitData);
      await onSubmit(submitData);
    } catch (error: any) {
      setFetchError(error.message || 'Failed to create menu');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof CreateNavigationMenuDto, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getScopeDescription = () => {
    switch (menuScope) {
      case 'global':
        return 'Available to all organizations';
      case 'org':
        return `Available only to your organization (${activeOrg?.name || activeOrg?.id})`;
      case 'system':
        return systemOrg
          ? `Available only to system administrators (${systemOrg.name})`
          : 'System organization not available';
      default: return '';
    }
  };

  const getFilteredParentMenus = () => {
    return parentMenus.filter(menu => {
      if (menuScope === 'global') return menu.orgId === null;
      if (menuScope === 'system') return menu.org?.isSystem || menu.orgId === systemOrg?.id;
      return menu.orgId === activeOrg?.id;
    });
  };

  const getAvailablePermissions = () => {
    if (menuScope === 'global' || menuScope === 'system') {
      return permissions.system;
    }
    return permissions.all;
  };

  const filteredParentMenus = getFilteredParentMenus();
  const availablePermissions = getAvailablePermissions();

  if (!activeOrg?.id) {
    return (
      <div className="space-y-4">
        <div className="p-4 border border-amber-200 rounded-lg bg-amber-50">
          <h3 className="font-medium text-amber-800">No Active Organization</h3>
          <p className="text-sm text-amber-700 mt-1">
            Please select an organization before creating menus.
          </p>
        </div>
        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Active Organization Info */}
      <div className="p-4 border rounded-lg bg-blue-50">
        <div className="flex items-center gap-2">
          <Building className="h-5 w-5 text-blue-500" />
          <div>
            <p className="font-medium text-blue-800">Active Organization</p>
            <p className="text-sm text-blue-600">
              {activeOrg.name} ({activeOrg.id})
            </p>
          </div>
        </div>
      </div>

      {/* Menu Scope Selection */}
      <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
        <Label className="text-base font-semibold">Menu Scope</Label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <Button
            type="button"
            variant={menuScope === 'global' ? 'default' : 'outline'}
            onClick={() => setMenuScope('global')}
            className="h-auto py-3 flex flex-col items-center"
          >
            <Globe className="h-5 w-5 mb-1" />
            <span>Global</span>
            <span className="text-xs opacity-70 mt-1">All Organizations</span>
          </Button>

          <Button
            type="button"
            variant={menuScope === 'org' ? 'default' : 'outline'}
            onClick={() => setMenuScope('org')}
            className="h-auto py-3 flex flex-col items-center"
          >
            <Building className="h-5 w-5 mb-1" />
            <span>Organization</span>
            <span className="text-xs opacity-70 mt-1">Current Org Only</span>
          </Button>

          <Button
            type="button"
            variant={menuScope === 'system' ? 'default' : 'outline'}
            onClick={() => setMenuScope('system')}
            className="h-auto py-3 flex flex-col items-center"
            disabled={!systemOrg}
          >
            <Shield className="h-5 w-5 mb-1" />
            <span>System</span>
            <span className="text-xs opacity-70 mt-1">Admins Only</span>
          </Button>
        </div>
        <p className="text-sm text-gray-600">{getScopeDescription()}</p>

        {menuScope === 'system' && systemOrg && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded">
            <Shield className="h-4 w-4 text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-800">System Organization</p>
              <p className="text-xs text-green-700">
                ID: {systemOrg.id} | Name: {systemOrg.name}
              </p>
            </div>
          </div>
        )}

        {menuScope === 'system' && !systemOrg && (
          <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <p className="text-sm text-amber-700">
              System organization not available. You may not have permission to create system menus.
            </p>
          </div>
        )}
      </div>

      {/* Basic Menu Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            required
            placeholder="Menu Title"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="path">Path *</Label>
          <Input
            id="path"
            value={formData.path}
            onChange={(e) => handleChange('path', e.target.value)}
            required
            placeholder="/path"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="icon">Icon (optional)</Label>
          <Input
            id="icon"
            value={formData.icon || ''}
            onChange={(e) => handleChange('icon', e.target.value)}
            placeholder="home, settings, user, etc."
          />
          <p className="text-xs text-gray-500">
            Use icon names from your icon library
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="order">Display Order</Label>
          <Input
            id="order"
            type="number"
            value={formData.order}
            onChange={(e) => handleChange('order', parseInt(e.target.value) || 0)}
            placeholder="0"
            min="0"
          />
          <p className="text-xs text-gray-500">
            Lower numbers appear first
          </p>
        </div>
      </div>

      {/* Parent Menu Selection */}
      <div className="space-y-2">
        <Label htmlFor="parentId">Parent Menu (optional)</Label>
        <Select
          value={formData.parentId || ''}
          onValueChange={(value) => handleChange('parentId', value || null)}
        >
          <SelectTrigger disabled={fetchLoading}>
            <SelectValue
              placeholder={
                fetchLoading
                  ? "Loading parent menus..."
                  : "Select a parent menu"
              }
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">No parent (Root level)</SelectItem>
            {filteredParentMenus.map((menu) => (
              <SelectItem key={menu.id} value={menu.id}>
                {menu.title} ({menu.path})
                {menu.orgId === null && ' 🌍'}
                {menu.org?.isSystem && ' ⚡'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <p className="text-xs text-gray-500">
          Select a parent menu to create a submenu. Only menus from the same scope are shown.
        </p>
        {filteredParentMenus.length === 0 && !fetchLoading && (
          <p className="text-xs text-amber-600">
            No parent menus available for the selected scope.
          </p>
        )}
      </div>

      {/* Permission Selection */}
      <div className="space-y-2">
        <Label htmlFor="permissionId">Required Permission (optional)</Label>
        <Select
          value={formData.permissionId || ''}
          onValueChange={(value) => handleChange('permissionId', value || null)}
        >
          <SelectTrigger disabled={fetchLoading}>
            <SelectValue
              placeholder={
                fetchLoading
                  ? "Loading permissions..."
                  : "No permission required"
              }
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">No permission required (Public)</SelectItem>
            {availablePermissions.map((permission) => (
              <SelectItem key={permission.id} value={permission.id}>
                <div className="flex flex-col">
                  <span className="font-medium">{permission.name}</span>
                  {permission.description && (
                    <span className="text-xs text-gray-500">
                      {permission.description}
                    </span>
                  )}
                  <div className="flex gap-2 text-xs text-gray-400">
                    {permission.orgId === null && <span>System</span>}
                    {permission.orgId && permission.orgId !== 'system' && (
                      <span>Organization</span>
                    )}
                  </div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>


        <p className="text-xs text-gray-500">
          Users need this permission to see the menu. Only permissions available for the selected scope are shown.
        </p>
        {availablePermissions.length === 0 && !fetchLoading && (
          <p className="text-xs text-amber-600">
            No permissions available for the selected scope.
          </p>
        )}
      </div>

      {/* Visibility Toggle */}
      <div className="flex items-center space-x-2 p-4 border rounded-lg">
        <Switch
          id="isVisible"
          checked={formData.isVisible}
          onCheckedChange={(checked) => handleChange('isVisible', checked)}
        />
        <div className="space-y-1">
          <Label htmlFor="isVisible" className="text-base">
            Visible to users
          </Label>
          <p className="text-sm text-gray-500">
            {formData.isVisible
              ? 'Menu will be visible to users with appropriate permissions'
              : 'Menu will be hidden from all users'
            }
          </p>
        </div>
      </div>

      {/* Error Display */}
      {fetchError && (
        <div className="p-4 border border-red-200 rounded-lg bg-red-50">
          <p className="text-sm text-red-600">{fetchError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadDropdownData}
            className="mt-2"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={loading || fetchLoading || !!fetchError || (menuScope === 'system' && !systemOrg)}
        >
          {loading ? 'Creating...' : 'Create Menu'}
        </Button>
      </div>

      {fetchLoading && (
        <div className="text-center py-4 border rounded-lg bg-gray-50">
          <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
          Loading permissions and menu options...
        </div>
      )}
    </form>
  );
}