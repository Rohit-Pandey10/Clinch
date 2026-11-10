import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronDown,
  PanelLeft,
  ShieldCheck,
  X,
  Minus,
  Maximize2,
  Minimize2,
  Search,
  AppWindow,
  ExternalLink,
  FileText
} from 'lucide-react';
import { CATEGORIES, getToolsByCategory, getToolByPath } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';
import { getCategoryColor } from '../../utils/toolColors';
import { APP_NAME, APP_TAGLINE } from '../../constants/app';
import { APP_VERSION, GITHUB_REPO_URL } from '../../utils/friendlyErrors';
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
  const {
    toolbarActions,
    customTitle,
    isSidebarOpen,
    setIsSidebarOpen,
    isMaximized,
    setIsMaximized,
    isMinimized,
    setIsMinimized,
  } = useWindowContext();

  const [mobilePickerOpen, setMobilePickerOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const toggleSection = (id: string) => {
    setCollapsedSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Keyboard shortcut: Cmd+Opt+S / Ctrl+Alt+S toggles sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setIsSidebarOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsSidebarOpen]);

  // Listen to dock restore window event
  useEffect(() => {
    const handleRestore = () => setIsMinimized(false);
    window.addEventListener('restore-macos-window', handleRestore);
    return () => window.removeEventListener('restore-macos-window', handleRestore);
  }, [setIsMinimized]);

  // 4 canonical consolidated categories
  const sidebarCategories = useMemo(() => {
    return CATEGORIES.map(cat => ({
      id: cat.id,
      label: cat.label,
      category: cat.id,
      tools: getToolsByCategory(cat.id),
    }));
  }, []);

  // Find current tool metadata if on a tool route
  const currentTool = useMemo(() => {
    return getToolByPath(location.pathname);
  }, [location.pathname]);

  const isHome = location.pathname === '/';
  const toolCategory = currentTool?.category || 'organize';
  const toolIconColor = getCategoryColor(toolCategory);

  const displayTitle = useMemo(() => {
    if (customTitle) return customTitle;
    if (isHome) return 'PaperForge';
    if (currentTool) return currentTool.name;
    if (location.pathname === '/terms') return 'Terms of Service';
    if (location.pathname === '/privacy') return 'Privacy & Local Architecture';
    if (location.pathname === '/licenses') return 'Open Source Licences';
    return 'PaperForge';
  }, [customTitle, isHome, currentTool, location.pathname]);

  if (isMinimized) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 py-16 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-3 px-5 py-3 rounded-full bg-surface border border-border shadow-elevated hover:border-mac-accent transition-all text-xs font-medium text-mac-text group"
        >
          <AppWindow className="w-4 h-4 text-mac-accent group-hover:scale-110 transition-transform" />
          <span>{displayTitle} (Minimized) — Click to restore</span>
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        className={`mx-auto select-none transition-all duration-200 ${
          isDesktop
            ? isMaximized
              ? 'w-full max-w-none h-[calc(100dvh-52px)] my-3 px-2 flex flex-col justify-center'
              : 'w-full max-w-[min(1320px,calc(100vw-32px))] h-[calc(100dvh-52px)] my-3 px-0 flex flex-col justify-center'
            : 'w-full min-h-screen my-0 px-0 flex flex-col'
        }`}
      >
        {/* Native macOS Window Container */}
        <div
          className={`mac-glass-window flex flex-col transition-all duration-200 relative ${
            isDesktop
              ? 'rounded-[14px] overflow-hidden shadow-2xl border border-white/25 dark:border-white/10 h-full'
              : 'rounded-none border-0 shadow-none min-h-screen'
          }`}
        >
          {/* =========================================================================
              TITLE BAR / TOOLBAR (52px fixed, compact bar at <= 700px)
             ========================================================================= */}
          <header
            onDoubleClick={() => setIsMaximized(!isMaximized)}
            className="h-[52px] border-b border-mac-separator/60 flex items-center justify-between px-2 sm:px-4 shrink-0 bg-surface-raised/40 dark:bg-surface-raised/20 cursor-default backdrop-blur-md z-20"
          >
            {/* Left Toolbar Cluster: Traffic Lights + Nav + Sidebar Toggle + Mobile Picker */}
            <div className="flex items-center gap-1 sm:gap-3">
              {/* macOS Traffic Light Buttons (Hidden on mobile <= 700px) */}
              <div className="hidden min-[701px]:flex items-center gap-2 group mr-1">
                {/* Red dot: Return to Home */}
                <Link
                  to="/"
                  aria-label="Close window"
                  title="Close window (⌘W)"
                  className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] text-[#4C0000] opacity-90 hover:opacity-100 transition-opacity"
                >
                  <X className="w-2 h-2 opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.5]" />
                </Link>

                {/* Yellow dot: Minimize window */}
                <button
                  type="button"
                  onClick={() => setIsMinimized(true)}
                  aria-label="Minimize window"
                  title="Minimize window (⌘M)"
                  className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123] flex items-center justify-center text-[8px] text-[#5C3D00] opacity-90 hover:opacity-100 transition-opacity"
                >
                  <Minus className="w-2 h-2 opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.5]" />
                </button>

                {/* Green dot: Maximize / Fullscreen */}
                <button
                  type="button"
                  onClick={() => setIsMaximized(!isMaximized)}
                  aria-label="Toggle Full Screen"
                  title={isMaximized ? 'Restore window size' : 'Expand window full screen'}
                  className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29] flex items-center justify-center text-[8px] text-[#054D0D] opacity-90 hover:opacity-100 transition-opacity"
                >
                  {isMaximized ? (
                    <Minimize2 className="w-1.5 h-1.5 opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.5]" />
                  ) : (
                    <Maximize2 className="w-1.5 h-1.5 opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.5]" />
                  )}
                </button>
              </div>

              <div className="h-4 w-px bg-mac-separator/60 mx-0.5 hidden min-[701px]:block" />

              {/* Sidebar Toggle Button (Desktop >= 900px, Cmd+Opt+S) */}
              <button
                type="button"
                onClick={() => setIsSidebarOpen(prev => !prev)}
                aria-label="Toggle Sidebar"
                title={`Toggle Sidebar (${navigator.platform.includes('Mac') ? '⌘⌥S' : 'Ctrl+Alt+S'})`}
                className={`hidden min-[900px]:flex w-7 h-7 rounded-[6px] items-center justify-center transition-colors ${
                  isSidebarOpen
                    ? 'bg-black/5 dark:bg-white/10 text-mac-text shadow-xs'
                    : 'text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <PanelLeft className="w-4 h-4 stroke-[1.8]" />
              </button>

              {/* Back Navigation Chevrons when not on Home */}
              {!isHome && (
                <div className="flex items-center">
                  <Link
                    to="/"
                    aria-label="Back to all tools"
                    title="Back to all tools"
                    className="min-h-[44px] min-w-[44px] sm:w-7 sm:h-7 rounded-[6px] flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" />
                  </Link>
                </div>
              )}

              {/* Mobile Tool Picker Button (<900px) */}
              <button
                type="button"
                onClick={() => setMobilePickerOpen(true)}
                className="min-[900px]:hidden min-h-[44px] min-w-[44px] rounded-[6px] flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                aria-label="Choose another PDF tool"
                title="All Tools"
              >
                <PanelLeft className="w-5 h-5 sm:w-4 sm:h-4" />
              </button>
            </div>

            {/* Center Toolbar Title: Icon + Name */}
            <div className="flex items-center gap-2 max-w-[200px] min-[400px]:max-w-[280px] sm:max-w-[420px] truncate">
              {isHome ? (
                <div className="w-5 h-5 rounded-[5px] bg-mac-accent flex items-center justify-center text-white shrink-0 shadow-xs">
                  <FileText className="w-3 h-3 stroke-[2]" />
                </div>
              ) : (
                <div
                  className="w-5 h-5 rounded-[5px] flex items-center justify-center text-white shrink-0 shadow-xs"
                  style={{ backgroundColor: toolIconColor }}
                >
                  <DynamicIcon name={currentTool?.iconName || 'FileText'} className="w-3 h-3 stroke-[2]" />
                </div>
              )}
              {isHome || currentTool || customTitle ? (
                <h1 className="font-semibold text-xs sm:text-[13px] text-mac-text tracking-tight truncate m-0">
                  {displayTitle}
                </h1>
              ) : (
                <span className="font-semibold text-xs sm:text-[13px] text-mac-text tracking-tight truncate m-0">
                  {displayTitle}
                </span>
              )}
              {currentTool?.badge && (
                <span className="hidden sm:inline-block text-[9px] uppercase tracking-wider font-mono font-medium px-1.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-mac-tertiary border border-black/5 dark:border-white/10">
                  {currentTool.badge}
                </span>
              )}
            </div>

            {/* Right Toolbar Cluster: Contextual actions + Search + Security */}
            <div className="flex items-center gap-1 sm:gap-2">
              {toolbarActions && (
                <div className="flex items-center gap-1">
                  {toolbarActions}
                </div>
              )}

              {/* Visible Mobile Search Button (<=700px, opens Spotlight) */}
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-global-spotlight'))}
                data-testid="mobile-search-button"
                className="min-[701px]:hidden min-h-[44px] min-w-[44px] rounded-[6px] flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                aria-label="Search tools"
                title="Search tools"
              >
                <Search className="w-4 h-4 stroke-[2]" />
              </button>

              {/* macOS-style desktop search field: placeholder "Search", Cmd+K hint (on tool pages) */}
              {!isHome && (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-global-spotlight'))}
                  className="hidden min-[701px]:flex items-center gap-2 px-2.5 py-1 rounded-[6px] bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-secondary hover:text-mac-text transition-colors text-xs border border-mac-separator/40 shadow-xs"
                  title="Search tools (⌘K)"
                >
                  <Search className="w-3 h-3 stroke-[2]" />
                  <span className="font-normal text-[12px]">Search</span>
                  <kbd className="px-1 py-0.2 rounded bg-surface/80 border border-border/60 font-sans text-[10px] text-mac-tertiary">⌘K</kbd>
                </button>
              )}

              {/* Security Pill (on tool pages; Home has TrustChip in top menubar) */}
              {!isHome && (
                <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-success/10 border border-success/20 text-xs text-success">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline font-medium text-[11px] whitespace-nowrap">
                    Processed on your device
                  </span>
                </div>
              )}
            </div>
          </header>

          {/* =========================================================================
              TWO-COLUMN BODY (Translucent Sidebar + Independently Scrolling Workspace)
             ========================================================================= */}
          <div
            className={`flex flex-1 min-h-0 relative ${
              isDesktop ? 'overflow-hidden h-full' : 'overflow-visible h-auto'
            }`}
          >
            {/* Sidebar Column (Desktop >= 900px, 232px wide, full height with own scroll) */}
            {isSidebarOpen && (
              <aside
                className="w-[232px] shrink-0 mac-glass-sidebar hidden min-[900px]:flex flex-col h-full overflow-hidden select-none text-[13px] border-r border-mac-separator/60 transition-all duration-150"
                aria-label="PDF Tools Navigation"
              >
                {/* Scrollable Categories List */}
                <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-3">
                  {sidebarCategories.map((cat) => {
                    const isCollapsed = !!collapsedSections[cat.id];
                    const catColor = getCategoryColor(cat.category);

                    return (
                      <div key={cat.id} className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => toggleSection(cat.id)}
                          className="w-full flex items-center justify-between text-[11px] font-semibold text-mac-secondary px-2 py-1 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/5 transition-colors group"
                        >
                          <span>{cat.label}</span>
                          <ChevronDown
                            className={`w-3 h-3 text-mac-tertiary transition-transform duration-150 ${
                              isCollapsed ? '-rotate-90' : 'rotate-0'
                            }`}
                          />
                        </button>

                        {!isCollapsed && (
                          <div className="space-y-0.5 pt-0.5">
                            {cat.tools.map((tool) => {
                              const isActive = location.pathname === tool.path;
                              const isBeta = tool.status === 'beta' || tool.badge === 'Beta';

                              return (
                                <Link
                                  key={tool.id}
                                  to={tool.path}
                                  className={`w-full h-7 flex items-center gap-2 px-2 rounded-[6px] text-left transition-colors text-[13px] ${
                                    isActive
                                      ? 'bg-black/[0.08] dark:bg-white/[0.12] text-mac-text font-medium'
                                      : 'text-mac-secondary hover:text-mac-text hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                                  }`}
                                >
                                  <div
                                    className="w-4 h-4 flex items-center justify-center shrink-0"
                                    style={{ color: catColor }}
                                  >
                                    <DynamicIcon
                                      name={tool.iconName}
                                      className="w-3.5 h-3.5 shrink-0 stroke-[1.8]"
                                    />
                                  </div>

                                  <span className="truncate flex-1">{tool.name}</span>

                                  {isBeta && (
                                    <span className="text-[9px] uppercase tracking-wider font-mono font-medium px-1 py-0.2 rounded-full bg-black/5 dark:bg-white/10 text-mac-tertiary border border-black/5 dark:border-white/10 shrink-0">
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

                {/* Footer Links pinned to bottom of sidebar on desktop */}
                {isDesktop && (
                  <footer
                    aria-label="Desktop footer"
                    className="shrink-0 p-3 border-t border-mac-separator/40 text-[11px] bg-black/[0.02] dark:bg-white/[0.02] select-none flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-mac-text">{APP_NAME}</span>
                      <span className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono text-mac-secondary font-medium">
                        v{APP_VERSION}
                      </span>
                    </div>

                    <div className="text-[10px] text-mac-tertiary truncate">
                      {APP_TAGLINE}
                    </div>

                    <nav
                      aria-label="Legal and developer links"
                      className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium pt-1 border-t border-mac-separator/30"
                    >
                      <Link to="/privacy" className="text-mac-secondary hover:text-mac-text transition-colors">
                        Privacy
                      </Link>
                      <Link to="/terms" className="text-mac-secondary hover:text-mac-text transition-colors">
                        Terms
                      </Link>
                      <Link to="/licenses" className="text-mac-secondary hover:text-mac-text transition-colors">
                        Licences
                      </Link>
                      <a
                        href={GITHUB_REPO_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-mac-secondary hover:text-mac-text transition-colors inline-flex items-center gap-0.5"
                      >
                        GitHub <ExternalLink className="w-2.5 h-2.5 text-mac-tertiary" />
                      </a>
                      <a
                        href={`${GITHUB_REPO_URL}/issues`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-mac-secondary hover:text-mac-text transition-colors inline-flex items-center gap-0.5"
                      >
                        Report <ExternalLink className="w-2.5 h-2.5 text-mac-tertiary" />
                      </a>
                    </nav>
                  </footer>
                )}
              </aside>
            )}

            {/* Main Content Area (Independently scrolling on desktop, natural on mobile) */}
            <div
              id="main-scroll-pane"
              role="region"
              aria-label="Workspace content"
              className={`flex-1 min-w-0 bg-white dark:bg-[#1E1E1E] transition-colors relative flex flex-col ${
                isDesktop ? 'overflow-y-auto h-full' : 'overflow-visible h-auto'
              }`}
            >
              <Outlet />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Page-End Footer (< 900px) */}
      {!isDesktop && <Footer />}

      {/* Mobile Bottom-Sheet Tool Picker (< 900px) */}
      {mobilePickerOpen && (
        <div
          className="min-[900px]:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150 flex flex-col justify-end"
          onClick={() => setMobilePickerOpen(false)}
        >
          <div
            className="w-full max-h-[75vh] overflow-y-auto mac-glass-window rounded-t-2xl p-4 space-y-3 shadow-2xl border-t border-white/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-mac-tertiary/40 mx-auto mb-3" />
            <div className="flex items-center justify-between pb-2 border-b border-mac-separator text-xs font-semibold text-mac-text">
              <span className="text-sm font-semibold">Switch PDF Tool</span>
              <button
                type="button"
                onClick={() => setMobilePickerOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-mac-accent text-xs font-semibold"
              >
                Done
              </button>
            </div>

            <div className="space-y-4">
              {sidebarCategories.map(cat => (
                <div key={cat.id} className="space-y-1">
                  <div className="text-[11px] font-semibold text-mac-secondary px-2">
                    {cat.label}
                  </div>
                  <div className="space-y-1">
                    {cat.tools.map((tool) => {
                      const isActive = location.pathname === tool.path;
                      const catColor = getCategoryColor(tool.category);
                      return (
                        <Link
                          key={tool.id}
                          to={tool.path}
                          onClick={() => setMobilePickerOpen(false)}
                          className={`w-full h-11 flex items-center justify-between px-3 rounded-[8px] text-left transition-colors ${
                            isActive
                              ? 'bg-black/[0.08] dark:bg-white/[0.12] text-mac-text font-medium'
                              : 'bg-black/5 dark:bg-white/5 text-mac-text hover:bg-black/10 dark:hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <DynamicIcon name={tool.iconName} className="w-4 h-4 shrink-0" style={{ color: catColor }} />
                            <span className="text-xs">{tool.name}</span>
                          </div>
                          {isActive && <span className="text-[11px] text-mac-secondary font-medium">Active</span>}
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
    </>
  );
};
