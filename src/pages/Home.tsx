import React, { useState, useRef, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Search,
  X,
  Upload,
  Combine,
  Scissors,
  Minimize2,
  Image,
  Lock,
  RotateCw
} from 'lucide-react';
import { CATEGORIES as REGISTRY_CATEGORIES, getToolsByCategory } from '../data/tools';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { Spotlight } from '../components/spotlight/Spotlight';
import { APP_NAME, APP_TAGLINE } from '../constants/app';
import { getCategoryTokens } from '../utils/toolColors';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const HeroDemo = lazyWithRetry(() => import('../components/hero/HeroDemo').then(m => ({ default: m.HeroDemo })));

const CATEGORY_TABS = [
  { id: 'all', label: 'All', roleName: 'All' },
  { id: 'organize', label: 'Organize', roleName: 'Organize' },
  { id: 'convert', label: 'Convert', roleName: 'Convert' },
  { id: 'edit', label: 'Edit', roleName: 'Edit' },
  { id: 'optimize-secure', label: 'Optimize & Secure', roleName: 'Optimize & Secure' },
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
  category: string;
  icon: React.ReactNode;
}

const POPULAR_SHORTCUTS: PopularShortcut[] = [
  { id: 'merge-pdf', name: 'Merge', path: '/merge-pdf', category: 'organize', icon: <Combine className="w-4 h-4 stroke-[2]" /> },
  { id: 'compress-pdf', name: 'Compress', path: '/compress-pdf', category: 'optimize-secure', icon: <Minimize2 className="w-4 h-4 stroke-[2]" /> },
  { id: 'split-pdf', name: 'Split', path: '/split-pdf', category: 'organize', icon: <Scissors className="w-4 h-4 stroke-[2]" /> },
  { id: 'pdf-to-jpg', name: 'PDF to JPG', path: '/pdf-to-jpg', category: 'convert', icon: <Image className="w-4 h-4 stroke-[2]" /> },
  { id: 'protect-pdf', name: 'Protect', path: '/protect-pdf', category: 'optimize-secure', icon: <Lock className="w-4 h-4 stroke-[2]" /> },
  { id: 'rotate-pdf', name: 'Rotate', path: '/rotate-pdf', category: 'organize', icon: <RotateCw className="w-4 h-4 stroke-[2]" /> },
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
    setSearchQuery('');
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
      className="flex-1 w-full px-4 sm:px-6 py-6 sm:py-8 flex flex-col justify-start min-w-0 bg-[var(--bg-window)] text-[var(--text-1)] select-none"
    >
      <div className="w-full max-w-content-max mx-auto flex flex-col gap-gutter-xl">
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

        {/* 1. Title + Tagline */}
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-[var(--text-1)]">
            {APP_NAME}
          </h1>
          <p className="font-body text-body-md text-[var(--text-2)]">
            {APP_TAGLINE}
          </p>
        </div>

        {/* 2. Search Field */}
        <div className="flex flex-col gap-gutter-md">
          <form 
            role="search" 
            onSubmit={(e) => e.preventDefault()}
            className="h-11 px-gutter-lg rounded-control bg-[var(--bg-card)] border border-[var(--border)] flex items-center justify-between gap-gutter-md focus-within:border-[var(--accent-text)] transition-colors"
          >
            <div className="flex items-center gap-gutter-sm flex-1">
              <Search className="w-4 h-4 text-[var(--text-3)] shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                role="combobox"
                aria-label="Search tools"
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
                placeholder="Search tools"
                className="w-full bg-transparent border-0 p-0 font-body text-body-md text-[var(--text-1)] placeholder:text-[var(--text-3)] outline-none focus:ring-0"
              />
            </div>
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="w-5 h-5 rounded-control flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="px-gutter-sm py-0.5 rounded bg-[var(--bg-sidebar)] border border-[var(--border)] font-mono text-mono-sm text-[var(--text-3)] shrink-0">
                Cmd+K
              </kbd>
            )}
          </form>
        </div>

        {/* Optional Desktop Hero Demo (Stageshow) */}
        {!searchQuery.trim() && activeCategory === 'all' && (
          <Suspense fallback={null}>
            <HeroDemo />
          </Suspense>
        )}

        {/* 3. Category Filter Tabs */}
        <div role="tablist" aria-label="Tool categories" className="flex flex-wrap items-center gap-gutter-sm">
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
                className={`px-gutter-md py-1.5 rounded-chip font-label text-label-md transition-all select-none whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[var(--text-1)] font-semibold'
                    : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-1)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 4. Universal File Dropzone */}
        {!searchQuery.trim() && (
          <section
            aria-label="Drop PDF files"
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
            className={`rounded-card bg-[var(--bg-card)] border-2 border-dashed p-gutter-xl flex items-center justify-between gap-gutter-lg cursor-pointer transition-colors select-none ${
              isDropzoneDragging
                ? 'border-[var(--accent-text)] bg-[var(--bg-hover)]'
                : 'border-[var(--border-strong)] hover:border-[var(--accent-text)]'
            }`}
          >
            <div className="flex items-center gap-gutter-lg">
              <div className="w-11 h-11 rounded-control bg-[var(--cat-organize-bg)] text-[var(--cat-organize)] flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5 stroke-[2]" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-headline text-headline-sm text-[var(--text-1)]">
                  Drop a PDF to get started
                </span>
                <span className="font-caption text-caption text-[var(--text-2)]">
                  Processed locally in WebAssembly. Zero cloud uploads.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileDropInputRef.current?.click();
              }}
              className="px-gutter-lg py-2.5 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-label-lg shrink-0 hover:bg-[var(--primary-hover)] active:scale-[0.98] transition-all"
            >
              Choose files
            </button>
          </section>
        )}

        {/* Toast Notification */}
        {dragToast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[var(--bg-card)] text-[var(--text-1)] px-4 py-2.5 rounded-chip text-xs shadow-elevated border border-[var(--border-strong)] animate-in fade-in duration-150">
            {dragToast}
          </div>
        )}

        {/* 5. Popular Shortcuts Row */}
        {activeCategory === 'all' && !searchQuery && (
          <section aria-label="Popular shortcuts" className="flex flex-col gap-gutter-sm" data-testid="popular-strip">
            <h2 className="font-badge text-badge uppercase tracking-wider text-[var(--text-3)]">
              Popular
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm">
              {POPULAR_SHORTCUTS.map((shortcut) => {
                const tokens = getCategoryTokens(shortcut.category);
                return (
                  <button
                    key={shortcut.id}
                    type="button"
                    onClick={() => navigate(shortcut.path)}
                    className="p-gutter-sm rounded-card bg-[var(--bg-card)] border border-[var(--border)] hover:bg-[var(--bg-hover)] flex flex-col items-center gap-1.5 text-center cursor-pointer transition-colors"
                  >
                    <span 
                      className="w-8 h-8 rounded-control flex items-center justify-center shrink-0"
                      style={{ backgroundColor: tokens.bg, color: tokens.fg }}
                    >
                      {shortcut.icon}
                    </span>
                    <span className="font-caption text-caption text-[var(--text-1)] truncate w-full">
                      {shortcut.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. Main Tool Cards Grid (Grouped by Category, exactly once per tool) */}
        <div className="flex flex-col gap-gutter-xl" data-testid="tools-grid">
          {totalMatchingTools === 0 ? (
            <div className="text-center py-12 space-y-3">
              <p className="font-body text-body-md text-[var(--text-2)]">No matching tools</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                  window.history.replaceState(null, '', '#all');
                }}
                className="px-4 py-2 rounded-control bg-[var(--bg-card)] border border-[var(--border)] text-caption font-semibold text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                Reset search filters
              </button>
            </div>
          ) : (
            displayGroups.map((group) => {
              const groupTokens = getCategoryTokens(group.id);

              return (
                <section key={group.id} aria-label={`${group.label} tools`} className="flex flex-col gap-gutter-sm">
                  <h2 className="font-badge text-badge uppercase tracking-wider text-[var(--text-3)]">
                    {group.label}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
                    {group.tools.map((tool) => {
                      const isBeta = tool.status === 'beta' || tool.badge === 'Beta' || tool.category === 'convert';
                      const toolTokens = getCategoryTokens(tool.category || group.id);

                      return (
                        <button
                          key={tool.id}
                          id={`tool-opt-${tool.id}`}
                          data-tool-id={tool.id}
                          data-testid="tool-card"
                          type="button"
                          onClick={() => navigate(tool.path)}
                          className="p-gutter-md rounded-card bg-[var(--bg-card)] border border-[var(--border)] hover:bg-[var(--bg-hover)] flex items-start gap-gutter-md cursor-pointer transition-colors text-left"
                        >
                          <span 
                            className="w-9 h-9 rounded-control flex items-center justify-center shrink-0"
                            style={{ backgroundColor: toolTokens.bg, color: toolTokens.fg }}
                          >
                            <DynamicIcon name={tool.iconName} className="w-4 h-4 stroke-[2]" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-headline text-headline-sm text-[var(--text-1)] truncate">
                                {tool.name}
                              </span>
                              {isBeta && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--warning-bg)] text-[var(--warning-fg)] font-badge text-badge shrink-0">
                                  Beta
                                </span>
                              )}
                            </div>
                            <div className="font-caption text-caption text-[var(--text-2)] line-clamp-1 mt-0.5">
                              {tool.shortSubtitle || tool.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>

      {/* Smart Tool Chooser Modal on File Drop */}
      {droppedFiles && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-canvas)]/80 animate-in fade-in duration-150"
          onClick={() => setDroppedFiles(null)}
        >
          <div 
            data-testid="smart-tool-chooser"
            className="bg-[var(--bg-card)] border border-[var(--border)] rounded-card p-6 max-w-md w-full shadow-elevated text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="w-10 h-10 rounded-control bg-[var(--cat-organize-bg)] text-[var(--cat-organize)] flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5 stroke-[2]" />
            </div>

            <div>
              <div className="font-headline text-headline-sm text-[var(--text-1)] truncate">
                {droppedFiles[0].name}
              </div>
              <p className="font-caption text-caption text-[var(--text-2)] mt-1">
                Choose an action for this document:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate('/compress-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control bg-[var(--bg-window)] hover:bg-[var(--bg-hover)] border border-[var(--border)] transition-all font-label text-label-md text-[var(--text-1)]"
              >
                Compress PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/split-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control bg-[var(--bg-window)] hover:bg-[var(--bg-hover)] border border-[var(--border)] transition-all font-label text-label-md text-[var(--text-1)]"
              >
                Split PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/organize-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control bg-[var(--bg-window)] hover:bg-[var(--bg-hover)] border border-[var(--border)] transition-all font-label text-label-md text-[var(--text-1)]"
              >
                Organize PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/protect-pdf', { state: { initialFiles: droppedFiles } })}
                className="p-3 rounded-control bg-[var(--bg-window)] hover:bg-[var(--bg-hover)] border border-[var(--border)] transition-all font-label text-label-md text-[var(--text-1)]"
              >
                Protect PDF
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setDroppedFiles(null)}
                className="font-caption text-caption text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors"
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
