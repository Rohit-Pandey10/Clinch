import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Search, 
  X, 
  CornerDownLeft, 
  Sparkles, 
  ShieldCheck,
  Command,
  FileText
} from 'lucide-react';
import { TOOLS } from '../data/tools';
import { ToolDefinition } from '../types';
import { DynamicIcon } from '../components/common/DynamicIcon';

// Synonyms and task-intent dataset
const TASK_SUGGESTIONS: { phrase: string; toolId: string; synonyms: string[] }[] = [
  { phrase: 'Combine multiple PDF files into one document', toolId: 'merge-pdf', synonyms: ['merge', 'combine', 'join', 'binder', 'stitch', 'collate'] },
  { phrase: 'Reduce file size and compress document', toolId: 'compress-pdf', synonyms: ['compress', 'shrink', 'smaller', 'reduce', 'optimize', 'downsize', 'comp'] },
  { phrase: 'Separate or split pages into individual PDFs', toolId: 'split-pdf', synonyms: ['split', 'cut', 'divide', 'separate', 'break', 'slice'] },
  { phrase: 'Extract specific pages or page ranges', toolId: 'extract-pages', synonyms: ['extract', 'pages', 'pull', 'isolate', 'select'] },
  { phrase: 'Turn or rotate pages 90, 180 or 270 degrees', toolId: 'rotate-pdf', synonyms: ['rotate', 'turn', 'flip', 'orientation', 'landscape', 'portrait'] },
  { phrase: 'Drag, reorder, delete or duplicate pages visually', toolId: 'organize-pdf', synonyms: ['organize', 'reorder', 'sort', 'arrange', 'move'] },
  { phrase: 'Delete unwanted or blank pages from document', toolId: 'delete-pages', synonyms: ['delete', 'remove', 'strip', 'erase', 'clear'] },
  { phrase: 'Apply custom watermark or confidential stamp', toolId: 'watermark', synonyms: ['watermark', 'stamp', 'confidential', 'draft', 'overlay', 'mark'] },
  { phrase: 'Add page numbers, header or footer labels', toolId: 'add-page-numbers', synonyms: ['page numbers', 'header', 'footer', 'bates', 'numbering', 'paginate'] },
  { phrase: 'Convert PDF pages into high-resolution JPG images', toolId: 'pdf-to-jpg', synonyms: ['jpg', 'png', 'images', 'export', 'extract images', 'photo'] },
  { phrase: 'Convert JPG, PNG, and WebP images into a PDF', toolId: 'jpg-to-pdf', synonyms: ['images into pdf', 'photo to pdf', 'picture', 'gallery'] },
  { phrase: 'Stamp custom text or annotations onto pages', toolId: 'add-text', synonyms: ['add text', 'type', 'write', 'annotate', 'label'] },
  { phrase: 'Extract searchable text from scanned PDFs via OCR', toolId: 'ocr-pdf', synonyms: ['ocr', 'scanned', 'tesseract', 'extract text', 'recognize', 'read text'] },
  { phrase: 'Encrypt PDF with AES-256 password protection', toolId: 'protect-pdf', synonyms: ['protect', 'lock', 'password', 'encrypt', 'security', 'secure'] },
  { phrase: 'Decrypt and remove password restrictions from PDF', toolId: 'unlock-pdf', synonyms: ['unlock', 'decrypt', 'remove password', 'unprotect'] },
  { phrase: 'Convert Excel spreadsheets (XLSX, CSV) to PDF tables', toolId: 'excel-to-pdf', synonyms: ['excel', 'xlsx', 'xls', 'csv', 'sheets', 'spreadsheet'] },
  { phrase: 'Convert PowerPoint slides (PPTX) to paginated PDF', toolId: 'powerpoint-to-pdf', synonyms: ['powerpoint', 'pptx', 'ppt', 'slides', 'presentation', 'deck'] },
  { phrase: 'Convert PDF text into editable Word DOCX', toolId: 'pdf-to-word', synonyms: ['pdf to word', 'docx', 'word', 'editable text'] },
  { phrase: 'Convert DOCX documents into clean PDF', toolId: 'word-to-pdf', synonyms: ['word to pdf', 'docx to pdf'] },
  { phrase: 'Crop document viewports and trim margins', toolId: 'crop-pdf', synonyms: ['crop', 'margins', 'trim', 'cut edges'] },
  { phrase: 'Inspect and edit document title, author, metadata', toolId: 'metadata', synonyms: ['metadata', 'author', 'title', 'keywords', 'properties'] },
];

const CATEGORY_GRADIENTS: Record<string, { bg: string; shadow: string }> = {
  popular: {
    bg: 'linear-gradient(135deg, #0A84FF 0%, #0056B3 100%)',
    shadow: '0 8px 18px rgba(0, 122, 255, 0.28)',
  },
  organize: {
    bg: 'linear-gradient(135deg, #5E5CE6 0%, #3634A3 100%)',
    shadow: '0 8px 18px rgba(94, 92, 230, 0.28)',
  },
  convert: {
    bg: 'linear-gradient(135deg, #30D158 0%, #15803D 100%)',
    shadow: '0 8px 18px rgba(48, 209, 88, 0.28)',
  },
  edit: {
    bg: 'linear-gradient(135deg, #FF9F0A 0%, #B45309 100%)',
    shadow: '0 8px 18px rgba(255, 159, 10, 0.28)',
  },
  advanced: {
    bg: 'linear-gradient(135deg, #FF453A 0%, #B91C1C 100%)',
    shadow: '0 8px 18px rgba(255, 69, 58, 0.28)',
  },
};

type CategoryFilter = 'all' | 'popular' | 'organize' | 'convert' | 'edit' | 'optimize' | 'advanced';

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Tools' },
  { id: 'popular', label: 'Popular' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'advanced', label: 'Advanced' },
];

// Popular 6 tools for Desktop Dock
const DOCK_TOOL_IDS = ['merge-pdf', 'split-pdf', 'compress-pdf', 'organize-pdf', 'pdf-to-jpg', 'protect-pdf'];

export const Home: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [dockHoveredIndex, setDockHoveredIndex] = useState<number | null>(null);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const fileDropInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);

  // Global keyboard shortcut: ⌘K or Ctrl K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchFocused(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close spotlight results on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (spotlightRef.current && !spotlightRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleQuickUpload = (files: File[]) => {
    if (!files || files.length === 0) return;

    const firstExt = files[0].name.toLowerCase();
    const isImage = /\.(jpe?g|png|webp|bmp|tiff)$/i.test(firstExt);
    const isDocx = /\.docx$/i.test(firstExt);
    const isSpreadsheet = /\.(xlsx|xls|csv)$/i.test(firstExt);
    const isPptx = /\.pptx$/i.test(firstExt);

    if (isImage) {
      navigate('/jpg-to-pdf', { state: { initialFiles: files } });
      return;
    }
    if (isDocx) {
      navigate('/word-to-pdf', { state: { initialFiles: files } });
      return;
    }
    if (isSpreadsheet) {
      navigate('/excel-to-pdf', { state: { initialFiles: files } });
      return;
    }
    if (isPptx) {
      navigate('/powerpoint-to-pdf', { state: { initialFiles: files } });
      return;
    }

    setDroppedFiles(files);
  };

  // Compute search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (!q) {
      const topHit = TOOLS.find(t => t.id === 'merge-pdf') || TOOLS[0];
      const tools = TOOLS.filter(t => t.isPopular && t.id !== topHit.id).slice(0, 4);
      const suggestions = TASK_SUGGESTIONS.slice(0, 3).map(s => ({
        phrase: s.phrase,
        tool: TOOLS.find(t => t.id === s.toolId)!
      })).filter(s => Boolean(s.tool));

      return { topHit, tools, suggestions };
    }

    const matchedTools = TOOLS.filter(tool => {
      const nameMatch = tool.name.toLowerCase().includes(q);
      const descMatch = tool.description.toLowerCase().includes(q);
      const catMatch = tool.category.toLowerCase().includes(q);
      const taskMatch = TASK_SUGGESTIONS.some(ts => 
        ts.toolId === tool.id && (
          ts.phrase.toLowerCase().includes(q) ||
          ts.synonyms.some(syn => syn.includes(q))
        )
      );
      return nameMatch || descMatch || catMatch || taskMatch;
    });

    let topHit: ToolDefinition | null = null;
    if (matchedTools.length > 0) {
      const exactNameIndex = matchedTools.findIndex(t => t.name.toLowerCase().startsWith(q));
      if (exactNameIndex !== -1) {
        topHit = matchedTools[exactNameIndex];
      } else {
        topHit = matchedTools[0];
      }
    }

    const otherTools = matchedTools.filter(t => t.id !== topHit?.id);

    const matchedSuggestions = TASK_SUGGESTIONS.filter(ts => 
      ts.phrase.toLowerCase().includes(q) ||
      ts.synonyms.some(syn => syn.includes(q))
    ).map(ts => ({
      phrase: ts.phrase,
      tool: TOOLS.find(t => t.id === ts.toolId)!
    })).filter(s => Boolean(s.tool)).slice(0, 3);

    return {
      topHit,
      tools: otherTools,
      suggestions: matchedSuggestions,
    };
  }, [searchQuery]);

  // Flattened list for keyboard arrow navigation
  const flatResultItems = useMemo(() => {
    const items: { type: 'topHit' | 'tool' | 'suggestion'; path: string; label: string }[] = [];
    if (searchResults.topHit) {
      items.push({ type: 'topHit', path: searchResults.topHit.path, label: searchResults.topHit.name });
    }
    searchResults.tools.forEach(t => {
      items.push({ type: 'tool', path: t.path, label: t.name });
    });
    searchResults.suggestions.forEach(s => {
      items.push({ type: 'suggestion', path: s.tool.path, label: s.phrase });
    });
    return items;
  }, [searchResults]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsSearchFocused(false);
      searchInputRef.current?.blur();
      return;
    }

    if (flatResultItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % flatResultItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + flatResultItems.length) % flatResultItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = flatResultItems[selectedIndex];
      if (current) {
        navigate(current.path);
      }
    }
  };

  // Filter tools for the Launchpad grid
  const filteredGridTools = useMemo(() => {
    let list = TOOLS;

    if (activeCategory === 'popular') {
      list = TOOLS.filter(t => t.isPopular || t.category === 'popular');
    } else if (activeCategory === 'optimize') {
      list = TOOLS.filter(t => t.id === 'compress-pdf');
    } else if (activeCategory === 'convert') {
      list = TOOLS.filter(t => t.category === 'convert' || t.id === 'pdf-to-jpg' || t.id === 'jpg-to-pdf');
    } else if (activeCategory !== 'all') {
      list = TOOLS.filter(t => t.category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(t => 
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        TASK_SUGGESTIONS.some(ts => ts.toolId === t.id && ts.phrase.toLowerCase().includes(q))
      );
    }

    return list;
  }, [activeCategory, searchQuery]);

  const dockTools = useMemo(() => {
    return DOCK_TOOL_IDS.map(id => TOOLS.find(t => t.id === id)).filter(Boolean) as ToolDefinition[];
  }, []);

  const totalResultsCount = flatResultItems.length;

  return (
    <div 
      className="relative min-h-[calc(100vh-28px)] flex flex-col justify-between px-3 sm:px-6 lg:px-8 py-8 sm:py-12 select-none"
      onDragOver={(e) => { e.preventDefault(); }}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files) {
          handleQuickUpload(Array.from(e.dataTransfer.files));
        }
      }}
    >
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

      <div className="max-w-[1020px] w-full mx-auto space-y-10 sm:space-y-12">
        
        {/* =========================================================================
            SECTION 1: SPOTLIGHT WINDOW (Centered, 760-860px desktop, full width mobile)
           ========================================================================= */}
        <section className="relative z-30 max-w-[840px] mx-auto w-full" ref={spotlightRef}>
          <div className="mac-glass-spotlight rounded-spotlight transition-all duration-150 relative">
            {/* Spotlight Search Input Bar */}
            <div className="flex items-center h-[68px] sm:h-[76px] px-4 sm:px-6 gap-3.5 relative">
              <Search className="w-5 sm:w-6 h-5 sm:h-6 text-mac-secondary shrink-0 stroke-[1.75]" />
              
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchFocused(true);
                }}
                onFocus={() => setIsSearchFocused(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search for a PDF tool or describe a task"
                aria-label="Search for a PDF tool or describe a task"
                role="combobox"
                aria-expanded={isSearchFocused}
                aria-controls="spotlight-results"
                aria-autocomplete="list"
                className="w-full bg-transparent text-mac-text placeholder:text-mac-tertiary text-lg sm:text-[22px] font-normal tracking-tight focus:outline-none"
              />

              {/* Right Keycap or Clear Button */}
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsSearchFocused(false);
                    searchInputRef.current?.focus();
                  }}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-control bg-black/5 dark:bg-white/10 border border-black/5 dark:border-white/10 text-[11px] font-medium text-mac-tertiary">
                  <Command className="w-3 h-3" />
                  <span>K</span>
                </div>
              )}
            </div>

            {/* Spotlight Results Panel (Floating popover directly connected to search) */}
            {isSearchFocused && (
              <div 
                id="spotlight-results"
                role="listbox"
                className="absolute top-full left-0 right-0 mt-2 z-50 mac-glass-spotlight rounded-spotlight border border-white/20 p-2 max-h-[440px] overflow-y-auto shadow-2xl animate-in fade-in zoom-in-[0.98] duration-150"
              >
                {totalResultsCount === 0 ? (
                  <div className="py-8 px-4 text-center">
                    <p className="text-sm font-medium text-mac-text mb-1">No matching tools</p>
                    <p className="text-xs text-mac-secondary mb-4">
                      Try describing what you need with words like "merge", "compress", or "extract".
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setIsSearchFocused(false);
                        setActiveCategory('all');
                      }}
                      className="px-3 py-1.5 rounded-control bg-mac-control text-xs font-medium text-mac-text hover:bg-mac-control-hover transition-colors"
                    >
                      Reset search filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* 1. TOP HIT */}
                    {searchResults.topHit && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-3 py-1">
                          Top Hit
                        </div>
                        {(() => {
                          const isSelected = selectedIndex === 0;
                          const tool = searchResults.topHit;
                          const gradient = CATEGORY_GRADIENTS[tool.category] || CATEGORY_GRADIENTS.popular;

                          return (
                            <div
                              key={tool.id}
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => navigate(tool.path)}
                              onMouseEnter={() => setSelectedIndex(0)}
                              className={`h-[48px] px-3 rounded-control flex items-center justify-between cursor-pointer transition-colors ${
                                isSelected 
                                  ? 'bg-mac-accent text-white' 
                                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-mac-text'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div 
                                  className="w-8 h-8 rounded-mac flex items-center justify-center text-white shrink-0 shadow-sm"
                                  style={{ background: gradient.bg }}
                                >
                                  <DynamicIcon name={tool.iconName} className="w-4 h-4 stroke-[1.75]" />
                                </div>
                                <div className="truncate">
                                  <div className="text-[13px] font-semibold truncate leading-tight">
                                    {tool.name}
                                  </div>
                                  <div className={`text-[11px] truncate leading-tight ${isSelected ? 'text-white/80' : 'text-mac-secondary'}`}>
                                    {tool.description}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 pl-2">
                                <span className={`text-[11px] font-medium ${isSelected ? 'text-white/90' : 'text-mac-tertiary'}`}>
                                  Open
                                </span>
                                <CornerDownLeft className="w-3 h-3 opacity-80" />
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {/* 2. TOOLS */}
                    {searchResults.tools.length > 0 && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-3 py-1">
                          Tools
                        </div>
                        {searchResults.tools.map((tool, idx) => {
                          const itemIndex = (searchResults.topHit ? 1 : 0) + idx;
                          const isSelected = selectedIndex === itemIndex;
                          const gradient = CATEGORY_GRADIENTS[tool.category] || CATEGORY_GRADIENTS.popular;

                          return (
                            <div
                              key={tool.id}
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => navigate(tool.path)}
                              onMouseEnter={() => setSelectedIndex(itemIndex)}
                              className={`h-[44px] px-3 rounded-control flex items-center justify-between cursor-pointer transition-colors ${
                                isSelected 
                                  ? 'bg-mac-accent text-white' 
                                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-mac-text'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div 
                                  className="w-6 h-6 rounded-[6px] flex items-center justify-center text-white shrink-0 shadow-xs"
                                  style={{ background: gradient.bg }}
                                >
                                  <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 stroke-[1.75]" />
                                </div>
                                <span className="text-[13px] font-medium truncate">{tool.name}</span>
                                <span className={`text-[11px] truncate ${isSelected ? 'text-white/70' : 'text-mac-tertiary'}`}>
                                  — {tool.description}
                                </span>
                              </div>

                              {isSelected && (
                                <div className="flex items-center gap-1 shrink-0 pl-2 text-white/90 text-[11px]">
                                  <span>Open</span>
                                  <CornerDownLeft className="w-3 h-3" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 3. SUGGESTIONS (Task Phrases) */}
                    {searchResults.suggestions.length > 0 && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-3 py-1">
                          Suggestions
                        </div>
                        {searchResults.suggestions.map((sug, idx) => {
                          const itemIndex = (searchResults.topHit ? 1 : 0) + searchResults.tools.length + idx;
                          const isSelected = selectedIndex === itemIndex;

                          return (
                            <div
                              key={sug.phrase}
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => navigate(sug.tool.path)}
                              onMouseEnter={() => setSelectedIndex(itemIndex)}
                              className={`h-[44px] px-3 rounded-control flex items-center justify-between cursor-pointer transition-colors ${
                                isSelected 
                                  ? 'bg-mac-accent text-white' 
                                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-mac-text'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-mac-secondary'}`} />
                                <span className="text-[13px] truncate">{sug.phrase}</span>
                                <span className={`text-[11px] px-1.5 py-0.2 rounded font-medium ${
                                  isSelected ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-mac-secondary'
                                }`}>
                                  {sug.tool.name}
                                </span>
                              </div>

                              {isSelected && (
                                <div className="flex items-center gap-1 shrink-0 pl-2 text-white/90 text-[11px]">
                                  <span>Open</span>
                                  <CornerDownLeft className="w-3 h-3" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Footer navigation hint strip */}
                <div className="mt-2 pt-2 border-t border-mac-separator flex items-center justify-between px-3 text-[11px] text-mac-tertiary">
                  <div className="flex items-center gap-3">
                    <span>↑↓ Navigate</span>
                    <span>↵ Open</span>
                    <span>esc Close</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px]">
                    <ShieldCheck className="w-3 h-3 text-success" />
                    <span>Local processing</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =========================================================================
            SECTION 2: LAUNCHPAD GRID & CATEGORY SEGMENTED CONTROL
           ========================================================================= */}
        <section className="space-y-6">
          {/* macOS Segmented Category Control with Sliding Appearance */}
          <div className="flex items-center justify-center">
            <div 
              role="tablist"
              className="inline-flex p-1 rounded-control mac-glass-window border border-white/20 shadow-sm max-w-full overflow-x-auto"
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
                    className={`px-3 sm:px-4 py-1 text-xs font-medium rounded-control transition-all duration-120 whitespace-nowrap ${
                      isActive 
                        ? 'bg-mac-accent text-white shadow-xs font-semibold' 
                        : 'text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Launchpad-style App Icon Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 gap-y-6 sm:gap-y-8 gap-x-3 sm:gap-x-4">
            {filteredGridTools.map((tool) => {
              const gradient = CATEGORY_GRADIENTS[tool.category] || CATEGORY_GRADIENTS.popular;

              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="group flex flex-col items-center cursor-pointer text-center select-none"
                >
                  {/* Squircle App Icon (64-72px, continuous 22.37% corner) */}
                  <div 
                    className="w-16 h-16 sm:w-[68px] sm:h-[68px] mac-squircle flex items-center justify-center text-white mb-2 transition-transform duration-120 group-hover:scale-105 group-active:scale-95"
                    style={{ 
                      background: gradient.bg,
                      boxShadow: gradient.shadow
                    }}
                  >
                    <DynamicIcon name={tool.iconName} className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.75]" />
                  </div>

                  {/* 12px Label Underneath */}
                  <h3 className="text-[12px] font-medium text-mac-text leading-tight group-hover:text-mac-accent transition-colors max-w-[90px] truncate">
                    {tool.name}
                  </h3>

                  {/* Badge Capsule */}
                  {tool.badge && (
                    <span className="mt-1 text-[9px] uppercase tracking-wider font-semibold px-1.5 py-0.2 rounded-full bg-black/5 dark:bg-white/10 text-mac-secondary border border-black/5 dark:border-white/10">
                      {tool.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* =========================================================================
          SECTION 3: OPTIONAL FLOATING DOCK (Desktop only, 6 popular tools)
         ========================================================================= */}
      <aside 
        className="hidden md:flex justify-center mt-12 pb-2 sticky bottom-3 z-20 pointer-events-none"
        aria-label="Desktop quick dock"
      >
        <div className="mac-glass-dock rounded-2xl px-3 py-2 flex items-end gap-3 pointer-events-auto shadow-2xl transition-all">
          {dockTools.map((tool, index) => {
            const gradient = CATEGORY_GRADIENTS[tool.category] || CATEGORY_GRADIENTS.popular;
            const isHovered = dockHoveredIndex === index;

            return (
              <div 
                key={tool.id} 
                className="relative flex flex-col items-center group"
                onMouseEnter={() => setDockHoveredIndex(index)}
                onMouseLeave={() => setDockHoveredIndex(null)}
              >
                {/* Tooltip on hover */}
                {isHovered && (
                  <div className="absolute -top-8 px-2 py-0.5 rounded-control mac-glass-window text-[11px] font-medium text-mac-text whitespace-nowrap shadow-md border border-white/20 animate-in fade-in zoom-in-95 duration-100">
                    {tool.name}
                  </div>
                )}

                <Link
                  to={tool.path}
                  className="w-11 h-11 mac-squircle flex items-center justify-center text-white transition-transform duration-120 hover:scale-115 active:scale-95"
                  style={{ background: gradient.bg }}
                  aria-label={`Dock ${tool.name}`}
                >
                  <DynamicIcon name={tool.iconName} className="w-5 h-5 stroke-[1.75]" />
                </Link>
                <div className="w-1 h-1 rounded-full bg-mac-tertiary mt-1 opacity-60" />
              </div>
            );
          })}
        </div>
      </aside>

      {/* =========================================================================
          SMART TOOL CHOOSER MODAL (When file is dropped onto Home)
         ========================================================================= */}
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
