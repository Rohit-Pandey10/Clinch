import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  UploadCloud, 
  Star
} from 'lucide-react';
import { CATEGORIES as REGISTRY_CATEGORIES, getToolsByCategory, getPopularTools } from '../data/tools';
import { ToolCategory } from '../types';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { getToolGradient } from '../utils/toolColors';
import { Spotlight } from '../components/spotlight/Spotlight';

const CATEGORIES = [
  { id: 'all', label: 'All Tools' },
  ...REGISTRY_CATEGORIES.map(c => ({ id: c.id, label: c.label })),
];

const VALID_CATEGORY_IDS = new Set(['all', 'organize', 'convert', 'edit', 'optimize-secure']);

function getCategoryFromHash(): string {
  if (typeof window === 'undefined') return 'all';
  const hash = window.location.hash.replace(/^#/, '');
  if (VALID_CATEGORY_IDS.has(hash)) {
    return hash;
  }
  return 'all';
}

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>(getCategoryFromHash);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isMobileSpotlightOpen, setIsMobileSpotlightOpen] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const [dragToast, setDragToast] = useState<string | null>(null);
  const [isDropzoneDragging, setIsDropzoneDragging] = useState(false);

  const fileDropInputRef = useRef<HTMLInputElement>(null);
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const categoryButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Sync category with URL hash
  const handleSelectCategory = useCallback((catId: string) => {
    setActiveCategory(catId);
    const newHash = catId === 'all' ? '#all' : `#${catId}`;
    if (window.location.hash !== newHash) {
      window.history.replaceState(null, '', newHash);
    }
  }, []);

  // Listen to hash changes in window
  useEffect(() => {
    const handleHashChange = () => {
      const cat = getCategoryFromHash();
      setActiveCategory(cat);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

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

  // Popular tools displayed as compact shortcut strip
  const popularTools = useMemo(() => {
    return getPopularTools().slice(0, 6);
  }, []);

  const popularIds = useMemo(() => {
    return new Set(popularTools.map(t => t.id));
  }, [popularTools]);

  // Tool groups strictly deduplicated: each tool appears exactly once in the grid
  const displayGroups = useMemo(() => {
    if (activeCategory === 'all') {
      return REGISTRY_CATEGORIES.map(cat => ({
        id: cat.id,
        label: cat.label,
        tools: getToolsByCategory(cat.id),
      }));
    }
    const cat = REGISTRY_CATEGORIES.find(c => c.id === activeCategory);
    return [
      {
        id: activeCategory,
        label: cat ? cat.label : activeCategory,
        tools: getToolsByCategory(activeCategory as ToolCategory),
      },
    ];
  }, [activeCategory]);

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

  return (
    <section 
      aria-label="Studio Workspace" 
      className="flex-1 p-3.5 sm:p-7 flex flex-col justify-start min-w-0 bg-transparent h-auto"
    >
      <div className="w-full max-w-3xl mx-auto flex flex-col items-center">
        {/* Hidden native file input for universal dropzone */}
        <input
          ref={fileDropInputRef}
          type="file"
          multiple
          className="hidden"
          accept=".pdf,.docx,.xlsx,.xls,.csv,.pptx,.jpg,.jpeg,.png,.webp"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleQuickUpload(Array.from(e.target.files));
            }
          }}
        />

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
          <div className="text-center text-caption font-medium text-text-2 mb-2 tracking-normal">
            What would you like to do?
          </div>

          {/* macOS Tahoe Liquid Glass Spotlight (Inline mode) */}
          <Spotlight
            mode="inline"
            query={searchQuery}
            onQueryChange={setSearchQuery}
            activeCategory={activeCategory}
            onCategoryChange={handleSelectCategory}
            onPanelStateChange={setIsSpotlightOpen}
          />
        </div>

        {/* =========================================================================
            HORIZONTALLY SCROLLABLE CATEGORY TABS (Filters grid & updates URL hash)
           ========================================================================= */}
        <div 
          className={`w-full max-w-full relative my-4 sm:my-5 transition-opacity duration-150 flex justify-center ${
            isSpotlightOpen ? 'hidden' : 'block'
          }`}
        >
          <div className="relative max-w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)]">
            <div 
              ref={categoryScrollRef}
              role="tablist"
              aria-label="Filter tools by category"
              className="inline-flex items-center gap-1 overflow-x-auto scrollbar-none snap-x snap-mandatory px-4 py-1 select-none p-1 bg-black/[0.04] dark:bg-white/[0.05] rounded-full border border-black/[0.05] dark:border-white/[0.08]"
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
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`snap-center shrink-0 min-h-[32px] px-3.5 py-1 text-caption font-medium rounded-full transition-all duration-120 whitespace-nowrap ${
                      isActive 
                        ? 'bg-white dark:bg-[#2B2D37] text-text-1 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_1px_rgba(0,0,0,0.04)] font-semibold' 
                        : 'text-text-2 hover:text-text-1 hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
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
            UNIVERSAL DROPZONE, POPULAR SHORTCUTS & LAUNCHPAD GRID
           ========================================================================= */}
        <div 
          className={`w-full space-y-6 sm:space-y-8 transition-all duration-150 ${
            isSpotlightOpen ? 'hidden' : 'block'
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
            className={`group cursor-pointer rounded-card border p-5 sm:p-7 text-center flex flex-col items-center justify-center transition-all select-none relative overflow-hidden ${
              isDropzoneDragging
                ? 'border-accent bg-accent/10 shadow-elevated scale-[1.004] ring-2 ring-accent/20'
                : 'border-border/70 dark:border-white/[0.08] bg-surface-raised/40 dark:bg-white/[0.02] hover:bg-surface-raised/70 dark:hover:bg-white/[0.04] hover:border-accent/40 shadow-subtle'
            }`}
          >
            <div className="w-11 h-11 rounded-mac bg-accent/10 text-accent flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform shadow-xs">
              <UploadCloud className="w-5 h-5 stroke-[1.8]" />
            </div>

            {/* Primary "Choose files" button on touch devices */}
            <div className="hidden [@media(pointer:coarse)]:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent text-white font-medium text-caption shadow-md mb-2">
              <UploadCloud className="w-4 h-4 stroke-[2]" />
              <span>Choose files</span>
            </div>

            {/* Title: 20px desktop / 18px mobile, text-text-1 */}
            <div className="text-lg sm:text-xl font-semibold text-text-1 tracking-tight [@media(pointer:coarse)]:hidden">
              Drop any document or image here
            </div>

            {/* Help text: text-caption, text-text-2 */}
            <p className="text-caption text-text-2 mt-0.5">
              <span className="[@media(pointer:coarse)]:hidden">or click to choose files from device · 100% private in browser</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Processed 100% locally on your phone</span>
            </p>

            {/* Supported Type Chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2.5">
              {['.pdf', '.docx', '.xlsx', '.pptx', '.jpg', '.png'].map((ext) => (
                <span 
                  key={ext} 
                  className="font-mono px-2 py-0.5 rounded-[5px] bg-black/[0.04] dark:bg-white/[0.06] text-xs font-medium text-text-3 border border-black/[0.04] dark:border-white/[0.05]"
                >
                  {ext}
                </span>
              ))}
            </div>
          </div>

          {/* Toast Notification */}
          {dragToast && (
            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#1E1E1E] text-white px-4 py-2.5 rounded-full text-xs shadow-elevated border border-white/20 animate-in fade-in slide-in-from-bottom-2 duration-150">
              {dragToast}
            </div>
          )}

          {/* =========================================================================
              COMPACT POPULAR STRIP (6 icon shortcuts at top, no duplicate full cards)
             ========================================================================= */}
          {activeCategory === 'all' && (
            <div className="space-y-2 pt-1" data-testid="popular-strip">
              <div className="flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wider text-text-3">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>Popular Shortcuts</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {popularTools.map((tool) => (
                  <button
                    key={`popular-strip-${tool.id}`}
                    type="button"
                    onClick={() => navigate(tool.path)}
                    className="flex flex-col items-center justify-center p-2.5 rounded-mac bg-surface dark:bg-[#1E1F27] hover:bg-surface-raised dark:hover:bg-[#252732] border border-border/70 dark:border-white/[0.08] hover:border-accent/40 text-center transition-all group cursor-pointer shadow-subtle hover:shadow-card"
                  >
                    <div 
                      className="w-7 h-7 rounded-[7px] flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform shadow-xs mb-1.5"
                      style={{ background: getToolGradient(tool.category) }}
                    >
                      <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 stroke-[1.8]" />
                    </div>
                    <span className="text-caption font-medium text-text-1 group-hover:text-accent transition-colors truncate w-full">
                      {tool.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* =========================================================================
              MAIN RESPONSIVE GRID (Each tool appears exactly ONCE in its category)
              CSS grid: repeat(auto-fill, minmax(220px, 1fr)), equal card heights
             ========================================================================= */}
          <div className="space-y-6 sm:space-y-8" data-testid="tools-grid">
            {displayGroups.map((group) => (
              <div key={group.id} className="space-y-3">
                {/* Section Header */}
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-lg font-semibold capitalize text-text-1 tracking-tight">
                    {group.label}
                  </h2>
                </div>

                {/* CSS Grid with repeat(auto-fill, minmax(220px, 1fr)) */}
                <div 
                  className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3"
                  style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}
                >
                  {group.tools.map((tool) => {
                    const isPopular = popularIds.has(tool.id);

                    return (
                      <button
                        key={tool.id}
                        data-tool-id={tool.id}
                        data-testid="tool-card"
                        type="button"
                        onClick={() => navigate(tool.path)}
                        className="p-3.5 sm:p-4 rounded-card bg-surface dark:bg-[#1E1F27] hover:bg-surface-raised dark:hover:bg-[#252732] border border-border/70 dark:border-white/[0.08] hover:border-accent/40 text-left transition-all duration-120 group flex flex-col justify-between shadow-subtle hover:shadow-card hover:-translate-y-0.5 h-full min-h-[96px] cursor-pointer"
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
                              <span className="text-base font-semibold text-text-1 group-hover:text-accent transition-colors truncate">
                                {tool.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {isPopular && (
                                  <span title="Popular tool" className="inline-flex items-center">
                                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  </span>
                                )}
                                {tool.badge && (
                                  <span className="text-xs uppercase px-1.5 py-0.5 rounded bg-warning-bg text-warning-text border border-warning-text/30 font-semibold">
                                    {tool.badge}
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-caption leading-[1.45] text-text-2 mt-1 line-clamp-2 min-h-[30px]">
                              {tool.shortSubtitle || tool.description}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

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

      {/* Mobile Fullscreen Spotlight */}
      {isMobileSpotlightOpen && (
        <Spotlight
          mode="overlay"
          isOpen={isMobileSpotlightOpen}
          onClose={() => setIsMobileSpotlightOpen(false)}
          query={searchQuery}
          onQueryChange={setSearchQuery}
          activeCategory={activeCategory}
          onCategoryChange={handleSelectCategory}
        />
      )}
    </section>
  );
};
