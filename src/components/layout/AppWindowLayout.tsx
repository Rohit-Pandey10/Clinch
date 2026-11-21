import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  ChevronDown,
  X,
  Grid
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
      {/* Full-Bleed Desktop App Shell (>= 900px) / Natural Mobile Shell (< 900px) */}
      <div
        className={`mac-glass-window w-full flex flex-1 min-h-0 relative ${
          isDesktop
            ? 'h-full max-h-[calc(100vh-52px)] overflow-hidden'
            : 'min-h-[calc(100vh-52px)] overflow-visible'
        }`}
      >
        {/* =========================================================================
            FIXED 240px SIDEBAR (Desktop >= 900px)
            #0C0C0E background, 1px right border #222227, thin overlay scroll,
            4 sentence-case groups, neutral active row (#18181C bg, 1px #2A2A32 border)
           ========================================================================= */}
        {isSidebarOpen && (
          <aside
            className="w-[240px] shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] hidden min-[901px]:flex flex-col h-full overflow-hidden select-none transition-all duration-150"
            aria-label="PDF Tools Navigation"
          >
            {/* Scrollable Categories List */}
            <div className="flex-1 min-h-0 overflow-y-auto px-2.5 pt-3 pb-12 space-y-3.5 thin-scrollbar">
              {sidebarCategories.map((cat) => {
                const isCollapsed = !!collapsedSections[cat.id];

                return (
                  <div key={cat.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleSection(cat.id)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[var(--text-3)] px-2 py-1 rounded hover:text-[var(--text-2)] transition-colors select-none group"
                    >
                      <span className="capitalize">{cat.label}</span>
                      <ChevronDown
                        className={`w-3 h-3 text-[var(--text-3)] transition-transform duration-150 ${
                          isCollapsed ? '-rotate-90' : 'rotate-0'
                        }`}
                      />
                    </button>

                    {!isCollapsed && (
                      <div className="space-y-0.5 pt-0.5">
                        {cat.tools.map((tool) => {
                          // On Home (/), no tool row is highlighted
                          const isActive = !isHome && location.pathname === tool.path;
                          const isBeta = tool.status === 'beta' || tool.badge === 'Beta' || tool.category === 'convert';

                          return (
                            <Link
                              key={tool.id}
                              to={tool.path}
                              className={`w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-left transition-colors text-sm ${
                                isActive
                                  ? 'bg-[var(--bg-inset)] border border-[#2A2A32] text-[var(--text-1)] font-medium shadow-xs'
                                  : 'border border-transparent text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)]/50 font-normal'
                              }`}
                            >
                              <DynamicIcon
                                name={tool.iconName}
                                className={`w-3.5 h-3.5 shrink-0 stroke-[1.8] ${
                                  isActive ? 'text-[var(--text-1)]' : 'text-[var(--text-3)]'
                                }`}
                              />

                              <span className="truncate flex-1">{tool.name}</span>

                              {isBeta && (
                                <span className="text-xs font-medium px-1.5 py-0.2 rounded-full bg-[var(--warning-bg)] text-[var(--warning-fg)] border border-[var(--warning-fg)]/30 shrink-0">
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
            <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-2)] font-normal shrink-0 bg-[var(--bg-sidebar)]">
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
            MAIN WORKSPACE (#09090B / --bg-canvas)
            Independently scrolling on desktop (>= 900px), natural full-page scroll on mobile (< 900px).
            Max-width 920px on Home, 720px on tool pages.
           ========================================================================= */}
        <div
          id="main-scroll-pane"
          role="region"
          aria-label="Workspace content"
          className={`flex-1 min-w-0 bg-[var(--bg-canvas)] transition-colors relative flex flex-col ${
            isDesktop ? 'overflow-y-auto h-full' : 'overflow-visible h-auto'
          }`}
        >
          <div className="flex-1 flex flex-col min-w-0">
            <div className={`w-full mx-auto flex-1 flex flex-col ${isHome ? 'max-w-[920px]' : 'max-w-[720px]'}`}>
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
          className="min-[901px]:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 flex flex-col justify-end"
          onClick={() => setMobilePickerOpen(false)}
        >
          <div
            className="w-full max-h-[80vh] overflow-y-auto bg-[var(--bg-surface)] rounded-t-2xl p-4 sm:p-6 space-y-4 shadow-2xl border-t border-[var(--border-subtle)] animate-in slide-in-from-bottom-5 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[var(--text-3)]/40 mx-auto mb-3" />
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-1)]">
              <span>Switch PDF Tool</span>
              <button
                type="button"
                onClick={() => setMobilePickerOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--accent)] text-sm font-semibold hover:opacity-80 transition-opacity"
              >
                Done
              </button>
            </div>

            <div className="space-y-4">
              {sidebarCategories.map(cat => (
                <div key={cat.id} className="space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--text-3)] px-2 uppercase tracking-wider">
                    {cat.label}
                  </div>
                  <div className="space-y-1">
                    {cat.tools.map((tool) => {
                      const isActive = !isHome && location.pathname === tool.path;
                      return (
                        <Link
                          key={tool.id}
                          to={tool.path}
                          onClick={() => setMobilePickerOpen(false)}
                          className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-lg text-left transition-colors text-sm ${
                            isActive
                              ? 'bg-[var(--bg-inset)] text-[var(--text-1)] font-medium border border-[#2A2A32]'
                              : 'bg-[var(--bg-canvas)]/40 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)]/40'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <DynamicIcon name={tool.iconName} className="w-4 h-4 shrink-0 text-[var(--text-2)]" />
                            <span>{tool.name}</span>
                          </div>
                          {isActive && (
                            <span className="text-xs text-[var(--accent)] font-medium">Active</span>
                          )}
                        </Link>
                      );
                    })}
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
