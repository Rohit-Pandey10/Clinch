import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  X,
  ArrowUpRight,
  Upload,
  Combine,
  Scissors,
  Minimize2,
  Image,
  Lock,
  FilePenLine,
} from 'lucide-react';
import { CATEGORIES as REGISTRY_CATEGORIES, TOOLS, getToolsByCategory } from '../data/tools';
import { DynamicIcon } from '../components/common/DynamicIcon';
import { Spotlight } from '../components/spotlight/Spotlight';
import { scoreTool } from '../services/search/ranking';

const CATEGORY_TABS = [
  { id: 'all', label: 'All', roleName: 'All' },
  { id: 'organize', label: 'Organize', roleName: 'Organize' },
  { id: 'convert', label: 'Convert', roleName: 'Convert' },
  { id: 'edit', label: 'Edit', roleName: 'Edit' },
  { id: 'optimize-secure', label: 'Optimize & Protect', roleName: 'Optimize & Secure' },
  { id: 'images', label: 'Images', roleName: 'Images' },
];

const VALID_CATEGORY_IDS = new Set(['all', 'organize', 'convert', 'edit', 'optimize-secure', 'images']);

function getCategoryFromHash(): string {
  if (typeof window === 'undefined') return 'all';
  const hash = window.location.hash.replace(/^#/, '');
  if (VALID_CATEGORY_IDS.has(hash)) {
    return hash;
  }
  return 'all';
}

function getCategoryColorVar(categoryId: string): string {
  switch (categoryId) {
    case 'organize':
      return 'var(--cat-organize)';
    case 'convert':
      return 'var(--cat-convert)';
    case 'edit':
      return 'var(--cat-edit)';
    case 'optimize-secure':
      return 'var(--cat-optimize)';
    case 'images':
      return 'var(--cat-images)';
    default:
      return 'var(--text-3)';
  }
}

interface PopularShortcut {
  id: string;
  name: string;
  hint: string;
  path: string;
  icon: React.ReactNode;
}

const POPULAR_SHORTCUTS: PopularShortcut[] = [
  { id: 'edit-pdf', name: 'PDF Editor', hint: 'Edit, sign & crop', path: '/edit-pdf', icon: <FilePenLine className="w-4 h-4" strokeWidth={1.75} /> },
  { id: 'compress-pdf', name: 'Compress', hint: 'Shrink size', path: '/compress-pdf', icon: <Minimize2 className="w-4 h-4" strokeWidth={1.75} /> },
  { id: 'merge-pdf', name: 'Merge', hint: 'Combine files', path: '/merge-pdf', icon: <Combine className="w-4 h-4" strokeWidth={1.75} /> },
  { id: 'split-pdf', name: 'Split', hint: 'Pick pages', path: '/split-pdf', icon: <Scissors className="w-4 h-4" strokeWidth={1.75} /> },
  { id: 'pdf-to-jpg', name: 'PDF to JPG', hint: 'Export images', path: '/pdf-to-jpg', icon: <Image className="w-4 h-4" strokeWidth={1.75} /> },
  { id: 'protect-pdf', name: 'Protect', hint: 'AES-256 lock', path: '/protect-pdf', icon: <Lock className="w-4 h-4" strokeWidth={1.75} /> },
];

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>(getCategoryFromHash);
  const [isMobileSpotlightOpen, setIsMobileSpotlightOpen] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const [droppedKind, setDroppedKind] = useState<'pdf' | 'image'>('pdf');
  const [dragToast, setDragToast] = useState<string | null>(null);
  const [isDropzoneDragging, setIsDropzoneDragging] = useState(false);

  const fileDropInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleSelectCategory = useCallback((catId: string) => {
    setActiveCategory(catId);
    setSearchQuery('');
    const newHash = catId === 'all' ? '#all' : `#${catId}`;
    if (window.location.hash !== newHash) {
      window.history.replaceState(null, '', newHash);
    }
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveCategory(getCategoryFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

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

  const displayGroups = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const baseCategories = activeCategory === 'all'
      ? REGISTRY_CATEGORIES
      : REGISTRY_CATEGORIES.filter(c => c.id === activeCategory);

    return baseCategories
      .map(cat => {
        let tools = getToolsByCategory(cat.id);
        if (query) {
          tools = tools
            .map((t) => ({ tool: t, score: scoreTool(t, query) }))
            .filter((item) => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .map((item) => item.tool);
        }
        return {
          id: cat.id,
          label: cat.label,
          description: cat.description,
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
    } else if (
      fileName.endsWith('.mp4') ||
      fileName.endsWith('.mov') ||
      fileName.endsWith('.m4v') ||
      fileName.endsWith('.webm') ||
      fileName.endsWith('.mkv') ||
      fileName.endsWith('.avi') ||
      fileName.endsWith('.wmv') ||
      fileName.endsWith('.flv') ||
      fileName.endsWith('.3gp') ||
      fileName.endsWith('.ogv')
    ) {
      navigate('/video-converter', { state: { initialFiles: files } });
    } else if (
      fileName.endsWith('.heic') ||
      fileName.endsWith('.heif') ||
      fileName.endsWith('.tiff') ||
      fileName.endsWith('.tif') ||
      fileName.endsWith('.pages') ||
      fileName.endsWith('.numbers') ||
      fileName.endsWith('.key') ||
      fileName.endsWith('.icns')
    ) {
      navigate('/mac-files', { state: { initialFiles: files } });
    } else if (
      fileName.endsWith('.jpg') ||
      fileName.endsWith('.jpeg') ||
      fileName.endsWith('.png') ||
      fileName.endsWith('.webp') ||
      fileName.endsWith('.avif') ||
      fileName.endsWith('.svg') ||
      fileName.endsWith('.ico') ||
      fileName.endsWith('.bmp') ||
      fileName.endsWith('.gif')
    ) {
      setDroppedKind('image');
      setDroppedFiles(files);
    } else if (fileName.endsWith('.pdf')) {
      setDroppedKind('pdf');
      setDroppedFiles(files);
    } else {
      setDragToast(`File type not supported: ${file.name}`);
      setTimeout(() => setDragToast(null), 3000);
    }
  };

  return (
    <section
      aria-label="Clinch Workspace"
      className="flex-1 w-full px-5 sm:px-10 py-8 sm:py-10 flex flex-col justify-start min-w-0 bg-[var(--bg-window)] text-[var(--text-1)]"
    >
      <div className="w-full flex flex-col gap-10">
        {/* Hidden native file input */}
        <input
          ref={fileDropInputRef}
          type="file"
          multiple
          className="hidden"
          accept=".pdf,.docx,.xlsx,.xls,.csv,.pptx,.jpg,.jpeg,.png,.webp,.avif,.svg,.ico,.bmp,.gif,.heic,.heif,.tiff,.tif,.pages,.numbers,.key,.icns,.mp4,.mov,.m4v,.webm,.mkv,.avi,.wmv,.flv,.3gp,.ogv"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleQuickUpload(Array.from(e.target.files));
            }
          }}
        />

        {/* 1. Workbench Lead: Headline + Signature Crop-Mark Dropzone */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pb-8 border-b border-[var(--border)]">
          <div className="lg:col-span-6 flex flex-col gap-4">
            <h1 className="font-display text-4xl sm:text-[2.5rem] font-bold leading-[1.05] tracking-[-0.03em] text-[var(--text-1)]">
              Document &amp; image tools.
              <br />
              Runs locally.
            </h1>
            <p className="font-body text-body-lg text-[var(--text-2)] max-w-[40ch] leading-[1.5]">
              Edit, convert, compress, and secure PDFs and images right in your browser.
            </p>

            {/* Inline Quick Jump Search */}
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (firstMatchingTool && searchQuery.trim()) {
                  navigate(firstMatchingTool.path);
                }
              }}
              className="mt-1 h-11 max-w-[420px] px-3.5 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 flex items-center justify-between gap-2.5 focus-within:border-[var(--accent)] transition-colors"
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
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
                  placeholder="Jump to a tool (heic, mp4, resize, merge…)"
                  className="w-full bg-transparent border-0 p-0 font-body text-body-md text-[var(--text-1)] placeholder:text-[var(--text-3)] outline-none focus:ring-0"
                />
              </div>
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="w-6 h-6 rounded-control flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--border)] font-mono text-xs text-[var(--text-3)] shrink-0 leading-none">
                  ⌘K
                </kbd>
              )}
            </form>
          </div>

          {/* Signature Dropzone Sheet with Print Registration Crop Marks */}
          <div className="lg:col-span-6">
            <div
              role="button"
              tabIndex={0}
              aria-label="Drop PDF files"
              data-dragging={isDropzoneDragging ? 'true' : 'false'}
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
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileDropInputRef.current?.click();
                }
              }}
              className="crop-mark-sheet paper-sheet-shadow p-7 sm:p-8 flex flex-col justify-between min-h-[212px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] select-none"
            >
              <span className="crop-marks-bottom" aria-hidden="true" />

              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-2xl font-semibold leading-tight tracking-[-0.02em] text-[var(--text-1)]">
                    {isDropzoneDragging ? 'Release to open' : 'Drop a file'}
                  </h2>
                  <span className="font-body text-caption text-[var(--text-2)]">
                    Opens the matching tool automatically
                  </span>
                </div>
                <Upload
                  className={`w-5 h-5 shrink-0 transition-transform duration-150 ${
                    isDropzoneDragging
                      ? 'text-[var(--accent-text)] -translate-y-0.5'
                      : 'text-[var(--text-3)]'
                  }`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>

              <div className="pt-8 flex flex-wrap items-end justify-between gap-4">
                <span className="font-mono text-xs text-[var(--text-3)] tabular-nums whitespace-nowrap">
                  PDF · Office · Images · Mac · Video
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileDropInputRef.current?.click();
                  }}
                  className="h-10 px-4 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-label-lg hover:bg-[var(--primary-hover)] active:scale-[0.97] transition-all duration-150 ease-out shrink-0"
                >
                  Choose files
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Toast Notification */}
        {dragToast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[var(--text-1)] text-[var(--bg-window)] px-4 py-2.5 rounded-control text-caption font-medium shadow-elevated">
            {dragToast}
          </div>
        )}

        {/* 2. Quick-Action Strip (Hairline-ruled shelf, NOT 6 identical cards) */}
        {activeCategory === 'all' && !searchQuery && (
          <section aria-label="Popular shortcuts" data-testid="popular-strip" className="flex flex-col gap-3">
            <h2 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
              Frequent actions
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-y border-[var(--border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
              {POPULAR_SHORTCUTS.map((shortcut) => (
                <button
                  key={shortcut.id}
                  type="button"
                  onClick={() => navigate(shortcut.path)}
                  className="group px-3.5 py-3.5 text-left hover:bg-[var(--bg-hover)]/70 active:scale-[0.98] transition-all duration-150 flex flex-col gap-2 cursor-pointer"
                >
                  <span className="text-[var(--text-2)] group-hover:text-[var(--accent-text)] transition-colors">
                    {shortcut.icon}
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="font-headline text-sm font-semibold text-[var(--text-1)] leading-snug">
                      {shortcut.name}
                    </span>
                    <span className="font-caption text-xs text-[var(--text-3)] leading-snug">
                      {shortcut.hint}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 3. Tool Directory Header & Filter Tabs */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div role="tablist" aria-label="Tool categories" className="flex flex-wrap items-center gap-1">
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
                    className={`relative px-3 py-1.5 rounded-control font-label text-label-md transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[var(--text-1)] font-semibold bg-[var(--bg-hover)]'
                        : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-xs text-[var(--text-3)] tabular-nums shrink-0">
              {totalMatchingTools} {totalMatchingTools === 1 ? 'tool' : 'tools'}
            </span>
          </div>

          {/* 4. Hairline Directory Ledger (Full subtitles, zero truncation, zero box soup) */}
          <div className="flex flex-col gap-10" data-testid="tools-grid">
            {totalMatchingTools === 0 ? (
              <div className="py-16 text-center flex flex-col items-center gap-3 border-b border-[var(--border)]">
                <p className="font-body text-body-lg text-[var(--text-2)]">
                  No tool matches “{searchQuery}”.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                    window.history.replaceState(null, '', '#all');
                  }}
                  className="h-9 px-4 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)] text-caption font-medium text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                >
                  Show all {TOOLS.length} tools
                </button>
              </div>
            ) : (
              displayGroups.map((group) => (
                <section key={group.id} aria-label={`${group.label} tools`} className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: getCategoryColorVar(group.id) }}
                        aria-hidden="true"
                      />
                      <h2 className="font-headline text-headline-md font-semibold text-[var(--text-1)]">
                        {group.label}
                      </h2>
                    </div>
                    <span className="hidden sm:inline font-caption text-caption text-[var(--text-3)]">
                      {group.description}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-10 border-t border-[var(--border)]">
                    {group.tools.map((tool) => {
                      const isBeta = tool.badge === 'Beta';

                      return (
                        <Link
                          key={tool.id}
                          id={`tool-opt-${tool.id}`}
                          data-tool-id={tool.id}
                          data-testid="tool-card"
                          to={tool.path}
                          className="group w-full py-3.5 px-2 border-b border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]/60 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-start gap-3.5 min-w-0 flex-1">
                            <DynamicIcon
                              name={tool.iconName}
                              className="w-4 h-4 text-[var(--text-3)] group-hover:text-[var(--accent-text)] shrink-0 mt-1 transition-colors"
                              strokeWidth={1.75}
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-headline text-base font-semibold text-[var(--text-1)]">
                                  {tool.name}
                                </span>
                                {isBeta && (
                                  <span className="px-1.5 py-0.5 rounded bg-[var(--warning-bg)] text-[var(--warning-fg)] font-mono text-xs leading-none shrink-0">
                                    Beta
                                  </span>
                                )}
                              </div>
                              <p className="font-body text-caption text-[var(--text-2)] mt-0.5 leading-snug">
                                {tool.shortSubtitle || tool.description}
                              </p>
                            </div>
                          </div>

                          <ArrowUpRight
                            className="w-4 h-4 text-[var(--text-3)] opacity-40 group-hover:opacity-100 group-hover:text-[var(--accent-text)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Smart Tool Chooser Modal on File Drop */}
      {droppedFiles && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-overlay)]"
          onClick={() => setDroppedFiles(null)}
        >
          <div
            data-testid="smart-tool-chooser"
            className="crop-mark-sheet paper-sheet-shadow p-6 max-w-md w-full space-y-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <span className="crop-marks-bottom" aria-hidden="true" />

            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-[var(--accent-text)] shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="min-w-0">
                <div className="font-headline text-headline-sm font-semibold text-[var(--text-1)] truncate">
                  {droppedFiles[0].name}
                </div>
                <p className="font-caption text-caption text-[var(--text-2)] mt-0.5">
                  {droppedKind === 'image'
                    ? `${droppedFiles.length > 1 ? `${droppedFiles.length} images selected. ` : ''}Pick an image tool:`
                    : 'Pick what to do with this document:'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border)]">
              {(droppedKind === 'image'
                ? [
                    { label: 'Resize Image', desc: 'Change pixels, percentage, or social presets', path: '/resize-image' },
                    { label: 'Compress Image', desc: 'Shrink file size or hit a target KB', path: '/compress-image' },
                    { label: 'Convert Image', desc: 'Switch between JPG, PNG, and WebP', path: '/convert-image' },
                    { label: 'Edit & Crop Image', desc: 'Crop, rotate, adjust tone, or watermark', path: '/edit-image' },
                    { label: 'JPG to PDF', desc: 'Combine image(s) into a single PDF', path: '/jpg-to-pdf' },
                  ]
                : [
                    { label: 'Open in PDF Editor', desc: 'Edit text, annotate, sign, draw, crop & manage pages', path: '/edit-pdf' },
                    { label: 'Compress PDF', desc: 'Reduce file size for email or upload', path: '/compress-pdf' },
                    { label: 'Split PDF', desc: 'Extract individual pages or ranges', path: '/split-pdf' },
                    { label: 'Organize PDF', desc: 'Reorder, rotate, or delete pages', path: '/organize-pdf' },
                    { label: 'Protect PDF', desc: 'Lock with AES-256 encryption', path: '/protect-pdf' },
                  ]
              ).map((action) => (
                <button
                  key={action.path}
                  type="button"
                  onClick={() => navigate(action.path, { state: { initialFiles: droppedFiles } })}
                  className="w-full py-3 px-2 hover:bg-[var(--bg-hover)] flex items-center justify-between text-left transition-colors"
                >
                  <div>
                    <div className="font-headline text-sm font-semibold text-[var(--text-1)]">{action.label}</div>
                    <div className="font-caption text-xs text-[var(--text-2)]">{action.desc}</div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-3)] shrink-0" />
                </button>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDroppedFiles(null)}
                className="h-9 px-3 rounded-control font-caption text-caption text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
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
