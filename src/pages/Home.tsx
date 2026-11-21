import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Upload, 
  Search,
  X,
  Combine,
  Scissors,
  LayoutGrid,
  Image,
  ArrowDownToLine
} from 'lucide-react';
import { CATEGORIES as REGISTRY_CATEGORIES, getToolsByCategory } from '../data/tools';
import { ToolCategory } from '../types';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { Spotlight } from '../components/spotlight/Spotlight';
import { APP_NAME, APP_TAGLINE } from '../constants/app';

const CATEGORY_TABS = [
  { id: 'all', label: 'All tools', roleName: 'All Tools' },
  { id: 'organize', label: 'Organize', roleName: 'Organize' },
  { id: 'convert', label: 'Convert', roleName: 'Convert' },
  { id: 'edit', label: 'Edit', roleName: 'Edit' },
  { id: 'optimize-secure', label: 'Optimize', roleName: 'Optimize & Secure' },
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

interface PopularShortcut {
  id: string;
  name: string;
  path: string;
  iconName: string;
}

const POPULAR_SHORTCUTS: PopularShortcut[] = [
  { id: 'merge-pdf', name: 'Merge PDF', path: '/merge-pdf', iconName: 'Combine' },
  { id: 'split-pdf', name: 'Split PDF', path: '/split-pdf', iconName: 'Scissors' },
  { id: 'organize-pdf', name: 'Organize', path: '/organize-pdf', iconName: 'LayoutGrid' },
  { id: 'pdf-to-word', name: 'PDF to Word', path: '/pdf-to-word', iconName: 'FileText' },
  { id: 'jpg-to-pdf', name: 'JPG to PDF', path: '/jpg-to-pdf', iconName: 'Image' },
  { id: 'compress-pdf', name: 'Compress', path: '/compress-pdf', iconName: 'ArrowDownToLine' },
];

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>(getCategoryFromHash);
  const [isMobileSpotlightOpen, setIsMobileSpotlightOpen] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const [dragToast, setDragToast] = useState<string | null>(null);
  const [isDropzoneDragging, setIsDropzoneDragging] = useState(false);

  const fileDropInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sync category with URL hash
  const handleSelectCategory = useCallback((catId: string) => {
    setActiveCategory(catId);
    setSearchQuery(''); // Intelligently clear search so user sees tools in the selected category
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

  // Global keyboard shortcut for ⌘K / Ctrl+K on Home
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filter tools by active category and search query
  const displayGroups = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const baseCategories = activeCategory === 'all'
      ? REGISTRY_CATEGORIES
      : REGISTRY_CATEGORIES.filter(c => c.id === activeCategory);

    return baseCategories
      .map(cat => {
        let tools = getToolsByCategory(cat.id);
        if (query) {
          tools = tools.filter(t => 
            t.name.toLowerCase().includes(query) || 
            t.description.toLowerCase().includes(query) ||
            t.path.toLowerCase().includes(query)
          );
        }
        return {
          id: cat.id,
          label: cat.label,
          tools,
        };
      })
      .filter(group => group.tools.length > 0);
  }, [activeCategory, searchQuery]);

  const totalMatchingTools = useMemo(() => {
    return displayGroups.reduce((acc, g) => acc + g.tools.length, 0);
  }, [displayGroups]);

  const firstMatchingTool = useMemo(() => {
    return displayGroups[0]?.tools[0];
  }, [displayGroups]);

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
      aria-label="Clinch Workspace" 
      className="flex-1 w-full px-4 sm:px-8 py-8 sm:py-10 flex flex-col justify-start min-w-0 bg-[var(--bg-canvas)]"
    >
      <div className="w-full max-w-[920px] mx-auto space-y-8">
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
            1. HERO TITLE & TAGLINE (Linear / Stripe Caliber Restraint)
           ========================================================================= */}
        <div className="space-y-1.5">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--text-1)]">
            {APP_NAME}
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-2)] font-normal">
            {APP_TAGLINE}
          </p>
        </div>

        {/* =========================================================================
            2. SEARCH CAPSULE & CATEGORY PILLS (Match Stitch Reference)
           ========================================================================= */}
        <div className="space-y-3">
          {/* Search Capsule Input */}
          <div className="relative w-full h-11 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus-within:border-[var(--accent)] focus-within:ring-1 focus-within:ring-[var(--accent)] flex items-center px-3.5 shadow-subtle transition-all">
            <Search className="w-4 h-4 text-[var(--text-3)] shrink-0 mr-2.5" />
            <input
              ref={searchInputRef}
              type="text"
              role="combobox"
              aria-expanded={totalMatchingTools > 0 && searchQuery.trim().length > 0}
              aria-activedescendant={searchQuery.trim().length > 0 && firstMatchingTool ? `tool-opt-${firstMatchingTool.id}` : undefined}
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (val.trim() && activeCategory !== 'all') {
                  setActiveCategory('all');
                  if (window.location.hash !== '#all') {
                    window.history.replaceState(null, '', '#all');
                  }
                }
              }}
              placeholder="Search tools, actions, shortcuts..."
              className="w-full bg-transparent text-sm text-[var(--text-1)] placeholder:text-[var(--text-3)] outline-none font-normal"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)] transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-xs text-[var(--text-3)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded font-sans shrink-0">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Category Filter Pills */}
          <div 
            role="tablist"
            aria-label="Filter tools by category"
            className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1"
          >
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-label={tab.roleName}
                  aria-selected={isActive}
                  onClick={() => handleSelectCategory(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all select-none whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--bg-raised)] text-[var(--text-1)] border border-[var(--border-strong)] shadow-xs'
                      : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)]/60 border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            3. UNIVERSAL DROPZONE (Match Stitch Reference)
            1.5px dashed --border-strong, 16px radius, upload icon tile,
            "Drop a PDF or image here", solid high-contrast "Choose files" button.
            Quietly hidden during active search so matching tools surface immediately.
           ========================================================================= */}
        {!searchQuery.trim() && (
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
            className={`group cursor-pointer rounded-2xl border-[1.5px] border-dashed p-8 sm:p-10 text-center flex flex-col items-center justify-center transition-all select-none relative ${
              isDropzoneDragging
                ? 'border-[var(--accent)] bg-[var(--accent)]/5 scale-[1.004] ring-2 ring-[var(--accent)]/20'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-inset)]/40 hover:border-[var(--text-2)] shadow-subtle'
            }`}
          >
            {/* Centered Upload Icon Tile */}
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-1)] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform shadow-xs">
              <Upload className="w-5 h-5 stroke-[1.8]" />
            </div>

            {/* Heading */}
            <div className="text-base font-medium text-[var(--text-1)] mb-3">
              Drop a PDF or image here
            </div>

            {/* Solid High-Contrast Primary "Choose files" Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileDropInputRef.current?.click();
              }}
              className="px-4 py-2 rounded-lg bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] font-medium text-xs shadow-sm hover:opacity-90 active:scale-[0.98] transition-all mb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              Choose files
            </button>

            {/* Supported Formats Plain Text Line (Zero Monospace) */}
            <p className="text-xs text-[var(--text-3)] font-normal">
              Supports PDF, Word, Excel, PowerPoint, and images
            </p>
          </div>
        )}

        {/* Toast Notification */}
        {dragToast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[var(--bg-raised)] text-[var(--text-1)] px-4 py-2.5 rounded-full text-xs shadow-elevated border border-[var(--border-strong)] animate-in fade-in slide-in-from-bottom-2 duration-150">
            {dragToast}
          </div>
        )}

        {/* =========================================================================
            4. POPULAR SHORTCUTS (6 Tiles in Stitch Grid)
           ========================================================================= */}
        {activeCategory === 'all' && !searchQuery && (
          <div className="space-y-3" data-testid="popular-strip">
            <div className="text-xs font-semibold text-[var(--text-2)] select-none">
              Popular shortcuts
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {POPULAR_SHORTCUTS.map((shortcut) => (
                <button
                  key={shortcut.id}
                  type="button"
                  onClick={() => navigate(shortcut.path)}
                  className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all group cursor-pointer shadow-subtle hover:shadow-card hover:-translate-y-0.5 text-center"
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-1)] mb-2 group-hover:scale-105 transition-transform shadow-xs">
                    <DynamicIcon name={shortcut.iconName} className="w-4 h-4 stroke-[1.8]" />
                  </div>
                  <span className="text-xs font-medium text-[var(--text-1)] truncate w-full">
                    {shortcut.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            5. MAIN RESPONSIVE TOOL GRID (3 Columns in Stitch Layout)
            Preserves ALL 21 tools across the 4 groups. Exactly once per tool.
           ========================================================================= */}
        <div className="space-y-8" data-testid="tools-grid">
          {totalMatchingTools === 0 ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-sm font-medium text-[var(--text-2)]">No matching tools</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                  window.history.replaceState(null, '', '#all');
                }}
                className="px-4 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs text-[var(--text-1)] font-medium transition-colors cursor-pointer"
              >
                Reset search filters
              </button>
            </div>
          ) : (
            displayGroups.map((group) => (
              <div key={group.id} className="space-y-3.5">
                {/* Category Heading */}
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold capitalize text-[var(--text-2)] tracking-tight">
                    {group.label}
                  </h2>
                </div>

                {/* 3 Columns Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {group.tools.map((tool) => {
                    const isBeta = tool.status === 'beta' || tool.badge === 'Beta' || tool.category === 'convert';

                    return (
                      <button
                        key={tool.id}
                        id={`tool-opt-${tool.id}`}
                        data-tool-id={tool.id}
                        data-testid="tool-card"
                        type="button"
                        onClick={() => navigate(tool.path)}
                        className="p-4 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-left transition-all duration-120 group flex flex-col justify-between shadow-subtle hover:shadow-card hover:-translate-y-0.5 min-h-[108px] cursor-pointer"
                      >
                        <div>
                          {/* Squircle Icon & Title */}
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-1)] shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                              <DynamicIcon name={tool.iconName} className="w-4 h-4 stroke-[1.8]" />
                            </div>
                            <span className="text-sm font-semibold text-[var(--text-1)] truncate flex-1">
                              {tool.name}
                            </span>
                            {isBeta && (
                              <span className="text-xs font-medium px-1.5 py-0.5 rounded-full bg-[var(--warning-bg)] text-[var(--warning-fg)] border border-[var(--warning-fg)]/30 shrink-0">
                                Beta
                              </span>
                            )}
                          </div>

                          {/* Description */}
                          <p className="text-xs text-[var(--text-2)] leading-relaxed line-clamp-2">
                            {tool.shortSubtitle || tool.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Smart Tool Chooser Modal on File Drop */}
      {droppedFiles && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setDroppedFiles(null)}
        >
          <div 
            data-testid="smart-tool-chooser"
            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 max-w-md w-full shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-1)] flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5 stroke-[1.8]" />
            </div>

            <div>
              <div className="text-sm font-semibold text-[var(--text-1)] truncate">
                {droppedFiles[0].name}
              </div>
              <p className="text-xs text-[var(--text-2)] mt-1">
                Choose an action for this document:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate('/compress-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-xl bg-[var(--bg-inset)] hover:bg-[var(--bg-raised)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all text-xs font-medium text-[var(--text-1)]"
              >
                Compress PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/split-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-xl bg-[var(--bg-inset)] hover:bg-[var(--bg-raised)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all text-xs font-medium text-[var(--text-1)]"
              >
                Split PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/organize-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-xl bg-[var(--bg-inset)] hover:bg-[var(--bg-raised)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all text-xs font-medium text-[var(--text-1)]"
              >
                Organize PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/protect-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-xl bg-[var(--bg-inset)] hover:bg-[var(--bg-raised)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all text-xs font-medium text-[var(--text-1)]"
              >
                Protect PDF
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setDroppedFiles(null)}
                className="text-xs text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors"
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
