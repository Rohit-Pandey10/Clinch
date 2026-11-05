import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FileText, 
  ChevronLeft, 
  ChevronRight, 
  Sidebar as SidebarIcon,
  ShieldCheck, 
  X, 
  Minus, 
  Maximize2, 
  Minimize2,
  Search,
  UploadCloud,
  AppWindow,
  Sparkles
} from 'lucide-react';
import { TOOLS } from '../data/tools';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { getToolGradient } from '../utils/toolColors';
import { Spotlight } from '../components/spotlight/Spotlight';

const CATEGORIES = [
  { id: 'all', label: 'All Tools' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'advanced', label: 'Advanced' },
];

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const [dragToast, setDragToast] = useState<string | null>(null);
  const [isDropzoneDragging, setIsDropzoneDragging] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const fileDropInputRef = useRef<HTMLInputElement>(null);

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

  // Categories for the macOS Source List Sidebar (covers all 21 tools uniquely)
  const sidebarCategories = useMemo(() => [
    { id: 'popular', label: 'Favorites', tools: TOOLS.filter(t => t.isPopular) },
    { id: 'organize', label: 'Organize', tools: TOOLS.filter(t => t.category === 'organize' && !t.isPopular) },
    { id: 'convert', label: 'Convert', tools: TOOLS.filter(t => t.category === 'convert' && !t.isPopular) },
    { id: 'edit', label: 'Edit & Security', tools: TOOLS.filter(t => (t.category === 'edit' || t.category === 'advanced' || t.category === 'optimize') && !t.isPopular) },
  ], []);

  // Quick Action popular tools displayed in the main workbench
  const quickActions = useMemo(() => [
    { id: 'merge-pdf', name: 'Merge PDF', desc: 'Combine multiple documents', path: '/merge-pdf', icon: 'Layers', gradient: 'linear-gradient(135deg, #FF8008 0%, #FFC837 100%)' },
    { id: 'compress-pdf', name: 'Compress PDF', desc: 'Reduce file size cleanly', path: '/compress-pdf', icon: 'Minimize2', gradient: 'linear-gradient(135deg, #11998E 0%, #38EF7D 100%)' },
    { id: 'split-pdf', name: 'Split PDF', desc: 'Extract ranges or pages', path: '/split-pdf', icon: 'Scissors', gradient: 'linear-gradient(135deg, #00B4DB 0%, #0083B0 100%)' },
    { id: 'organize-pdf', name: 'Organize PDF', desc: 'Reorder, rotate & delete', path: '/organize-pdf', icon: 'Grid', gradient: 'linear-gradient(135deg, #8E2DE2 0%, #4A00E0 100%)' },
    { id: 'pdf-to-word', name: 'PDF to Word', desc: 'Extract to editable DOCX', path: '/pdf-to-word', icon: 'FileText', gradient: 'linear-gradient(135deg, #2193B0 0%, #6DD5ED 100%)' },
    { id: 'protect-pdf', name: 'Protect PDF', desc: 'AES-256 encryption', path: '/protect-pdf', icon: 'ShieldCheck', gradient: 'linear-gradient(135deg, #F857A6 0%, #FF5858 100%)' },
  ], []);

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
          <span>PaperForge Studio (Minimized) — Click or use Dock to restore</span>
        </button>
      </div>
    );
  }

  return (
    <div 
      className={`mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-6 select-none transition-all duration-200 ${
        isMaximized ? 'max-w-none w-full px-2 sm:px-4' : 'max-w-[1240px]'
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

      {/* Native macOS Working Window Container */}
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
          {/* Left: Working macOS Traffic Lights & Chevrons */}
          <div className="flex items-center gap-3 sm:gap-4">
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

            {/* Mobile / Tablet Sidebar Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden w-6 h-6 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors ml-1"
              aria-label="Choose PDF tool"
              title="All Tools"
            >
              <SidebarIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Center: Window Title & Quick Search Pill */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="font-display font-semibold text-xs sm:text-[13px] text-mac-text tracking-tight truncate">
              PaperForge Studio
            </span>

            {/* Spotlight Finder Trigger */}
            <button
              type="button"
              onClick={() => {
                const input = document.querySelector<HTMLInputElement>('input[role="combobox"]');
                input?.focus();
              }}
              className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-control bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-secondary hover:text-mac-text transition-colors text-[11px] border border-border/40 shadow-xs"
              title="Quick Search (⌘K)"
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
            WINDOW BODY: TWO-COLUMN LAYOUT (Sidebar + Main Studio Workspace)
           ========================================================================= */}
        <div className="flex flex-1 min-h-[620px] relative">
          
          {/* Left Sidebar: macOS Source List with all 21 tools */}
          <aside 
            className="w-[220px] shrink-0 mac-glass-sidebar p-3 overflow-y-auto hidden md:block select-none text-xs border-r border-mac-separator"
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
                          <span className="ml-auto text-[9px] uppercase font-mono px-1 py-0.2 rounded bg-mac-accent/10 text-mac-accent">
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

          {/* Right Main Pane: Studio Workspace & Spotlight Finder */}
          <section 
            aria-label="Studio Workspace" 
            className="flex-1 p-4 sm:p-7 flex flex-col justify-start overflow-y-auto min-w-0 bg-transparent"
          >
            <div className="w-full max-w-3xl mx-auto flex flex-col items-center">
              
              {/* =========================================================================
                  SPOTLIGHT CAPSULE & GREETING
                 ========================================================================= */}
              <div className="w-full max-w-[660px] mx-auto flex flex-col items-center relative z-30 pt-2 sm:pt-4">
                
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
                  SEGMENTED CONTROL (Hidden while Spotlight panel is open)
                 ========================================================================= */}
              <div 
                className={`flex items-center justify-center mt-5 relative z-10 transition-opacity duration-150 ${
                  isSpotlightOpen ? 'hidden' : 'flex'
                }`}
              >
                <div 
                  role="tablist"
                  className="inline-flex p-0.5 rounded-[8px] bg-black/5 dark:bg-white/10 backdrop-blur-md border border-black/5 dark:border-white/10 max-w-full overflow-x-auto shadow-xs"
                >
                  {CATEGORIES.map((cat) => {
                    const isActive = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-3 sm:px-3.5 py-1 text-[12px] font-medium rounded-[6px] transition-all duration-120 whitespace-nowrap ${
                          isActive 
                            ? 'bg-white text-mac-text shadow-sm dark:bg-white/18 dark:text-white dark:shadow-[0_1px_3px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.35)] font-semibold' 
                            : 'text-mac-secondary hover:text-mac-text dark:text-white/70 dark:hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* =========================================================================
                  UNIVERSAL DROPZONE & QUICK ACCESS WORKBENCH
                 ========================================================================= */}
              <div 
                className={`w-full mt-6 space-y-6 transition-all duration-150 ${
                  isSpotlightOpen ? 'opacity-40 pointer-events-none' : 'opacity-100'
                }`}
              >
                {/* Universal Dropzone */}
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
                  className={`group cursor-pointer rounded-[18px] border-[1.5px] border-dashed p-6 sm:p-8 text-center flex flex-col items-center justify-center transition-all select-none ${
                    isDropzoneDragging
                      ? 'border-solid border-mac-accent bg-mac-accent/10 shadow-lg scale-[1.008]'
                      : 'border-mac-separator hover:border-mac-accent/60 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-mac-accent/10 text-mac-accent flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-6 h-6 stroke-[1.8]" />
                  </div>
                  <div className="text-sm font-semibold text-mac-text">
                    Drop any document or image here
                  </div>
                  <p className="text-xs text-mac-secondary mt-1">
                    or click to choose files from device
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                    {['.pdf', '.docx', '.xlsx', '.pptx', '.jpg', '.png'].map((ext) => (
                      <span key={ext} className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[10px] font-mono text-mac-secondary">
                        {ext}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Popular Quick Actions Grid */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-mac-tertiary mb-3 px-1">
                    Quick Document Workflows
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {quickActions.map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => navigate(action.path)}
                        className="p-3 rounded-[12px] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] border border-mac-separator hover:border-mac-accent/40 text-left transition-all duration-120 group flex items-start gap-3 shadow-xs"
                      >
                        <div 
                          className="w-8 h-8 rounded-[8px] flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform shadow-xs"
                          style={{ background: action.gradient }}
                        >
                          <DynamicIcon name={action.icon} className="w-4 h-4 stroke-[1.8]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-mac-text group-hover:text-mac-accent transition-colors truncate">
                            {action.name}
                          </div>
                          <p className="text-[11px] text-mac-secondary truncate mt-0.5">
                            {action.desc}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          </section>

        </div>

      </div>

      {/* Mobile Sidebar Bottom Sheet Drawer */}
      {mobileSidebarOpen && (
        <div 
          className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm animate-in fade-in duration-100 flex items-end"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <div 
            className="w-full max-h-[80vh] overflow-y-auto mac-glass-window rounded-t-mac p-4 space-y-4 shadow-2xl border-t border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-mac-separator">
              <span className="font-display font-semibold text-xs">All PDF Tools (21)</span>
              <button 
                type="button" 
                onClick={() => setMobileSidebarOpen(false)}
                className="text-xs text-mac-secondary hover:text-mac-text"
              >
                Close
              </button>
            </div>
            <div className="space-y-4">
              {sidebarCategories.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary">
                    {cat.label}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {cat.tools.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          setMobileSidebarOpen(false);
                          navigate(tool.path);
                        }}
                        className="flex items-center gap-2 p-2 rounded-control bg-black/5 dark:bg-white/5 text-left text-xs text-mac-text hover:bg-mac-accent hover:text-white transition-colors"
                      >
                        <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{tool.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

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
