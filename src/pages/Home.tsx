import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FileText, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Minus, 
  Maximize2, 
  Minimize2,
  UploadCloud,
  AppWindow
} from 'lucide-react';
import { CATEGORIES as REGISTRY_CATEGORIES, getToolsByCategory, getPopularTools } from '../data/tools';
import { ToolCategory } from '../types';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { getToolGradient } from '../utils/toolColors';
import { Spotlight } from '../components/spotlight/Spotlight';
import { APP_NAME } from '../constants/app';
import { TrustChip } from '../components/layout/TrustChip';

const CATEGORIES = [
  { id: 'all', label: 'All Tools' },
  ...REGISTRY_CATEGORIES.map(c => ({ id: c.id, label: c.label })),
];

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isMobileSpotlightOpen, setIsMobileSpotlightOpen] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const [dragToast, setDragToast] = useState<string | null>(null);
  const [isDropzoneDragging, setIsDropzoneDragging] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const fileDropInputRef = useRef<HTMLInputElement>(null);
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const categoryButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Auto-scroll active category chip into view smoothly
  useEffect(() => {
    if (activeCategory && categoryButtonRefs.current[activeCategory]) {
      categoryButtonRefs.current[activeCategory]?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeCategory]);

  // Listen to dock restore window event
  useEffect(() => {
    const handleRestore = () => setIsMinimized(false);
    window.addEventListener('restore-macos-window', handleRestore);
    return () => window.removeEventListener('restore-macos-window', handleRestore);
  }, []);

  // Global keyboard shortcut for ⌘K / Ctrl+K on Home
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>('input[role="combobox"]');
        input?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Categories for the macOS Source List Sidebar derived from registry
  const sidebarCategories = useMemo(() => {
    return REGISTRY_CATEGORIES.map(cat => ({
      id: cat.id,
      label: cat.label,
      tools: getToolsByCategory(cat.id),
    }));
  }, []);

  // Popular tools displayed as the first group in the Launchpad
  const popularTools = useMemo(() => {
    return getPopularTools().slice(0, 6);
  }, []);

  // Grouped tool sections according to active category filter
  const displayGroups = useMemo(() => {
    if (activeCategory === 'all') {
      return [
        { id: 'popular', label: 'Popular', tools: popularTools },
        ...REGISTRY_CATEGORIES.map(cat => ({
          id: cat.id,
          label: cat.label,
          tools: getToolsByCategory(cat.id),
        })),
      ];
    }
    const cat = REGISTRY_CATEGORIES.find(c => c.id === activeCategory);
    return [
      {
        id: activeCategory,
        label: cat ? cat.label : activeCategory,
        tools: getToolsByCategory(activeCategory as ToolCategory),
      },
    ];
  }, [activeCategory, popularTools]);

  // Handle quick file drops onto Home
  const handleQuickUpload = (files: File[]) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv')) {
      navigate('/excel-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.pptx')) {
      navigate('/powerpoint-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.docx')) {
      navigate('/word-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png') || fileName.endsWith('.webp')) {
      navigate('/jpg-to-pdf', { state: { initialFiles: files } });
    } else if (fileName.endsWith('.pdf')) {
      setDroppedFiles(files);
    } else {
      setDragToast(`File type not supported: ${file.name}`);
      setTimeout(() => setDragToast(null), 3000);
    }
  };

  if (isMinimized) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 py-20 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-3 px-5 py-3 rounded-full bg-surface border border-border shadow-elevated hover:border-mac-accent transition-all text-xs font-medium text-mac-text group"
        >
          <AppWindow className="w-4 h-4 text-mac-accent group-hover:scale-110 transition-transform" />
          <span>{APP_NAME} (Minimized) — Click to restore</span>
        </button>
      </div>
    );
  }

  return (
    <div 
      className={`mx-auto px-0 min-[701px]:px-6 lg:px-8 py-0 min-[701px]:py-6 select-none transition-all duration-200 ${
        isMaximized ? 'max-w-none w-full px-0 min-[701px]:px-4' : 'max-w-[1240px]'
      }`}
      onDragOver={(e) => { e.preventDefault(); }}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files) {
          handleQuickUpload(Array.from(e.dataTransfer.files));
        }
      }}
    >
      {/* Floating Drag Rejection Notification Toast */}
      {dragToast && (
        <div 
          role="alert"
          className="fixed top-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-amber-500/90 text-white font-medium text-xs shadow-xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-150 dropzone-shake"
        >
          <span>{dragToast}</span>
        </div>
      )}

      {/* Hidden file input for auto-routing and drag/drop test compliance */}
      <input
        ref={fileDropInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            handleQuickUpload(Array.from(e.target.files));
            e.target.value = '';
          }
        }}
      />

      {/* Full-Screen Spotlight on Mobile when triggered */}
      {isMobileSpotlightOpen && (
        <Spotlight
          mode="overlay"
          isOpen={true}
          onClose={() => setIsMobileSpotlightOpen(false)}
          query={searchQuery}
          onQueryChange={setSearchQuery}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />
      )}

      {/* Native macOS Working Window Container (No nested scrolling; follows content height) */}
      <div className={`mac-glass-window rounded-none min-[701px]:rounded-mac overflow-hidden flex flex-col shadow-none min-[701px]:shadow-2xl border-0 min-[701px]:border border-white/20 dark:border-white/10 transition-all duration-200 h-auto min-h-0`}>
        
        {/* =========================================================================
            WORKING MACOS WINDOW TITLE BAR (Desktop only; hidden <= 700px per requirements)
           ========================================================================= */}
        <div 
          onDoubleClick={() => setIsMaximized(!isMaximized)}
          className="hidden min-[701px]:flex h-11 sm:h-12 border-b border-mac-separator items-center justify-between px-3 sm:px-4 select-none shrink-0 bg-surface-raised/60 dark:bg-surface-raised/40 cursor-default"
        >
          {/* Left: Working macOS Traffic Lights & Chevrons */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Real Working Traffic Light Dots */}
            <div className="flex items-center gap-2 group">
              {/* Red dot: Reset search / view */}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                aria-label="Close window"
                title="Reset filters"
                className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] text-[#4C0000] opacity-90 hover:opacity-100 transition-opacity"
              >
                <X className="w-2 h-2 opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.5]" />
              </button>

              {/* Yellow dot: Minimize window */}
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                aria-label="Minimize window"
                title="Minimize window"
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
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => window.history.back()}
                aria-label="Back"
                title="Back"
                className="w-6 h-6 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => window.history.forward()}
                aria-label="Forward"
                title="Forward"
                className="w-6 h-6 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center: Window Title (App Name) */}
          <div className="flex items-center gap-2">
            <h1 className="sr-only min-[701px]:not-sr-only font-display font-semibold text-xs sm:text-[13px] text-mac-text tracking-tight truncate m-0">
              {APP_NAME}
            </h1>
          </div>

          {/* Right: Security & Status Indicator */}
          <div className="flex items-center gap-2">
            <TrustChip isOnline={typeof navigator !== 'undefined' ? navigator.onLine : true} />
          </div>
        </div>

        {/* =========================================================================
            WINDOW BODY: TWO-COLUMN LAYOUT (Sidebar on desktop + Main Launchpad Pane)
           ========================================================================= */}
        <div className="flex flex-1 relative h-auto">
          
          {/* Left Sidebar: macOS Source List with all 21 tools (Desktop only) */}
          <aside 
            className="w-[220px] shrink-0 mac-glass-sidebar p-3 hidden md:block select-none text-xs border-r border-mac-separator"
            aria-label="Tool Categories"
          >
            <div className="space-y-4">
              {sidebarCategories.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-2 py-1">
                    {cat.label}
                  </div>
                  <div className="space-y-0.5">
                    {cat.tools.map((tool) => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-control text-left transition-colors text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/5 group"
                      >
                        <DynamicIcon 
                          name={tool.iconName} 
                          className="w-3.5 h-3.5 shrink-0 text-mac-tertiary group-hover:text-mac-accent transition-colors" 
                        />
                        <span className="truncate text-[12px]">{tool.name}</span>
                        {tool.badge && (
                          <span className="ml-auto text-[9px] uppercase font-mono px-1 py-0.2 rounded bg-mac-accent/10 text-[#0055D4] dark:text-[#60A5FA] font-medium">
                            {tool.badge}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Right Main Pane: Studio Workspace & Launchpad (No nested scroll; height follows content) */}
          <section 
            aria-label="Studio Workspace" 
            className="flex-1 p-3.5 sm:p-7 flex flex-col justify-start min-w-0 bg-transparent h-auto"
          >
            <div className="w-full max-w-3xl mx-auto flex flex-col items-center">
              
              {/* =========================================================================
                  SPOTLIGHT CAPSULE & GREETING
                 ========================================================================= */}
              <div 
                className="w-full max-w-[700px] mx-auto flex flex-col items-center relative z-30 pt-2 sm:pt-4"
                onClick={() => {
                  if (typeof window !== 'undefined' && window.innerWidth <= 700) {
                    setIsMobileSpotlightOpen(true);
                  }
                }}
              >
                {/* Greeting Line */}
                <div className="text-center text-[13px] font-medium text-mac-secondary dark:text-white/70 mb-2 tracking-normal">
                  What would you like to do?
                </div>

                {/* macOS Tahoe Liquid Glass Spotlight (Inline mode) */}
                <Spotlight
                  mode="inline"
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  activeCategory={activeCategory}
                  onCategoryChange={setActiveCategory}
                  onPanelStateChange={setIsSpotlightOpen}
                />
              </div>

              {/* =========================================================================
                  HORIZONTALLY SCROLLABLE CHIP ROW (Snap, Edge Fade, Active Chip Scrolled)
                 ========================================================================= */}
              <div 
                className={`w-full max-w-full relative my-4 sm:my-5 transition-opacity duration-150 ${
                  isSpotlightOpen ? 'hidden' : 'block'
                }`}
              >
                <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)]">
                  <div 
                    ref={categoryScrollRef}
                    role="tablist"
                    aria-label="Filter tools by category"
                    className="flex items-center gap-1.5 overflow-x-auto scrollbar-none snap-x snap-mandatory px-5 py-1 select-none"
                  >
                    {CATEGORIES.map((cat) => {
                      const isActive = activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          ref={(el) => { categoryButtonRefs.current[cat.id] = el; }}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveCategory(cat.id)}
                          className={`snap-center shrink-0 min-h-[36px] px-3.5 py-1.5 text-[12px] rounded-full transition-all duration-120 whitespace-nowrap border ${
                            isActive 
                              ? 'mac-segmented-tab-active border-mac-accent/30 shadow-xs' 
                              : 'mac-segmented-tab-inactive border-black/5 dark:border-white/10'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* =========================================================================
                  UNIVERSAL DROPZONE & LAUNCHPAD TOOL GRID
                 ========================================================================= */}
              <div 
                className={`w-full space-y-6 sm:space-y-8 transition-all duration-150 ${
                  isSpotlightOpen ? 'hidden' : 'block'
                }`}
              >
                {/* Universal Dropzone (Dashed border contrast >= 3:1, 15px title, 13px help text, 12px chips) */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDropzoneDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDropzoneDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDropzoneDragging(false);
                    if (e.dataTransfer.files) {
                      handleQuickUpload(Array.from(e.dataTransfer.files));
                    }
                  }}
                  onClick={() => fileDropInputRef.current?.click()}
                  className={`group cursor-pointer rounded-[18px] border-[1.5px] border-dashed p-6 sm:p-8 text-center flex flex-col items-center justify-center transition-all select-none border-[var(--dropzone-border)] ${
                    isDropzoneDragging
                      ? 'border-solid border-mac-accent bg-mac-accent/10 shadow-lg scale-[1.008]'
                      : 'hover:border-mac-accent/70 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-mac-accent/10 text-mac-accent flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-6 h-6 stroke-[1.8]" />
                  </div>

                  {/* Primary "Choose files" button on touch devices (@media pointer: coarse) */}
                  <div className="hidden [@media(pointer:coarse)]:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-mac-accent text-white font-medium text-sm shadow-md mb-2">
                    <UploadCloud className="w-4 h-4 stroke-[2]" />
                    <span>Choose files</span>
                  </div>

                  {/* Title: 15px, text-mac-text; hidden 'drop' on touch devices */}
                  <div className="text-[15px] font-semibold text-mac-text [@media(pointer:coarse)]:hidden">
                    Drop any document or image here
                  </div>

                  {/* Help text: 13px, text-mac-secondary */}
                  <p className="text-[13px] text-mac-secondary mt-1">
                    <span className="[@media(pointer:coarse)]:hidden">or click to choose files from device</span>
                    <span className="hidden [@media(pointer:coarse)]:inline">Processed 100% locally on your phone</span>
                  </p>

                  {/* Supported Type Chips: non-monospace, 12px */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                    {['.pdf', '.docx', '.xlsx', '.pptx', '.jpg', '.png'].map((ext) => (
                      <span 
                        key={ext} 
                        className="font-sans px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[12px] font-medium text-mac-secondary"
                      >
                        {ext}
                      </span>
                    ))}
                  </div>
                </div>

                {/* =========================================================================
                    FULL GROUPED TOOL GRID (Launchpad-style: Popular first, ALL 21 tools)
                   ========================================================================= */}
                <div className="space-y-6 sm:space-y-8">
                  {displayGroups.map((group) => (
                    <div key={group.id} className="space-y-3">
                      {/* Section Header */}
                      <div className="flex items-center justify-between px-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-mac-tertiary">
                          {group.label}
                        </div>
                        <span className="text-[11px] text-mac-tertiary">
                          {group.tools.length} {group.tools.length === 1 ? 'tool' : 'tools'}
                        </span>
                      </div>

                      {/* 2-Column Grid on Mobile, 3-Column Grid on Laptop */}
                      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
                        {group.tools.map((tool) => (
                          <button
                            key={`${group.id}-${tool.id}`}
                            type="button"
                            onClick={() => navigate(tool.path)}
                            className="p-3 sm:p-3.5 rounded-[13px] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] border border-mac-separator hover:border-mac-accent/40 text-left transition-all duration-120 group flex flex-col justify-between shadow-xs min-h-[96px] cursor-pointer"
                          >
                            <div className="flex items-start gap-2.5 w-full">
                              <div 
                                className="w-8 h-8 rounded-[8px] flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform shadow-xs mt-0.5"
                                style={{ background: getToolGradient(tool.category) }}
                              >
                                <DynamicIcon name={tool.iconName} className="w-4 h-4 stroke-[1.8]" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[12.5px] sm:text-[13px] font-semibold text-mac-text group-hover:text-mac-accent transition-colors truncate">
                                    {tool.name}
                                  </span>
                                  {tool.badge && (
                                    <span className="text-[8.5px] uppercase font-mono px-1 py-0.2 rounded bg-mac-accent/10 text-mac-accent font-semibold shrink-0">
                                      {tool.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-mac-secondary mt-1 line-clamp-2 min-h-[30px] leading-snug">
                                  {tool.shortSubtitle || tool.description}
                                </p>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

              </div>

            </div>
          </section>

        </div>

      </div>

      {/* Smart Tool Chooser Modal on File Drop */}
      {droppedFiles && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setDroppedFiles(null)}
        >
          <div 
            className="mac-glass-window rounded-mac p-6 max-w-md w-full shadow-2xl border border-white/20 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="w-10 h-10 rounded-full bg-mac-accent/10 text-mac-accent flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5 stroke-[1.75]" />
            </div>

            <div>
              <div className="text-sm font-semibold text-mac-text truncate">
                {droppedFiles[0].name}
              </div>
              <p className="text-xs text-mac-secondary mt-1">
                Choose an action for this document:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate('/compress-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Compress PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/split-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Split PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/organize-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Organize PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/protect-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control mac-glass-window hover:bg-mac-accent hover:text-white transition-colors text-xs font-medium text-mac-text shadow-xs"
              >
                Protect PDF
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setDroppedFiles(null)}
                className="text-xs text-mac-tertiary hover:text-mac-text transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
