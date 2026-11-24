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
      className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-2xl border border-light-outline dark:border-dark-outline px-gutter-sm py-gutter-xs grid grid-cols-4 items-center shadow-lg"
    >
      {TABS.map((tab) => {
        const IconComponent = tab.Icon;
        return (
          <NavLink
            key={tab.id}
            to={tab.path}
            end={tab.path === '/'}
            className={({ isActive }) =>
              `min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-lg transition-colors duration-state-change select-none ${
                isActive
                  ? 'bg-light-primary-soft dark:bg-dark-primary-soft text-light-primary dark:text-dark-on-primary-soft font-semibold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant active:bg-light-surface-raised dark:active:bg-dark-surface-raised'
              }`
            }
          >
            <IconComponent size={22} strokeWidth={1.75} aria-hidden="true" />
            <span className="font-badge text-badge">{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
