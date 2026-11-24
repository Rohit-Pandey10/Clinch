import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  ChevronDown,
  Home as HomeIcon,
  X
} from 'lucide-react';
import { CATEGORIES, getToolsByCategory } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';
import { REPO_URL } from '../../constants/app';
import { Footer } from './Footer';
import { useWindowContext } from '../../context/WindowContext';

export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 900;
    }
    return true;
  });

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 900px)');
    const onChange = () => setIsDesktop(mql.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

export const AppWindowLayout: React.FC = () => {
  const location = useLocation();
  const isDesktop = useIsDesktop();
  const { isSidebarOpen } = useWindowContext();
  const [mobilePickerOpen, setMobilePickerOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const toggleSection = (id: string) => {
    setCollapsedSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Listen to open-mobile-tool-picker custom event
  useEffect(() => {
    const handleOpenPicker = () => setMobilePickerOpen(true);
    window.addEventListener('open-mobile-tool-picker', handleOpenPicker);
    return () => window.removeEventListener('open-mobile-tool-picker', handleOpenPicker);
  }, []);

  // Close mobile picker on route change
  useEffect(() => {
    setMobilePickerOpen(false);
  }, [location.pathname]);

  // 4 canonical consolidated categories
  const sidebarCategories = useMemo(() => {
    return CATEGORIES.map(cat => ({
      id: cat.id,
      label: cat.label,
      tools: getToolsByCategory(cat.id),
    }));
  }, []);

  const isHome = location.pathname === '/';

  return (
    <div className="w-full flex-1 flex flex-col min-h-0 min-[901px]:h-full min-[901px]:overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-1)] select-none">
      {/* Outer Window Container: Subtle 1px border & flat surface matching Stitch */}
      <div
        className={`w-full flex flex-1 min-h-0 relative bg-[var(--bg-window)] border-t border-[var(--border)] ${
          isDesktop
            ? 'h-full max-h-[calc(100vh-44px)] overflow-hidden'
            : 'min-h-[calc(100vh-44px)] overflow-visible'
        }`}
      >
        {/* =========================================================================
            FIXED 240px SIDEBAR (Desktop >= 900px)
            #0F0F13 dark / #F6F6F8 light, 1px right border, thin overlay scroll,
            Selected row = hover tone + accent-text icon
           ========================================================================= */}
        {isSidebarOpen && (
          <aside
            className="w-[240px] shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border)] hidden min-[901px]:flex flex-col h-full overflow-hidden select-none transition-all duration-150"
            aria-label="PDF Tools Navigation"
          >
            {/* Scrollable Categories List */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3 pt-3 pb-12 space-y-4 thin-scrollbar">
              {/* Home Navigation Item */}
              <div className="flex flex-col">
                <Link
                  to="/"
                  aria-current={isHome ? 'page' : undefined}
                  className={`w-full h-8 flex items-center gap-2.5 px-2.5 rounded-control text-left transition-colors text-sm ${
                    isHome
                      ? 'bg-[var(--bg-hover)] text-[var(--text-1)] font-medium'
                      : 'border border-transparent text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] font-normal'
                  }`}
                >
                  <HomeIcon
                    strokeWidth={1.75}
                    className={`w-4 h-4 shrink-0 ${
                      isHome ? 'text-[var(--accent-text)]' : 'text-[var(--text-3)]'
                    }`}
                  />
                  <span className="font-label text-label-md">Home</span>
                </Link>
              </div>

              {sidebarCategories.map((cat) => {
                const isCollapsed = !!collapsedSections[cat.id];

                return (
                  <div key={cat.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleSection(cat.id)}
                      className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] px-2.5 py-1 rounded-control hover:text-[var(--text-2)] transition-colors select-none group"
                    >
                      <span>{cat.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[var(--text-3)] transition-transform duration-150 ${
                          isCollapsed ? '-rotate-90' : 'rotate-0'
                        }`}
                      />
                    </button>

                    {!isCollapsed && (
                      <div className="space-y-0.5 pt-0.5">
                        {cat.tools.map((tool) => {
                          const isActive = !isHome && location.pathname === tool.path;
                          const isBeta = tool.badge === 'Beta' && (tool.id === 'excel-to-pdf' || tool.id === 'powerpoint-to-pdf');

                          return (
                            <Link
                              key={tool.id}
                              to={tool.path}
                              className={`w-full h-8 flex items-center gap-2.5 px-2.5 rounded-control text-left transition-colors text-sm ${
                                isActive
                                  ? 'bg-[var(--bg-hover)] text-[var(--text-1)] font-medium'
                                  : 'border border-transparent text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] font-normal'
                              }`}
                            >
                              <DynamicIcon
                                name={tool.iconName}
                                strokeWidth={1.75}
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-3)]'
                                }`}
                              />

                              <span className="truncate flex-1 font-body text-caption">{tool.name}</span>

                              {isBeta && (
                                <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-[var(--warning-bg)] text-[var(--warning-fg)] shrink-0">
                                  Beta
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Pinned Footer Links in Sidebar */}
            <div className="p-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-2)] font-normal shrink-0 bg-[var(--bg-sidebar)]">
              <Link to="/privacy" className="hover:text-[var(--text-1)] transition-colors">
                Privacy
              </Link>
              <span>·</span>
              <Link to="/terms" className="hover:text-[var(--text-1)] transition-colors">
                Terms
              </Link>
              <span>·</span>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--text-1)] transition-colors"
              >
                GitHub
              </a>
            </div>
          </aside>
        )}

        {/* =========================================================================
            MAIN WORKSPACE
            #0B0B0E dark / #FFFFFF light (--bg-window)
            Independently scrolling on desktop (>= 900px), natural full-page scroll on mobile (< 900px).
            Centered content max-w-[760px] (content-max).
           ========================================================================= */}
        <div
          id="main-scroll-pane"
          role="region"
          aria-label="Workspace content"
          className={`flex-1 min-w-0 bg-[var(--bg-window)] transition-colors relative flex flex-col ${
            isDesktop ? 'overflow-y-auto h-full' : 'overflow-visible h-auto'
          }`}
        >
          <div className="flex-1 flex flex-col min-w-0">
            <div className={`w-full mx-auto flex-1 flex flex-col ${isHome ? 'max-w-[760px]' : 'max-w-[720px]'}`}>
              <Outlet />
            </div>
          </div>
          <Footer />
        </div>
      </div>

      {/* =========================================================================
          MOBILE BOTTOM-SHEET TOOL PICKER (< 900px)
          44px min touch targets, clean categorization
         ========================================================================= */}
      {mobilePickerOpen && (
        <div
          className="min-[901px]:hidden fixed inset-0 z-50 bg-[var(--bg-canvas)]/80 flex flex-col justify-end"
          onClick={() => setMobilePickerOpen(false)}
        >
          <div
            className="w-full max-h-[85vh] bg-[var(--bg-card)] border-t border-[var(--border)] rounded-t-[18px] p-4 overflow-y-auto space-y-4 shadow-elevated"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="All PDF tools"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <span className="font-semibold text-sm text-[var(--text-1)]">All PDF Tools</span>
              <button
                type="button"
                onClick={() => setMobilePickerOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {sidebarCategories.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)] px-1">
                    {cat.label}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {cat.tools.map((tool) => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="p-2.5 rounded-card bg-[var(--bg-card)] border border-[var(--border)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-1)] flex items-center gap-2"
                      >
                        <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                        <span className="truncate">{tool.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
