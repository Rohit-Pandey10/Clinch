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

  useEffect(() => {
    const handleOpenPicker = () => setMobilePickerOpen(true);
    window.addEventListener('open-mobile-tool-picker', handleOpenPicker);
    return () => window.removeEventListener('open-mobile-tool-picker', handleOpenPicker);
  }, []);

  useEffect(() => {
    setMobilePickerOpen(false);
  }, [location.pathname]);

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
      <div
        className={`w-full flex flex-1 min-h-0 relative bg-[var(--bg-window)] ${
          isDesktop
            ? 'h-full max-h-[calc(100vh-48px)] overflow-hidden'
            : 'min-h-[calc(100vh-48px)] overflow-visible'
        }`}
      >
        {/* FIXED 232px ARCHIVAL RAIL SIDEBAR (Desktop >= 900px) */}
        {isSidebarOpen && (
          <aside
            className="w-[232px] shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border)] hidden min-[901px]:flex flex-col h-full overflow-hidden select-none transition-colors"
            aria-label="PDF Tools Navigation"
          >
            <div className="flex-1 min-h-0 overflow-y-auto px-3 pt-3 pb-8 space-y-4 thin-scrollbar">
              {/* Home / Workbench Item */}
              <div className="flex flex-col">
                <Link
                  to="/"
                  aria-current={isHome ? 'page' : undefined}
                  className={`relative w-full h-9 flex items-center gap-2.5 px-2.5 rounded-control text-left transition-colors ${
                    isHome
                      ? 'bg-[var(--bg-hover)] text-[var(--text-1)] font-semibold'
                      : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] font-normal'
                  }`}
                >
                  {isHome && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[var(--primary)]" aria-hidden="true" />
                  )}
                  <HomeIcon
                    strokeWidth={1.75}
                    className={`w-4 h-4 shrink-0 ${
                      isHome ? 'text-[var(--accent-text)]' : 'text-[var(--text-3)]'
                    }`}
                  />
                  <span className="font-label text-label-md">Workbench</span>
                </Link>
              </div>

              {sidebarCategories.map((cat) => {
                const isCollapsed = !!collapsedSections[cat.id];

                return (
                  <div key={cat.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleSection(cat.id)}
                      className="w-full flex items-center justify-between font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] px-2.5 py-1 rounded-control hover:text-[var(--text-1)] transition-colors select-none"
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
                          const isBeta = tool.badge === 'Beta';

                          return (
                            <Link
                              key={tool.id}
                              to={tool.path}
                              className={`relative w-full h-[30px] flex items-center gap-2.5 px-2.5 rounded-control text-left transition-colors ${
                                isActive
                                  ? 'bg-[var(--bg-hover)] text-[var(--text-1)] font-medium'
                                  : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] font-normal'
                              }`}
                            >
                              {isActive && (
                                <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[var(--primary)]" aria-hidden="true" />
                              )}
                              <DynamicIcon
                                name={tool.iconName}
                                strokeWidth={1.75}
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-3)]'
                                }`}
                              />

                              <span className="truncate flex-1 font-body text-caption">{tool.name}</span>

                              {isBeta && (
                                <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--warning-bg)] text-[var(--warning-fg)] shrink-0 leading-none">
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

            {/* Quiet Rail Footer */}
            <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-3)] font-normal shrink-0 bg-[var(--bg-sidebar)]">
              <Link to="/privacy" className="hover:text-[var(--text-1)] transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-[var(--text-1)] transition-colors">
                Terms
              </Link>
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

        {/* MAIN WORKSPACE */}
        <div
          id="main-scroll-pane"
          role="region"
          aria-label="Workspace content"
          className={`flex-1 min-w-0 bg-[var(--bg-window)] transition-colors relative flex flex-col ${
            isDesktop ? 'overflow-y-auto h-full' : 'overflow-visible h-auto'
          }`}
        >
          <div className="flex-1 flex flex-col min-w-0">
            <div className={`w-full mx-auto flex-1 flex flex-col ${isHome ? 'max-w-[960px]' : 'max-w-[760px]'}`}>
              <Outlet />
            </div>
          </div>
        </div>
      </div>

      {/* Tablet / Compact Tool Picker (< 900px) */}
      {mobilePickerOpen && (
        <div
          className="min-[901px]:hidden fixed inset-0 z-50 bg-[var(--bg-overlay)] flex flex-col justify-end"
          onClick={() => setMobilePickerOpen(false)}
        >
          <div
            className="w-full max-h-[85vh] bg-[var(--bg-card)] border-t border-[var(--border)] rounded-t-card p-5 overflow-y-auto space-y-5 shadow-elevated"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="All PDF tools"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <span className="font-headline font-semibold text-base text-[var(--text-1)]">All PDF Tools</span>
              <button
                type="button"
                onClick={() => setMobilePickerOpen(false)}
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-5">
              {sidebarCategories.map((cat) => (
                <div key={cat.id} className="space-y-2">
                  <div className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] px-1">
                    {cat.label}
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                    {cat.tools.map((tool) => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="min-h-[44px] px-2 py-2 hover:bg-[var(--bg-hover)] text-sm font-medium text-[var(--text-1)] flex items-center gap-3 transition-colors"
                      >
                        <DynamicIcon name={tool.iconName} className="w-4 h-4 text-[var(--text-3)] shrink-0" />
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
