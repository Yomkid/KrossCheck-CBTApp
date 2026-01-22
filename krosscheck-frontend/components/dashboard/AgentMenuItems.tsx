// components/navigation/AgentMenuItems.tsx (FIXED VERSION)
'use client';

import { useState, useEffect, useCallback, memo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import {
  LayoutDashboard,
  CreditCard,
  FileText,
  BarChart3,
  Settings,
  ClipboardList,
  Users,
  UserCircle,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface AgentMenuItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  show: boolean;
  children?: AgentMenuItem[];
}

interface AgentMenuItemsProps {
  onClose?: () => void;
}

// Define the menu item component separately
const AgentMenuItemComponent = memo(function AgentMenuItemComponent({
  item,
  level = 0,
  isActive,
  hasActiveChild,
  expandedMenus,
  toggleMenu,
  onClose,
}: {
  item: AgentMenuItem;
  level?: number;
  isActive: (path: string) => boolean;
  hasActiveChild: (children?: AgentMenuItem[]) => boolean;
  expandedMenus: { [key: string]: boolean };
  toggleMenu: (href: string, e?: React.MouseEvent) => void;
  onClose?: () => void;
}) {
  const Icon = item.icon;
  const active = item.href ? isActive(item.href) : false;
  const hasChildren = item.children && item.children.length > 0;
  const isExpanded = expandedMenus[item.href] || false;
  const hasActiveChildren = hasChildren && hasActiveChild(item.children);
  const isCTA = item.href === '/dashboard/agent/apply';

  const handleDropdownClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleMenu(item.href);
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onClose) {
      onClose();
    }
  };

  return (
    <li key={item.href} className="w-full">
      <div className="w-full">
        {item.href && !hasChildren ? (
          <Link
            href={item.href}
            onClick={handleLinkClick}
            className={cn(
              'group flex w-full items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
              isCTA
                ? 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                : active
                ? 'bg-blue-50 text-blue-600'
                : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
              level > 0 && 'pl-8 text-xs',
              level > 1 && 'pl-12'
            )}
          >
            <Icon
              className={cn(
                'h-5 w-5 shrink-0',
                isCTA
                  ? 'text-green-700'
                  : active
                  ? 'text-blue-600'
                  : 'text-slate-400 group-hover:text-blue-600',
                level > 0 && 'h-4 w-4'
              )}
            />
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge && (
              <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                {item.badge}
              </span>
            )}
          </Link>
        ) : (
          <button
            onClick={handleDropdownClick}
            type="button"
            className={cn(
              'group flex w-full items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors text-left',
              active || hasActiveChildren
                ? 'bg-blue-50 text-blue-600'
                : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
              level > 0 && 'pl-8 text-xs',
              level > 1 && 'pl-12'
            )}
          >
            <Icon
              className={cn(
                'h-5 w-5 shrink-0',
                active || hasActiveChildren
                  ? 'text-blue-600'
                  : 'text-slate-400 group-hover:text-blue-600',
                level > 0 && 'h-4 w-4'
              )}
            />
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                {item.badge}
              </span>
            )}
            {hasChildren && (
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 transition-transform duration-200',
                  isExpanded ? 'rotate-0' : '-rotate-90',
                  active || hasActiveChildren ? 'text-blue-600' : 'text-slate-400'
                )}
              />
            )}
          </button>
        )}
      </div>

      {hasChildren && isExpanded && (
        <ul className="mt-1 space-y-1 w-full">
          {item.children!.map((child) => (
            <AgentMenuItemComponent
              key={child.href}
              item={child}
              level={level + 1}
              isActive={isActive}
              hasActiveChild={hasActiveChild}
              expandedMenus={expandedMenus}
              toggleMenu={toggleMenu}
              onClose={onClose}
            />
          ))}
        </ul>
      )}
    </li>
  );
});

export function AgentMenuItems({ onClose }: AgentMenuItemsProps = {}) {
  const pathname = usePathname();
  const {
    // Admin permissions
    canManageAgents,
    
    // Agent status
    isAgent,
    isApproved,
    isPending,
    
    // Application permission
    canApplyAsAgent,
    
    isLoading,
  } = useAgent();

  const [expandedMenus, setExpandedMenus] = useState<{ [key: string]: boolean }>({});

  /**
   * Build menu items based on user permissions and agent status
   * 
   * Menu Structure:
   * 1. Agent Management (Admin only) - For system admins and agent admins
   * 2. Agent Dashboard - For approved agents
   * 3. Agent Operations - For approved agents
   * 4. Agent Settings - For any agent (pending, approved, rejected)
   * 5. Become an Agent - For regular users who can apply
   */
  const agentMenuItems = useCallback((): AgentMenuItem[] => {
    const items: AgentMenuItem[] = [];

    // ==================== ADMIN SECTION ====================
    // Only show to users with agent management permissions
    if (canManageAgents) {
      items.push({
        href: '/dashboard/agent/admin',
        label: 'Agent Management',
        icon: Users,
        show: true,
        children: [
          {
            href: '/dashboard/agent/admin/applications',
            label: 'Applications',
            icon: ClipboardList,
            badge: isPending ? 'NEW' : undefined,
            show: true,
          },
          {
            href: '/dashboard/agent/admin/agents',
            label: 'Manage Agents',
            icon: Users,
            show: true,
          },
        ],
      });
    }

    // ==================== AGENT SECTION ====================
    // Only show to approved agents
    if (isApproved) {
      items.push({
        href: '/dashboard/agent',
        label: 'Agent Dashboard',
        icon: LayoutDashboard,
        show: true,
      });

      items.push({
        href: '/dashboard/agent/operations',
        label: 'Agent Operations',
        icon: FileText,
        show: true,
        children: [
          {
            href: '/dashboard/agent/commissions',
            label: 'Commissions',
            icon: CreditCard,
            show: true,
          },
          {
            href: '/dashboard/agent/sales',
            label: 'Sales History',
            icon: FileText,
            show: true,
          },
          {
            href: '/dashboard/agent/analytics',
            label: 'Analytics',
            icon: BarChart3,
            show: true,
          },
        ],
      });
    }

    // Agent Settings - For any agent (even pending or rejected)
    if (isAgent) {
      items.push({
        href: '/dashboard/agent/settings',
        label: 'Agent Settings',
        icon: Settings,
        show: true,
      });
    }

    // ==================== APPLICATION SECTION ====================
    // Only show "Become an Agent" to users who can apply
    // This excludes system admins, agent admins, and users who already applied
    if (canApplyAsAgent) {
      items.push({
        href: '/dashboard/agent/apply',
        label: 'Become an Agent',
        icon: UserCircle,
        show: true,
      });
    }

    return items;
  }, [canManageAgents, isApproved, isAgent, canApplyAsAgent, isPending]);

  // Auto-expand menus that contain the current page
  useEffect(() => {
    const items = agentMenuItems();
    const newExpandedState: { [key: string]: boolean } = {};

    items.forEach(item => {
      if (item.children && item.children.length > 0 && item.show) {
        const hasActiveChild = item.children.some(child =>
          child.href && pathname.startsWith(child.href)
        );
        if (hasActiveChild) {
          newExpandedState[item.href] = true;
        }
      }
    });

    setExpandedMenus(newExpandedState);
  }, [pathname, agentMenuItems]);

  const isActive = useCallback((menuPath: string) => {
    if (!menuPath) return false;
    if (menuPath === '/dashboard/agent') return pathname === menuPath;
    return pathname.startsWith(menuPath);
  }, [pathname]);

  const hasActiveChild = useCallback((children?: AgentMenuItem[]): boolean => {
    if (!children) return false;
    return children.some(child => {
      if (child.href && isActive(child.href)) return true;
      if (child.children && child.children.length > 0) return hasActiveChild(child.children);
      return false;
    });
  }, [isActive]);

  const toggleMenu = useCallback((menuHref: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setExpandedMenus(prev => ({
      ...prev,
      [menuHref]: !prev[menuHref],
    }));
  }, []);

  // Show loading skeleton while checking permissions
  if (isLoading) {
    return (
      <div className="mt-7 animate-pulse">
        <div className="h-4 w-24 bg-slate-200 rounded mb-2"></div>
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-8 bg-slate-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  const items = agentMenuItems();
  const visibleItems = items.filter(item => item.show);

  // Don't render the section if no items are visible
  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <div className="mt-7">
      <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
        Agent Portal
      </h4>
      <ul className="space-y-1 w-full">
        {visibleItems.map((item) => (
          <AgentMenuItemComponent
            key={item.href}
            item={item}
            level={0}
            isActive={isActive}
            hasActiveChild={hasActiveChild}
            expandedMenus={expandedMenus}
            toggleMenu={toggleMenu}
            onClose={onClose}
          />
        ))}
      </ul>
    </div>
  );
}