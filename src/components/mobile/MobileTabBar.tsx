import React from 'react';
import { NavLink } from 'react-router-dom';

export interface TabItem {
  id: string;
  label: string;
  path: string;
  icon: string;
}

const TABS: TabItem[] = [
  { id: 'home', label: 'Home', path: '/', icon: 'home' },
  { id: 'all-tools', label: 'All Tools', path: '/all-tools', icon: 'grid_view' },
  { id: 'recent', label: 'Recent', path: '/recent', icon: 'history' },
  { id: 'settings', label: 'Settings', path: '/settings', icon: 'settings' },
];

export const MobileTabBar: React.FC = () => {
  return (
    <nav
      aria-label="Mobile primary navigation"
      className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-2xl border border-light-outline dark:border-dark-outline px-gutter-sm py-gutter-xs grid grid-cols-4 items-center shadow-lg"
    >
      {TABS.map((tab) => (
        <NavLink
          key={tab.id}
          to={tab.path}
          end={tab.path === '/'}
          className={({ isActive }) =>
            `min-h-[52px] flex flex-col items-center justify-center gap-gutter-xs rounded-lg transition-colors duration-state-change select-none ${
              isActive
                ? 'bg-light-primary-soft dark:bg-dark-primary-soft text-light-primary dark:text-dark-on-primary-soft font-semibold'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant active:bg-light-surface-raised dark:active:bg-dark-surface-raised'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span
                className="material-symbols-outlined text-[1.375rem]"
                style={isActive ? { fontVariationSettings: "'FILL' 1, 'wght' 500" } : undefined}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              <span className="font-label text-label-sm">{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};
