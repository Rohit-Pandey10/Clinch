import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  PanelLeft, 
  ShieldCheck, 
  X,
  Minus,
  Maximize2,
  Minimize2,
  Search,
  AppWindow,
  AlertCircle,
  RefreshCw,
  Info
} from 'lucide-react';
import { TOOLS, CATEGORIES, getToolsByCategory, getToolByPath } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';
import { getCategoryColor } from '../../utils/toolColors';
import { Button } from '../common/Button';
import { SEO_DATA } from '../../data/seoData';

export interface ToolLayoutProps {
  title: string;
  description: string;
  iconName: string;
  badge?: string;
  children: React.ReactNode;
  toolbarActions?: React.ReactNode;
  error?: {
    message: string;
    onRetry?: () => void;
    onReset: () => void;
  } | null;
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({
  title,
  description,
  iconName,
  badge,
  children,
  toolbarActions,
  error,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [mobilePickerOpen, setMobilePickerOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const seoInfo = SEO_DATA[location.pathname];

  // Track collapsed state for sidebar sections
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
  }, []);

  // Listen to dock restore window event
  useEffect(() => {
    const handleRestore = () => setIsMinimized(false);
    window.addEventListener('restore-macos-window', handleRestore);
    return () => window.removeEventListener('restore-macos-window', handleRestore);
  }, []);

  // Single registry-driven source: 5 canonical categories
  const sidebarCategories = useMemo(() => {
    return CATEGORIES.map(cat => ({
      id: cat.id,
      label: cat.label,
      category: cat.id,
      tools: getToolsByCategory(cat.id),
    }));
  }, []);

  // Find current tool category for toolbar icon tinting from registry
  const currentTool = useMemo(() => {
    return getToolByPath(location.pathname);
  }, [location.pathname]);

  const toolCategory = currentTool?.category || 'optimize';
  const toolIconColor = getCategoryColor(toolCategory);

  if (isMinimized) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 py-16 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-3 px-5 py-3 rounded-full bg-surface border border-border shadow-elevated hover:border-mac-accent transition-all text-xs font-medium text-mac-text group"
        >
          <AppWindow className="w-4 h-4 text-mac-accent group-hover:scale-110 transition-transform" />
          <span>{title} (Minimized) — Click to restore</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`mx-auto px-0 sm:px-4 py-0 sm:py-2 transition-all duration-200 select-none ${
      isMaximized ? 'max-w-none w-full px-0 sm:px-2' : 'max-w-[1320px]'
    }`}>
      {/* Native macOS Window Container (adapts to full-bleed at <= 700px) */}
      <div 
        className={`mac-glass-window rounded-none sm:rounded-[14px] overflow-hidden flex flex-col shadow-none sm:shadow-2xl border-0 sm:border border-white/25 dark:border-white/10 transition-all duration-200 relative min-h-screen sm:min-h-[640px] ${
          isMaximized 
            ? 'sm:h-[calc(100dvh-28px-12px)] sm:min-h-[580px]' 
            : 'sm:h-[calc(100dvh-28px-32px)]'
        }`}
      >
        {/* =========================================================================
            B5: UNIFIED TOOLBAR (52px, Compact mobile bar at <= 700px)
           ========================================================================= */}
        <header 
          onDoubleClick={() => setIsMaximized(!isMaximized)}
          className="h-[52px] border-b border-mac-separator/60 flex items-center justify-between px-2 sm:px-4 shrink-0 bg-surface-raised/40 dark:bg-surface-raised/20 cursor-default backdrop-blur-md z-20"
        >
          {/* Left Toolbar Cluster: Traffic Lights + Nav + Tool Picker */}
          <div className="flex items-center gap-1 sm:gap-3">
            {/* macOS Traffic Light Buttons (Hidden on mobile <= 700px) */}
            <div className="hidden min-[701px]:flex items-center gap-2 group mr-1">
              {/* Red dot: Close window -> Return to Home */}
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
                title={isMaximized ? "Restore window size" : "Expand window full screen"}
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

            {/* Sidebar Toggle Button (Cmd+Opt+S) */}
            <button
              type="button"
              onClick={() => setIsSidebarOpen(prev => !prev)}
              aria-label="Toggle Sidebar"
              title={`Toggle Sidebar (${navigator.platform.includes('Mac') ? '⌘⌥S' : 'Ctrl+Alt+S'})`}
              className={`hidden md:flex w-7 h-7 rounded-[6px] items-center justify-center transition-colors ${
                isSidebarOpen 
                  ? 'bg-black/5 dark:bg-white/10 text-mac-text shadow-xs' 
                  : 'text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <PanelLeft className="w-4 h-4 stroke-[1.8]" />
            </button>

            {/* Back Navigation Chevrons with >= 44px Touch Target on Mobile */}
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

            {/* Mobile Bottom-Sheet Tool Picker Button (>= 44px Touch Target) */}
            <button
              type="button"
              onClick={() => setMobilePickerOpen(true)}
              className="md:hidden min-h-[44px] min-w-[44px] rounded-[6px] flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              aria-label="Choose another PDF tool"
              title="All Tools"
            >
              <PanelLeft className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>

          {/* Center Toolbar Title: Icon + Name */}
          <div className="flex items-center gap-2 max-w-[200px] min-[400px]:max-w-[280px] sm:max-w-[420px] truncate">
            <div 
              className="w-5 h-5 rounded-[5px] flex items-center justify-center text-white shrink-0 shadow-xs"
              style={{ backgroundColor: toolIconColor }}
            >
              <DynamicIcon name={iconName} className="w-3 h-3 stroke-[2]" />
            </div>
            <h1 className="font-semibold text-xs sm:text-[13px] text-mac-text tracking-tight truncate m-0">
              {title}
            </h1>
            {badge && (
              <span className="hidden sm:inline-block text-[9px] uppercase tracking-wider font-mono font-medium px-1.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-mac-tertiary border border-black/5 dark:border-white/10">
                {badge}
              </span>
            )}
          </div>

          {/* Right Toolbar Cluster: Contextual actions + Visible Search Button + Security pill */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Optional contextual tool buttons */}
            {toolbarActions && (
              <div className="flex items-center gap-1">
                {toolbarActions}
              </div>
            )}

            {/* Visible Mobile Search Button (>= 44px Touch Target, opens Spotlight full screen) */}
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

            {/* macOS-style desktop search field: placeholder "Search", Cmd+K hint, opens Spotlight */}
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

            {/* Security Pill: "Processed on your device", lock icon, system font, neutral green */}
            <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-success/10 border border-success/20 text-xs text-success">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline font-medium text-[11px] whitespace-nowrap">
                Processed on your device
              </span>
            </div>
          </div>
        </header>

        {/* =========================================================================
            B3: TWO-COLUMN LAYOUT (Translucent Sidebar + Opaque Content)
           ========================================================================= */}
        <div className="flex flex-1 min-h-0 relative overflow-hidden">
          
          {/* B3 & B4: Translucent Sidebar (232px wide, blur 40px, saturate 180%, neutral selection) */}
          {isSidebarOpen && (
            <aside 
              className="w-[232px] shrink-0 mac-glass-sidebar p-2.5 overflow-y-auto hidden md:block select-none text-[13px] border-r border-mac-separator/60 transition-all duration-150"
              aria-label="PDF Tools Navigation"
            >
              <div className="space-y-3">
                {sidebarCategories.map((cat) => {
                  const isCollapsed = !!collapsedSections[cat.id];
                  const catColor = getCategoryColor(cat.category);

                  return (
                    <div key={cat.id} className="space-y-0.5">
                      {/* Section Header: 11px/600, secondary text, sentence case, collapsible with chevron */}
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
                                {/* 16px icon tinted by category color */}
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

                                {/* Quality gate beta capsule */}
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
            </aside>
          )}

          {/* B3 & B6: Content Area (Opaque #FFFFFF light / #1E1E1E dark, max-w 680px centered) */}
          <div 
            role="region"
            aria-label="Tool workspace"
            className="flex-1 overflow-y-auto min-w-0 bg-white dark:bg-[#1E1E1E] transition-colors relative flex flex-col"
          >
            {/* B10: Sliding Error Sheet from toolbar */}
            {error && (
              <div 
                role="alert"
                className="absolute top-0 left-0 right-0 z-30 flex justify-center px-4 animate-in slide-in-from-top-3 duration-200"
              >
                <div className="w-full max-w-lg bg-white/95 dark:bg-[#252528]/95 backdrop-blur-md rounded-b-[12px] p-4 border-x border-b border-danger/30 shadow-2xl flex flex-col items-center text-center gap-2.5">
                  <div className="flex items-center gap-2 text-danger font-semibold text-xs sm:text-[13px]">
                    <AlertCircle className="w-4 h-4 shrink-0 stroke-[2]" />
                    <span>Operation Could Not Complete</span>
                  </div>
                  <p className="text-xs text-mac-secondary max-w-md leading-relaxed">
                    {error.message}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    {error.onRetry && (
                      <Button variant="secondary" size="sm" onClick={error.onRetry}>
                        Try Again
                      </Button>
                    )}
                    <Button variant="primary" size="sm" onClick={error.onReset} leftIcon={<RefreshCw className="w-3 h-3" />}>
                      Select Another File
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* B6: Single column, max-width 680px, centered, with mobile sticky bar clearance */}
            <div className="w-full max-w-[680px] mx-auto px-4 sm:px-6 pt-5 pb-24 sm:pb-12 flex-1 flex flex-col justify-start">
              {/* One-line description at 13px secondary under the toolbar */}
              <p className="text-[13px] text-mac-secondary mb-5 leading-normal">
                {description}
              </p>

              {/* Tool interactive content */}
              <div className="w-full">
                {children}
              </div>

              {/* Tool Guidance & Limits plain paragraph */}
              {currentTool?.guidanceParagraph && (
                <div 
                  data-testid="tool-guidance-limits"
                  className="mt-8 p-3.5 rounded-[10px] bg-black/[0.02] dark:bg-white/[0.02] border border-mac-separator/60 text-xs text-mac-secondary leading-relaxed"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-mac-text mb-1 text-[11px] uppercase tracking-wider text-mac-tertiary">
                    <Info className="w-3.5 h-3.5 text-mac-accent stroke-[2]" />
                    <span>Tool Guidance &amp; Limits</span>
                  </div>
                  <p className="text-mac-secondary">
                    {currentTool.guidanceParagraph}
                  </p>
                </div>
              )}

              {/* On-Page SEO: Accessible Information & FAQs for Crawlers & Users */}
              {seoInfo && (seoInfo.howToSteps || seoInfo.faqs) && (
                <section aria-label="About this tool and FAQs" className="mt-14 pt-6 border-t border-mac-separator/40">
                  <details className="group rounded-[10px] border border-mac-separator/50 bg-black/[0.015] dark:bg-white/[0.015] p-3.5 text-xs text-mac-secondary transition-all">
                    <summary className="cursor-pointer font-medium text-mac-text flex items-center justify-between outline-none select-none">
                      <span className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-mac-accent"></span>
                        About {title} &amp; Frequently Asked Questions
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-mac-tertiary transition-transform group-open:rotate-180" />
                    </summary>

                    <div className="pt-4 space-y-4 text-xs leading-relaxed border-t border-mac-separator/30 mt-3">
                      {seoInfo.howToSteps && (
                        <div>
                          <h2 className="text-[13px] font-semibold text-mac-text mb-2">
                            {seoInfo.howToTitle || `How to use ${title}`}
                          </h2>
                          <ol className="list-decimal list-inside space-y-1.5 text-mac-secondary">
                            {seoInfo.howToSteps.map((step, idx) => (
                              <li key={idx}>
                                <strong className="text-mac-text font-medium">{step.name}:</strong> {step.text}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {seoInfo.faqs && (
                        <div>
                          <h2 className="text-[13px] font-semibold text-mac-text mb-2">Frequently Asked Questions</h2>
                          <dl className="space-y-2.5">
                            {seoInfo.faqs.map((faq, idx) => (
                              <div key={idx}>
                                <dt className="font-semibold text-mac-text">{faq.question}</dt>
                                <dd className="text-mac-secondary mt-0.5">{faq.answer}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      )}

                      <div className="pt-2 text-[11px] text-mac-tertiary flex items-center gap-1.5 border-t border-mac-separator/20">
                        <span>🔒</span>
                        <span>Zero server uploads — 100% in-browser client-side RAM execution.</span>
                      </div>
                    </div>
                  </details>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          MOBILE BOTTOM-SHEET TOOL PICKER (<768px)
         ========================================================================= */}
      {mobilePickerOpen && (
        <div 
          className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150 flex flex-col justify-end"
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
    </div>
  );
};
