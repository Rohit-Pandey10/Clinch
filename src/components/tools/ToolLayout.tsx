import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, 
  ChevronRight, 
  Sidebar as SidebarIcon, 
  ShieldCheck, 
  X,
  Minus,
  Maximize2,
  Minimize2,
  Search,
  Layers,
  AppWindow
} from 'lucide-react';
import { TOOLS } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';

interface ToolLayoutProps {
  title: string;
  description: string;
  iconName: string;
  badge?: string;
  children: React.ReactNode;
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({
  title,
  description,
  iconName,
  badge,
  children,
}) => {
  const [mobilePickerOpen, setMobilePickerOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Listen to dock restore window event
  useEffect(() => {
    const handleRestore = () => setIsMinimized(false);
    window.addEventListener('restore-macos-window', handleRestore);
    return () => window.removeEventListener('restore-macos-window', handleRestore);
  }, []);

  // Categories for the macOS Source List Sidebar
  const sidebarCategories = [
    { id: 'popular', label: 'Favorites', tools: TOOLS.filter(t => t.isPopular) },
    { id: 'organize', label: 'Organize', tools: TOOLS.filter(t => t.category === 'organize' && !t.isPopular) },
    { id: 'convert', label: 'Convert', tools: TOOLS.filter(t => t.category === 'convert') },
    { id: 'edit', label: 'Edit & Security', tools: TOOLS.filter(t => (t.category === 'edit' || t.category === 'advanced') && !t.isPopular) },
  ];

  if (isMinimized) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 py-16 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-3 px-5 py-3 rounded-full bg-surface border border-border shadow-elevated hover:border-mac-accent transition-all text-xs font-medium text-mac-text group"
        >
          <AppWindow className="w-4 h-4 text-mac-accent group-hover:scale-110 transition-transform" />
          <span>{title} (Minimized) — Click or use Dock to restore</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-6 transition-all duration-200 ${
      isMaximized ? 'max-w-none w-full px-2 sm:px-4' : 'max-w-[1240px]'
    }`}>
      {/* Native macOS Window Container */}
      <div className={`mac-glass-window rounded-mac overflow-hidden flex flex-col shadow-2xl border border-white/20 dark:border-white/10 transition-all duration-200 ${
        isMaximized ? 'min-h-[calc(100vh-100px)]' : 'min-h-[680px]'
      }`}>
        
        {/* =========================================================================
            WORKING MACOS WINDOW TITLE BAR & TOOLBAR
           ========================================================================= */}
        <div 
          onDoubleClick={() => setIsMaximized(!isMaximized)}
          className="h-11 sm:h-12 border-b border-mac-separator flex items-center justify-between px-3 sm:px-4 select-none shrink-0 bg-surface-raised/60 dark:bg-surface-raised/40 cursor-default"
        >
          {/* Left: Working macOS Traffic Lights & Navigation Chevrons */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Real Working Traffic Light Dots */}
            <div className="flex items-center gap-2 group">
              {/* Red dot: Close window -> Back to Home */}
              <Link
                to="/"
                aria-label="Close window"
                title="Close window (Return to Home)"
                className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] text-[#4C0000] opacity-90 hover:opacity-100 transition-opacity"
              >
                <X className="w-2 h-2 opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.5]" />
              </Link>

              {/* Yellow dot: Minimize window */}
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                aria-label="Minimize window"
                title="Minimize window to Dock"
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

            <div className="h-4 w-px bg-mac-separator mx-0.5" />

            {/* Back / Forward Navigation Chevrons */}
            <div className="flex items-center gap-0.5">
              <Link
                to="/"
                aria-label="Back to all tools"
                title="Back to all tools"
                className="w-6 h-6 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => window.history.forward()}
                title="Forward"
                className="w-6 h-6 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile / Tablet Sidebar Toggle Button */}
            <button
              type="button"
              onClick={() => setMobilePickerOpen(true)}
              className="md:hidden w-6 h-6 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors ml-1"
              aria-label="Choose another PDF tool"
              title="All Tools"
            >
              <SidebarIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Center: Tool Title & Quick Search Pill */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5">
              <DynamicIcon name={iconName} className="w-4 h-4 text-mac-accent shrink-0" />
              <span className="font-display font-semibold text-xs sm:text-[13px] text-mac-text tracking-tight truncate max-w-[140px] sm:max-w-none">
                {title}
              </span>
              {badge && (
                <span className="text-[9px] uppercase tracking-wider font-mono font-semibold px-1.5 py-0.5 rounded bg-mac-accent/10 text-mac-accent border border-mac-accent/20">
                  {badge}
                </span>
              )}
            </div>

            {/* Spotlight Search Shortcut Button */}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-global-spotlight'))}
              className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-control bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-secondary hover:text-mac-text transition-colors text-[11px] border border-border/40 shadow-xs"
              title="Search PDF tools (⌘K)"
            >
              <Search className="w-3 h-3 stroke-[2]" />
              <span className="font-normal">Finder Search</span>
              <kbd className="px-1 py-0.2 rounded bg-surface border border-border font-mono text-[9px] text-mac-tertiary">⌘K</kbd>
            </button>
          </div>

          {/* Right: Security & Status Indicator */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success/10 border border-success/20 text-[11px] font-mono text-success">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline font-semibold">100% On-Device · RAM Isolated</span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            WINDOW BODY: TWO-COLUMN LAYOUT (Sidebar + Main Workspace)
           ========================================================================= */}
        <div className="flex flex-1 min-h-[620px] relative">
          
          {/* Left Sidebar: macOS Source List (220px, Translucent) */}
          <aside 
            className="w-[220px] shrink-0 mac-glass-sidebar p-3 overflow-y-auto hidden md:block select-none text-xs"
            aria-label="Tool Categories"
          >
            <div className="space-y-4">
              {sidebarCategories.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-2 py-1">
                    {cat.label}
                  </div>
                  <div className="space-y-0.5">
                    {cat.tools.map((tool) => {
                      const isActive = location.pathname === tool.path;
                      return (
                        <Link
                          key={tool.id}
                          to={tool.path}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-control text-left transition-colors ${
                            isActive
                              ? 'bg-mac-accent text-white font-medium shadow-xs'
                              : 'text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/5'
                          }`}
                        >
                          <DynamicIcon 
                            name={tool.iconName} 
                            className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-mac-tertiary'}`} 
                          />
                          <span className="truncate text-[12px]">{tool.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Right Main Pane: Tool Workspace */}
          <section 
            aria-label="Tool Workspace" 
            className="flex-1 p-4 sm:p-8 flex flex-col justify-between overflow-y-auto min-w-0 bg-transparent"
          >
            <div className="w-full max-w-4xl mx-auto space-y-6">
              {/* Tool Header Brief */}
              <div className="pb-4 border-b border-mac-separator flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h1 className="text-xl sm:text-[24px] font-display font-bold tracking-tight text-mac-text">
                    {title}
                  </h1>
                  <p className="text-xs sm:text-[13px] text-mac-secondary mt-1 max-w-2xl leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>

              {/* Tool interactive content */}
              <div className="w-full">
                {children}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* =========================================================================
          MOBILE BOTTOM-SHEET TOOL PICKER (<700px)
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
              <span>Switch PDF Tool</span>
              <button onClick={() => setMobilePickerOpen(false)} className="text-mac-secondary">Done</button>
            </div>

            <div className="space-y-1">
              {TOOLS.map((tool) => {
                const isActive = location.pathname === tool.path;
                return (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    onClick={() => setMobilePickerOpen(false)}
                    className={`w-full h-[52px] flex items-center justify-between px-3 rounded-control text-left transition-colors ${
                      isActive 
                        ? 'bg-mac-accent text-white font-medium' 
                        : 'bg-black/5 dark:bg-white/5 text-mac-text hover:bg-black/10 dark:hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <DynamicIcon name={tool.iconName} className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-medium">{tool.name}</span>
                    </div>
                    {isActive && <span className="text-[11px] opacity-90 font-medium">Active</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
