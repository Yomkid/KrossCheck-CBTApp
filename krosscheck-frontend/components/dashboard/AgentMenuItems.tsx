// components/navigation/AgentMenuItems.tsx
'use client';

import { useState, useEffect } from 'react';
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

export function AgentMenuItems() {
  const pathname = usePathname();
  const { isAgent, isApproved, isPending, canManageAgents, isLoading } = useAgent();
  const [expandedMenus, setExpandedMenus] = useState<{ [key: string]: boolean }>({});

  // Build menu items conditionally
  const agentMenuItems: AgentMenuItem[] = [
    // Agent Dashboard - show if user is an agent
    {
      href: '/dashboard/agent',
      label: 'Agent Dashboard',
      icon: LayoutDashboard,
      show: isAgent,
    },
    // Agent Operations submenu - only for approved agents
    {
      href: '/dashboard/agent/operations',
      label: 'Agent Operations',
      icon: FileText,
      show: isApproved,
      children: [
        {
          href: '/dashboard/agent/commissions',
          label: 'Commissions',
          icon: CreditCard,
          show: isApproved,
        },
        {
          href: '/dashboard/agent/sales',
          label: 'Sales History',
          icon: FileText,
          show: isApproved,
        },
        {
          href: '/dashboard/agent/analytics',
          label: 'Analytics',
          icon: BarChart3,
          show: isApproved,
        },
      ],
    },
    // Agent Settings - show if user is an agent
    {
      href: '/dashboard/agent/settings',
      label: 'Agent Settings',
      icon: Settings,
      show: isAgent,
    },
    // Admin submenu - only for users with MANAGE_AGENTS permission
    {
      href: '/dashboard/agent/admin',
      label: 'Agent Admin',
      icon: Users,
      show: canManageAgents,
      badge: isPending ? 'NEW' : undefined,
      children: [
        {
          href: '/dashboard/agent/admin/applications',
          label: 'Applications',
          icon: ClipboardList,
          badge: isPending ? 'NEW' : undefined,
          show: canManageAgents,
        },
        {
          href: '/dashboard/agent/admin/agents',
          label: 'Manage Agents',
          icon: Users,
          show: canManageAgents,
        },
      ],
    },
    // Become an Agent CTA - only if not an agent
    {
      href: '/dashboard/agent/apply',
      label: 'Become an Agent',
      icon: UserCircle,
      show: !isAgent,
    },
  ];

  // Filter visible items and their children
  const visibleItems = agentMenuItems
    .filter(item => item.show)
    .map(item => ({
      ...item,
      children: item.children?.filter(child => child.show),
    }));

  // Auto-expand menus that contain the current active path
  useEffect(() => {
    const newExpandedState: { [key: string]: boolean } = {};

    visibleItems.forEach(item => {
      if (item.children && item.children.length > 0) {
        const hasActiveChild = item.children.some(child =>
          child.href && pathname.startsWith(child.href)
        );
        if (hasActiveChild) {
          newExpandedState[item.href] = true;
        }
      }
    });

    setExpandedMenus(newExpandedState);
  }, [pathname, visibleItems]);

  // Early returns after all hooks
  if (isLoading) return null;
  if (visibleItems.length === 0) return null;

  const isActive = (menuPath: string) => {
    if (!menuPath) return false;
    if (menuPath === '/dashboard/agent') return pathname === menuPath;
    return pathname.startsWith(menuPath);
  };

  const hasActiveChild = (children?: AgentMenuItem[]): boolean => {
    if (!children) return false;
    return children.some(child => {
      if (child.href && isActive(child.href)) return true;
      if (child.children && child.children.length > 0) return hasActiveChild(child.children);
      return false;
    });
  };

  const toggleMenu = (menuHref: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setExpandedMenus(prev => ({
      ...prev,
      [menuHref]: !prev[menuHref],
    }));
  };

  const AgentMenuItemComponent = ({ item, level = 0 }: { item: AgentMenuItem; level?: number }) => {
    const Icon = item.icon;
    const active = item.href ? isActive(item.href) : false;
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedMenus[item.href] || false;
    const hasActiveChildren = hasChildren && hasActiveChild(item.children);
    const isCTA = item.href === '/dashboard/agent/apply';

    const handleClick = (e: React.MouseEvent) => {
      if (hasChildren) {
        e.preventDefault();
        toggleMenu(item.href);
      }
    };

    return (
      <li className="w-full">
        <div className="w-full">
          {/* Main Menu Item */}
          {item.href && !hasChildren ? (
            <Link
              href={item.href}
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
              onClick={handleClick}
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

        {/* Children */}
        {hasChildren && isExpanded && (
          <ul className="mt-1 space-y-1 w-full">
            {item.children!.map((child) => (
              <AgentMenuItemComponent key={child.href} item={child} level={level + 1} />
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="w-full">
      {/* <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
        Agent Portal
      </h4> */}
      <ul className="space-y-1 w-full">
        {visibleItems.map((item) => (
          <AgentMenuItemComponent key={item.href} item={item} level={0} />
        ))}
      </ul>
    </div>
  );
}