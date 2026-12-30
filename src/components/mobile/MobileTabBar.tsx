import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, LayoutGrid, History, Settings, LucideIcon } from 'lucide-react';

export interface TabItem {
  id: string;
  label: string;
  path: string;
  Icon: LucideIcon;
}

const TABS: TabItem[] = [
  { id: 'home', label: 'Home', path: '/', Icon: Home },
  { id: 'all-tools', label: 'All Tools', path: '/all-tools', Icon: LayoutGrid },
  { id: 'recent', label: 'Recent', path: '/recent', Icon: History },
  { id: 'settings', label: 'Settings', path: '/settings', Icon: Settings },
];

export const MobileTabBar: React.FC = () => {
  return (
    <nav
      aria-label="Mobile primary navigation"
      className="grid grid-cols-4 items-center gap-1"
    >
      {TABS.map((tab) => {
        const IconComponent = tab.Icon;
        return (
          <NavLink
            key={tab.id}
            to={tab.path}
            end={tab.path === '/'}
            className={({ isActive }) =>
              `min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-control transition-colors duration-150 select-none ${
                isActive
                  ? 'bg-[var(--accent-tint)] text-[var(--accent-text)] font-semibold'
                  : 'text-[var(--text-2)] hover:text-[var(--text-1)] active:bg-[var(--bg-hover)]'
              }`
            }
          >
            <IconComponent size={20} strokeWidth={1.75} aria-hidden="true" />
            <span className="font-label text-xs leading-tight">{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
