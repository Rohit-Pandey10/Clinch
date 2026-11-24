import React, { useState } from 'react';
import { useLocation, Outlet } from 'react-router-dom';
import { Search } from 'lucide-react';
import { MobileHeader } from './MobileHeader';
import { MobileTabBar } from './MobileTabBar';
import { MobileSearchModal } from './MobileSearchModal';
import { getToolByPath } from '../../config/tools';

const TAB_PATHS = new Set(['/', '/all-tools', '/recent', '/settings']);

export const MobileLayout: React.FC = () => {
  const location = useLocation();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const isTabScreen = TAB_PATHS.has(location.pathname);
  const currentTool = getToolByPath(location.pathname);
  const toolTitle = currentTool?.name;
  const toolIconName = currentTool?.iconName;

  return (
    <div className="min-h-[100dvh] w-full min-w-[320px] max-w-[430px] mx-auto flex flex-col justify-between bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface font-body antialiased relative overflow-x-hidden pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
      {/* Contextual Top Header */}
      <MobileHeader isToolScreen={!isTabScreen} toolTitle={toolTitle} toolIconName={toolIconName} />

      {/* Main Screen Outlet */}
      <main
        id="mobile-main-content"
        className={`flex-1 flex flex-col px-page-margin pt-gutter-sm ${
          isTabScreen ? 'pb-[160px]' : 'pb-gutter-xl'
        }`}
      >
        <Outlet />
      </main>

      {/* Floating Bottom Dock (Tabs + Capsule Search) - Rendered on Tab screens only */}
      {isTabScreen && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full min-w-[320px] max-w-[430px] z-40 px-page-margin pb-[max(env(safe-area-inset-bottom,0px),12px)] pt-gutter-sm bg-gradient-to-t from-light-background via-light-background/95 to-transparent dark:from-dark-background dark:via-dark-background/95 flex flex-col gap-gutter-sm pointer-events-none">
          {/* Floating Search Capsule Trigger */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search tools"
            className="min-h-[52px] w-full rounded-full bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-2xl border border-light-outline dark:border-dark-outline px-gutter-lg flex items-center gap-gutter-md shadow-lg pointer-events-auto text-left active:scale-[0.99] transition-transform duration-state-change"
          >
            <Search className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-body text-body-md text-light-on-surface-subtle dark:text-dark-on-surface-subtle select-none">
              Search tools, e.g. compress, merge…
            </span>
          </button>

          {/* 4-Tab Bottom Navigation Bar */}
          <div className="pointer-events-auto">
            <MobileTabBar />
          </div>
        </div>
      )}

      {/* Modal Search Panel */}
      <MobileSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
};
