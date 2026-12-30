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
    <div className="min-h-[100dvh] w-full min-w-[320px] max-w-[430px] mx-auto flex flex-col justify-between bg-[var(--bg-window)] text-[var(--text-1)] font-body antialiased relative overflow-x-hidden pt-[env(safe-area-inset-top,0px)]">
      {/* Contextual Top Header */}
      <MobileHeader isToolScreen={!isTabScreen} toolTitle={toolTitle} toolIconName={toolIconName} />

      {/* Main Screen Outlet — generous bottom clearance so fixed bar never overlaps content */}
      <main
        id="mobile-main-content"
        className={`flex-1 flex flex-col px-5 pt-4 ${
          isTabScreen ? 'pb-[140px]' : 'pb-10'
        }`}
      >
        <Outlet />
      </main>

      {/* Solid Anchored Bottom Bar (Zero glass blur, crisp hairline top border) */}
      {isTabScreen && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full min-w-[320px] max-w-[430px] z-40 bg-[var(--bg-sidebar)] border-t border-[var(--border)] px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom,0px),10px)] flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search tools"
            className="min-h-[44px] w-full rounded-control bg-[var(--bg-card)] border border-[var(--border)] px-3.5 flex items-center gap-2.5 text-left active:scale-[0.99] transition-transform duration-150"
          >
            <Search className="w-4 h-4 text-[var(--accent-text)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-body text-body-sm text-[var(--text-3)] select-none truncate">
              Jump to a tool (compress, merge…)
            </span>
          </button>

          <MobileTabBar />
        </div>
      )}

      {/* Modal Search Panel */}
      <MobileSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
};
