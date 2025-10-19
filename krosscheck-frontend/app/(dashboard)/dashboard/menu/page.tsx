// src/app/dashboard/menus/page.tsx
'use client';

import { useState, useEffect } from 'react';
import {
  navigationMenuService,
  NavigationMenu,
  CreateNavigationMenuDto,
  UpdateNavigationMenuDto,
  GetMenusResponse
} from '@/lib/services/navigation-menu.service';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Plus,
  Edit,
  Trash2,
  Search,
  MoreVertical,
  Navigation,
  Link,
  Loader2,
  Globe,
  Building,
  Shield,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CreateMenuForm } from './components/CreateMenuForm';
import { EditMenuForm } from './components/EditMenuForm';

export default function NavigationMenusPage() {
  const { org: activeOrg, user } = useAuth();
  const [menusData, setMenusData] = useState<GetMenusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');
  const [menuType, setMenuType] = useState<'all' | 'global' | 'org' | 'system'>('all');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<NavigationMenu | null>(null);

  useEffect(() => {
    loadMenus();
  }, []);

  const loadMenus = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await navigationMenuService.getMyMenus();
      setMenusData(response);
    } catch (err: any) {
      console.error('Error loading menus:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load navigation menus');
      setMenusData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMenu = async (dto: CreateNavigationMenuDto) => {
    try {
      await navigationMenuService.createMenu(dto);
      await loadMenus(); // Reload to get updated structure
      setCreateDialogOpen(false);
    } catch (err: any) {
      console.error('Error creating menu:', err);
      setError(err.response?.data?.message || err.message || 'Failed to create menu');
      throw err; // Re-throw to let form handle it
    }
  };

  const handleUpdateMenu = async (id: string, dto: UpdateNavigationMenuDto) => {
    try {
      await navigationMenuService.updateMenu(id, dto);
      await loadMenus(); // Reload to get updated structure
      setEditDialogOpen(false);
      setSelectedMenu(null);
    } catch (err: any) {
      console.error('Error updating menu:', err);
      setError(err.response?.data?.message || err.message || 'Failed to update menu');
      throw err; // Re-throw to let form handle it
    }
  };

  const handleDeleteMenu = async (id: string) => {
    if (!confirm('Are you sure you want to delete this menu?')) return;
    try {
      await navigationMenuService.deleteMenu(id);
      await loadMenus(); // Reload to get updated structure
    } catch (err: any) {
      console.error('Error deleting menu:', err);
      setError(err.response?.data?.message || err.message || 'Failed to delete menu');
    }
  };

  const getMenuType = (menu: NavigationMenu): string => {
    // Check if it's a system menu (you might need to adjust this based on your backend)
    if (menu.orgId === 'system' || menu.orgId === 'sys') return 'system';
    if (menu.orgId === null) return 'global';
    return 'organization';
  };

  const getMenuTypeIcon = (type: string) => {
    switch (type) {
      case 'global': return <Globe className="h-4 w-4" />;
      case 'system': return <Shield className="h-4 w-4" />;
      default: return <Building className="h-4 w-4" />;
    }
  };

  const getFilteredMenus = () => {
    if (!menusData) return [];

    let sourceMenus: NavigationMenu[] = [];

    switch (menuType) {
      case 'all': sourceMenus = menusData.allMenus || []; break;
      case 'global': sourceMenus = menusData.globalMenus || []; break;
      case 'org': sourceMenus = menusData.orgMenus || []; break;
      case 'system':
        // Filter system menus from allMenus (adjust based on your backend)
        sourceMenus = (menusData.allMenus || []).filter(menu =>
          menu.orgId === 'system' || menu.orgId === 'sys'
        );
        break;
    }

    return sourceMenus.filter((menu) => {
      const matchesSearch =
        menu.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        menu.path?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter =
        filterActive === 'all' ||
        (filterActive === 'active' && menu.isVisible) ||
        (filterActive === 'inactive' && !menu.isVisible);
      return matchesSearch && matchesFilter;
    });
  };

  const filteredMenus = getFilteredMenus();

  // Get stats
  const stats = {
    total: menusData?.allMenus?.length || 0,
    global: menusData?.globalMenus?.length || 0,
    org: menusData?.orgMenus?.length || 0,
    system: (menusData?.allMenus || []).filter(menu =>
      menu.orgId === 'system' || menu.orgId === 'sys'
    ).length
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-gray-900">Navigation Menus</h1>
          <p className="text-gray-600">Manage your application navigation menus</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Menu
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Navigation Menu</DialogTitle>
              <DialogDescription>
                Create a new navigation menu for your application.
              </DialogDescription>
            </DialogHeader>
            <CreateMenuForm
              onSubmit={handleCreateMenu}
              onCancel={() => setCreateDialogOpen(false)}
              user={user}
              activeOrg={activeOrg}
            />
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Menus</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Navigation className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Global</p>
                <p className="text-2xl font-bold">{stats.global}</p>
              </div>
              <Globe className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Organization</p>
                <p className="text-2xl font-bold">{stats.org}</p>
              </div>
              <Building className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">System</p>
                <p className="text-2xl font-bold">{stats.system}</p>
              </div>
              <Shield className="h-8 w-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search menus..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={menuType === 'all' ? 'default' : 'outline'}
                onClick={() => setMenuType('all')}
              >
                All Types
              </Button>
              <Button
                variant={menuType === 'global' ? 'default' : 'outline'}
                onClick={() => setMenuType('global')}
                className="flex items-center gap-2"
              >
                <Globe className="h-4 w-4" />
                Global
              </Button>
              <Button
                variant={menuType === 'org' ? 'default' : 'outline'}
                onClick={() => setMenuType('org')}
                className="flex items-center gap-2"
              >
                <Building className="h-4 w-4" />
                Organization
              </Button>
              <Button
                variant={menuType === 'system' ? 'default' : 'outline'}
                onClick={() => setMenuType('system')}
                className="flex items-center gap-2"
              >
                <Shield className="h-4 w-4" />
                System
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                variant={filterActive === 'all' ? 'default' : 'outline'}
                onClick={() => setFilterActive('all')}
              >
                All
              </Button>
              <Button
                variant={filterActive === 'active' ? 'default' : 'outline'}
                onClick={() => setFilterActive('active')}
              >
                Active
              </Button>
              <Button
                variant={filterActive === 'inactive' ? 'default' : 'outline'}
                onClick={() => setFilterActive('inactive')}
              >
                Inactive
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Menus Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMenus.map((menu) => (
          <Card key={menu.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-xl">{menu.title}</CardTitle>
                    {getMenuTypeIcon(getMenuType(menu))}
                  </div>
                  <CardDescription>{menu.path}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => {
                        setSelectedMenu(menu);
                        setEditDialogOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleDeleteMenu(menu.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant={menu.isVisible ? 'default' : 'secondary'}>
                    {menu.isVisible ? 'Active' : 'Inactive'}
                  </Badge>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {getMenuType(menu)}
                    </Badge>
                    <span className="text-sm text-gray-500">
                      {menu.children?.length || 0} children
                    </span>
                  </div>
                </div>

                {menu.icon && (
                  <div className="flex items-center text-sm text-gray-600">
                    <span className="font-medium mr-2">Icon:</span>
                    {menu.icon}
                  </div>
                )}

                <div className="space-y-2">
                  {menu.children?.slice(0, 3).map((child) => (
                    <div key={child.id} className="flex items-center text-sm text-gray-600">
                      <Link className="h-3 w-3 mr-2" />
                      <span className="truncate">{child.title}</span>
                      {!child.isVisible && (
                        <Badge variant="outline" className="ml-2 text-xs">Hidden</Badge>
                      )}
                    </div>
                  ))}
                  {menu.children && menu.children.length > 3 && (
                    <div className="text-xs text-gray-400">
                      +{menu.children.length - 3} more items...
                    </div>
                  )}
                </div>

                {menu.permission && (
                  <div className="text-xs text-gray-500">
                    Permission: {menu.permission.name || menu.permissionId}
                  </div>
                )}

                <div className="text-xs text-gray-400">
                  Created {new Date(menu.createdAt).toLocaleDateString()}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredMenus.length === 0 && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <Navigation className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {menusData?.allMenus?.length === 0 ? 'No navigation menus found' : 'No menus match your search'}
            </h3>
            <p className="text-gray-500">
              {searchTerm || filterActive !== 'all' || menuType !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Create your first navigation menu to get started'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Navigation Menu</DialogTitle>
            <DialogDescription>
              Update your navigation menu details.
            </DialogDescription>
          </DialogHeader>
          {selectedMenu && (
            <EditMenuForm
              menu={selectedMenu}
              onSubmit={(data) => handleUpdateMenu(selectedMenu.id, data)}
              onCancel={() => {
                setEditDialogOpen(false);
                setSelectedMenu(null);
              }}
              user={user}
              activeOrg={activeOrg}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}