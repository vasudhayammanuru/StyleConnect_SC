import React from 'react';
import {
  CalendarCheck,
  Compass,
  FolderOpen,
  Home,
  Inbox,
  LayoutDashboard,
  MessageCircle,
  Palette,
  User,
} from 'lucide-react';
import type { CustomerTab, DesignerTab, UserRole } from '../../types/models';
import { BrandWordmark } from './primitives';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  activeIcon: React.ReactNode;
  badge?: number;
}

interface MobileNavShellProps {
  role: UserRole;
  activeTab: CustomerTab | DesignerTab;
  onSelectTab: (tab: CustomerTab | DesignerTab) => void;
  unreadCount: number;
  pendingRequestCount: number;
  onOpenStudio: () => void;
  onSwitchRole: () => void;
  children: React.ReactNode;
}

export function MobileNavShell({
  role,
  activeTab,
  onSelectTab,
  unreadCount,
  pendingRequestCount,
  onOpenStudio,
  onSwitchRole,
  children,
}: MobileNavShellProps) {
  const customerItems: NavItem[] = [
    {
      id: 'home',
      label: 'Home',
      icon: <Home className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <Home className="w-[21px] h-[21px] stroke-[2.2]" />,
    },
    {
      id: 'explore',
      label: 'Explore',
      icon: <Compass className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <Compass className="w-[21px] h-[21px] stroke-[2.2]" />,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <MessageCircle className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <MessageCircle className="w-[21px] h-[21px] stroke-[2.2]" />,
      badge: unreadCount,
    },
    {
      id: 'bookings',
      label: 'Bookings',
      icon: <CalendarCheck className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <CalendarCheck className="w-[21px] h-[21px] stroke-[2.2]" />,
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: <User className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <User className="w-[21px] h-[21px] stroke-[2.2]" />,
    },
  ];

  const designerItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <LayoutDashboard className="w-[21px] h-[21px] stroke-[2.2]" />,
    },
    {
      id: 'requests',
      label: 'Requests',
      icon: <Inbox className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <Inbox className="w-[21px] h-[21px] stroke-[2.2]" />,
      badge: pendingRequestCount,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <MessageCircle className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <MessageCircle className="w-[21px] h-[21px] stroke-[2.2]" />,
      badge: unreadCount,
    },
    {
      id: 'portfolio',
      label: 'Portfolio',
      icon: <FolderOpen className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <FolderOpen className="w-[21px] h-[21px] stroke-[2.2]" />,
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: <User className="w-[21px] h-[21px] stroke-[1.7]" />,
      activeIcon: <User className="w-[21px] h-[21px] stroke-[2.2]" />,
    },
  ];

  const items = role === 'customer' ? customerItems : designerItems;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#241C19] flex">
      {/* Refined desktop side rail (hidden on mobile/tablet) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#F5EFE6] border-r border-[#E6DDD0] px-5 py-7 justify-between">
        <div>
          <div className="px-2 pb-7">
            <BrandWordmark size="md" showIcon />
          </div>

          <nav className="space-y-1" aria-label="Primary navigation">
            {items.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id as CustomerTab | DesignerTab)}
                  className={`w-full flex items-center justify-between px-3.5 min-h-[46px] rounded-2xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#681E2B] text-[#FAF7F2]'
                      : 'text-[#4F423B] hover:bg-[#EAE1D4] hover:text-[#241C19]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {active ? item.activeIcon : item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        active ? 'text-[#FAF7F2]' : 'text-[#681E2B]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 pt-6 border-t border-[#E6DDD0]">
            <button
              type="button"
              onClick={onOpenStudio}
              className="w-full flex items-center gap-2.5 px-3.5 min-h-[46px] rounded-2xl bg-[#F3E8E6] text-[#681E2B] text-sm font-medium hover:bg-[#EBD9D6] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>Complete Look Studio</span>
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-[#E6DDD0] space-y-2">
          <p className="px-2 text-xs text-[#6E5F57]">
            {role === 'customer' ? 'Customer account' : 'Designer studio'}
          </p>
          <button
            type="button"
            onClick={onSwitchRole}
            className="w-full text-left px-3.5 min-h-[42px] rounded-xl text-xs font-medium text-[#4F423B] hover:bg-[#EAE1D4] transition-colors cursor-pointer whitespace-nowrap"
          >
            Switch to {role === 'customer' ? 'Designer View' : 'Customer View'}
          </button>
        </div>
      </aside>

      {/* Main scrollable content area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-12">
        <div className="w-full max-w-5xl mx-auto">{children}</div>
      </main>

      {/* Mobile fixed bottom navigation bar (5 tabs, <= 64px content height) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E6DDD0] pb-safe"
      >
        <div className="grid grid-cols-5 h-[62px] max-w-xl mx-auto">
          {items.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id as CustomerTab | DesignerTab)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[#681E2B]' : 'text-[#6E5F57] hover:text-[#241C19]'
                }`}
              >
                <span className="relative">
                  {active ? item.activeIcon : item.icon}
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#681E2B] text-[#FAF7F2] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
                <span
                  className={`text-[11px] leading-tight mt-1 whitespace-nowrap ${
                    active ? 'font-semibold' : 'font-normal'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
