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
import { PaperForgeAppIcon } from '../components/common/PaperForgeAppIcon';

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
  { phrase: 'Convert PowerPoint presentations (PPTX) to paginated PDF', toolId: 'powerpoint-to-pdf', synonyms: ['powerpoint', 'pptx', 'ppt', 'slides', 'presentation', 'deck'] },
  { phrase: 'Convert PDF text into editable Word DOCX', toolId: 'pdf-to-word', synonyms: ['pdf to word', 'docx', 'word', 'editable text'] },
  { phrase: 'Convert DOCX documents into clean PDF', toolId: 'word-to-pdf', synonyms: ['word to pdf', 'docx to pdf'] },
  { phrase: 'Crop document viewports and trim margins', toolId: 'crop-pdf', synonyms: ['crop', 'margins', 'trim', 'cut edges'] },
  { phrase: 'Inspect and edit document title, author, metadata', toolId: 'metadata', synonyms: ['metadata', 'author', 'title', 'keywords', 'properties'] },
];

// Flat macOS Big Sur-style restrained palette (blue, teal, orange, graphite, red)
const TOOL_PALETTES: Record<string, string> = {
  organize: 'linear-gradient(180deg, #2A8BF5 0%, #0B6CD8 100%)',
  convert: 'linear-gradient(180deg, #2ED3C6 0%, #109E94 100%)',
  edit: 'linear-gradient(180deg, #FFA31A 0%, #E66A00 100%)',
  optimize: 'linear-gradient(180deg, #6C6C76 0%, #48484E 100%)',
  advanced: 'linear-gradient(180deg, #FF453A 0%, #D32027 100%)',
};

function getToolGradient(tool: ToolDefinition): string {
  if (tool.id === 'compress-pdf') return TOOL_PALETTES.optimize;
  if (tool.id === 'merge-pdf' || tool.id === 'split-pdf') return TOOL_PALETTES.organize;
  if (tool.id === 'pdf-to-jpg' || tool.id === 'jpg-to-pdf') return TOOL_PALETTES.convert;
  return TOOL_PALETTES[tool.category] || TOOL_PALETTES.organize;
}

const CATEGORIES = [
  { id: 'all', label: 'All Tools' },
  { id: 'popular', label: 'Popular' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'advanced', label: 'Advanced' },
];

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileDropInputRef = useRef<HTMLInputElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

  // Global keyboard shortcut for ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchFocused(true);
      } else if (e.key === 'Escape' && isSearchFocused) {
        setIsSearchFocused(false);
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchFocused]);

  // Click outside to collapse search popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (spotlightRef.current && !spotlightRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered tools and suggestions for Spotlight
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      const initialTools = activeCategory === 'all'
        ? TOOLS.filter(t => t.isPopular)
        : TOOLS.filter(t => t.category === activeCategory);
      
      const topHit = initialTools.length > 0 ? initialTools[0] : TOOLS[0];
      const otherTools = initialTools.filter(t => t.id !== topHit.id).slice(0, 5);
      const suggestions = TASK_SUGGESTIONS.slice(0, 3).map(sug => ({
        ...sug,
        tool: TOOLS.find(t => t.id === sug.toolId) || TOOLS[0]
      }));

      return {
        topHit,
        tools: otherTools,
        suggestions
      };
    }

    const matchedTools = TOOLS.filter((tool) => {
      const nameMatch = tool.name.toLowerCase().includes(query);
      const descMatch = tool.description.toLowerCase().includes(query);
      const catMatch = tool.category.toLowerCase().includes(query);
      const idMatch = tool.id.toLowerCase().includes(query);
      return nameMatch || descMatch || catMatch || idMatch;
    });

    const matchedSuggestions = TASK_SUGGESTIONS.filter((sug) => {
      const phraseMatch = sug.phrase.toLowerCase().includes(query);
      const synonymMatch = sug.synonyms.some(s => s.toLowerCase().includes(query));
      return phraseMatch || synonymMatch;
    }).map(sug => ({
      ...sug,
      tool: TOOLS.find(t => t.id === sug.toolId) || TOOLS[0]
    }));

    let topHit: ToolDefinition | null = null;
    let otherTools: ToolDefinition[] = [];

    if (matchedTools.length > 0) {
      const exactNameIndex = matchedTools.findIndex(
        t => t.name.toLowerCase().startsWith(query) || t.id.toLowerCase().startsWith(query)
      );
      if (exactNameIndex !== -1) {
        topHit = matchedTools[exactNameIndex];
        otherTools = matchedTools.filter((_, idx) => idx !== exactNameIndex);
      } else {
        topHit = matchedTools[0];
        otherTools = matchedTools.slice(1);
      }
    } else if (matchedSuggestions.length > 0) {
      topHit = matchedSuggestions[0].tool;
    }

    return {
      topHit,
      tools: otherTools.slice(0, 5),
      suggestions: matchedSuggestions.slice(0, 4)
    };
  }, [searchQuery, activeCategory]);

  // Flat list of selectable items for keyboard navigation
  const flatResultItems = useMemo(() => {
    const items: { type: 'topHit' | 'tool' | 'suggestion'; path: string }[] = [];
    if (searchResults.topHit) {
      items.push({ type: 'topHit', path: searchResults.topHit.path });
    }
    searchResults.tools.forEach(tool => {
      items.push({ type: 'tool', path: tool.path });
    });
    searchResults.suggestions.forEach(sug => {
      items.push({ type: 'suggestion', path: sug.tool.path });
    });
    return items;
  }, [searchResults]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchResults]);

  // Handle keyboard navigation inside Spotlight
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSearchFocused || flatResultItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % flatResultItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + flatResultItems.length) % flatResultItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatResultItems[selectedIndex]) {
        navigate(flatResultItems[selectedIndex].path);
      }
    } else if (e.key === 'Tab' && searchResults.topHit && searchQuery.trim() !== searchResults.topHit.name) {
      e.preventDefault();
      setSearchQuery(searchResults.topHit.name);
    }
  };

  // Launchpad grid tools filtered by category and search
  const filteredGridTools = useMemo(() => {
    return TOOLS.filter((tool) => {
      const matchesSearch = !searchQuery || 
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (activeCategory === 'all') return true;
      if (activeCategory === 'popular') return tool.isPopular || tool.category === 'popular';
      if (activeCategory === 'optimize') return tool.id === 'compress-pdf';
      if (activeCategory === 'organize') return tool.category === 'organize' || tool.id === 'merge-pdf' || tool.id === 'split-pdf';
      if (activeCategory === 'convert') return tool.category === 'convert' || tool.id === 'pdf-to-jpg' || tool.id === 'jpg-to-pdf';
      if (activeCategory === 'advanced') return tool.category === 'advanced';
      if (activeCategory === 'edit') return tool.category === 'edit';

      return tool.category === activeCategory;
    });
  }, [activeCategory, searchQuery]);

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
    }
  };

  const totalResultsCount = flatResultItems.length;

  return (
    <div 
      className="relative min-h-[calc(100vh-28px)] flex flex-col justify-between px-3 sm:px-6 lg:px-8 select-none"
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

      {/* Main Single Centered Column */}
      <div className="w-full flex flex-col items-center pt-[14vh] sm:pt-[18vh]">
        
        {/* =========================================================================
            SECTION 1: GREETING & SPOTLIGHT WINDOW (22-28% from top, max 880px)
           ========================================================================= */}
        <div className="w-full max-w-[840px] mx-auto flex flex-col items-center relative z-20" ref={spotlightRef}>
          
          {/* Small greeting line */}
          <div className="text-center text-[13px] font-medium text-mac-secondary dark:text-mac-text/80 mb-3 tracking-normal">
            What would you like to do?
          </div>

          {/* Spotlight Capsule Input (Full-radius capsule, 64px high, blur(40px), hairline border) */}
          <div className="w-full mac-glass-spotlight rounded-[28px] transition-all duration-150 relative border border-white/60 dark:border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)]">
            <div className="flex items-center h-[64px] px-4 sm:px-5 gap-3 relative">
              <Search className="w-5 h-5 text-mac-secondary dark:text-white/60 shrink-0 stroke-[1.75]" />
              
              <div className="flex items-center flex-1 min-w-0 gap-2">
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
                  className="w-full bg-transparent text-mac-text dark:text-white placeholder:text-mac-tertiary/70 text-base sm:text-[20px] font-normal tracking-tight focus:outline-none"
                />

                {/* Inline ghost suggestion/action badge (matching reference image e.g. "Craft — Open") */}
                {searchResults.topHit && searchQuery.trim() && (
                  <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] bg-black/5 dark:bg-white/12 border border-black/10 dark:border-white/15 text-[12px] font-medium text-mac-secondary dark:text-white/80 select-none pointer-events-none shrink-0 animate-in fade-in duration-100">
                    <span className="truncate max-w-[150px]">{searchResults.topHit.name}</span>
                    <span className="opacity-60">— Open</span>
                  </div>
                )}
              </div>

              {/* Right Elements: App Squircle Icon & Clear / ⌘K Badge */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Raycast-style Squircle App/Tool Icon on right edge */}
                <PaperForgeAppIcon
                  iconName={searchResults.topHit ? searchResults.topHit.iconName : undefined}
                  gradient={searchResults.topHit ? getToolGradient(searchResults.topHit) : undefined}
                  size={32}
                  className="transition-transform duration-120 hover:scale-105"
                />

                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setIsSearchFocused(false);
                      searchInputRef.current?.focus();
                    }}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors ml-1"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 text-[10px] font-medium text-mac-secondary dark:text-white/70 shadow-xs ml-1">
                    <Command className="w-3 h-3" />
                    <span>K</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Floating Spotlight Results Window (Separated below capsule, rounded-[22px], blur(40px)) */}
          {isSearchFocused && (
            <div 
              id="spotlight-results"
              role="listbox"
              className="mt-2.5 w-full mac-glass-spotlight rounded-[22px] border border-white/60 dark:border-white/15 shadow-[0_28px_70px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_32px_80px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.16)] p-3 max-h-[480px] overflow-y-auto animate-in fade-in duration-120 z-30"
            >
                {/* Quick Category Filter Pills (matching reference image) */}
                <div className="flex items-center gap-1.5 px-2 pb-2.5 overflow-x-auto no-scrollbar border-b border-mac-separator/60 mb-2">
                  {CATEGORIES.map((cat) => {
                    const isCatActive = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveCategory(cat.id);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-full transition-colors shrink-0 ${
                          isCatActive
                            ? 'bg-mac-accent text-white shadow-xs'
                            : 'bg-black/5 dark:bg-white/10 text-mac-secondary hover:text-mac-text hover:bg-black/10 dark:hover:bg-white/15'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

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
                      className="px-3.5 py-1.5 rounded-control bg-mac-control text-xs font-medium text-mac-text hover:bg-mac-control-hover transition-colors"
                    >
                      Reset search filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* 1. HERO TOP HIT ROW (like PdfCraft with tab shortcut in reference image) */}
                    {searchResults.topHit && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-3 py-1">
                          Top Hit
                        </div>
                        {(() => {
                          const isSelected = selectedIndex === 0;
                          const tool = searchResults.topHit;
                          const gradient = getToolGradient(tool);

                          return (
                            <div
                              key={tool.id}
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => navigate(tool.path)}
                              onMouseEnter={() => setSelectedIndex(0)}
                              className={`px-3 py-2.5 rounded-[12px] flex items-center justify-between cursor-pointer transition-all ${
                                isSelected 
                                  ? 'bg-mac-accent text-white shadow-sm' 
                                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-mac-text dark:text-white'
                              }`}
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div 
                                  className="w-9 h-9 rounded-[9px] flex items-center justify-center text-white shrink-0 shadow-[0_2px_5px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.35)]"
                                  style={{ background: gradient }}
                                >
                                  <DynamicIcon name={tool.iconName} className="w-5 h-5 stroke-[1.6]" />
                                </div>
                                <div className="truncate">
                                  <div className="text-[14px] font-semibold truncate leading-tight">
                                    {tool.name}
                                  </div>
                                  <div className={`text-[11px] truncate leading-tight mt-0.5 ${
                                    isSelected ? 'text-white/85' : 'text-mac-secondary dark:text-white/50'
                                  }`}>
                                    {tool.category.toUpperCase()} · {tool.description}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 pl-3">
                                <span className={`text-[11px] font-medium hidden sm:inline ${
                                  isSelected ? 'text-white/95' : 'text-mac-secondary dark:text-white/50'
                                }`}>
                                  Search {tool.name}
                                </span>
                                <kbd className={`px-1.5 py-0.5 rounded-[5px] text-[10px] font-mono border ${
                                  isSelected
                                    ? 'bg-white/20 border-white/30 text-white'
                                    : 'bg-black/5 dark:bg-white/10 border-black/10 dark:border-white/15 text-mac-secondary dark:text-white/60'
                                }`}>
                                  tab
                                </kbd>
                                <div className="flex items-center gap-1 pl-1 text-[11px] font-medium">
                                  <span className="hidden sm:inline">Open</span>
                                  <CornerDownLeft className="w-3.5 h-3.5 opacity-90" />
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {/* 2. MATCHING TOOLS LIST (macOS Raycast result rows) */}
                    {searchResults.tools.length > 0 && (
                      <div className="pt-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-3 py-1">
                          Tools
                        </div>
                        <div className="space-y-0.5">
                        {searchResults.tools.map((tool, idx) => {
                          const itemIndex = (searchResults.topHit ? 1 : 0) + idx;
                          const isSelected = selectedIndex === itemIndex;
                          const gradient = getToolGradient(tool);

                          return (
                            <div
                              key={tool.id}
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => navigate(tool.path)}
                              onMouseEnter={() => setSelectedIndex(itemIndex)}
                              className={`h-[46px] px-3 rounded-[9px] flex items-center justify-between cursor-pointer transition-colors ${
                                isSelected 
                                  ? 'bg-mac-accent text-white shadow-sm' 
                                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-mac-text dark:text-white'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div 
                                  className="w-7 h-7 rounded-[7.5px] flex items-center justify-center text-white shrink-0 shadow-xs"
                                  style={{ background: gradient }}
                                >
                                  <DynamicIcon name={tool.iconName} className="w-4 h-4 stroke-[1.6]" />
                                </div>
                                <div className="truncate">
                                  <div className="text-[13px] font-semibold truncate leading-tight">
                                    {tool.name}
                                  </div>
                                  <div className={`text-[11px] truncate leading-tight mt-0.5 ${
                                    isSelected ? 'text-white/80' : 'text-mac-secondary dark:text-white/50'
                                  }`}>
                                    {tool.category.charAt(0).toUpperCase() + tool.category.slice(1)} · {tool.description}
                                  </div>
                                </div>
                              </div>

                              {isSelected && (
                                <div className="flex items-center gap-1 shrink-0 pl-2 text-white/95 text-[11px] font-medium">
                                  <span>Open</span>
                                  <CornerDownLeft className="w-3 h-3" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                        </div>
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
                <div className="mt-2.5 pt-2 border-t border-mac-separator/60 flex items-center justify-between px-2 text-[11px] text-mac-tertiary">
                  <div className="flex items-center gap-3">
                    <span>↑↓ Navigate</span>
                    <span>↵ Open</span>
                    <span>tab Filter</span>
                    <span>esc Close</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px]">
                    <ShieldCheck className="w-3 h-3 text-success" />
                    <span>100% Client-side</span>
                  </div>
                </div>
              </div>
            )}
        </div>

        {/* =========================================================================
            SECTION 2: SEGMENTED CONTROL (Below Spotlight, mt-8)
           ========================================================================= */}
        <div className="flex items-center justify-center mt-8">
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
                      ? 'bg-white dark:bg-[#3A3A3C] text-mac-text shadow-sm font-semibold' 
                      : 'text-mac-secondary hover:text-mac-text'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            SECTION 3: ICON GRID (Grid starts 48px below segmented control, max 1040px)
           ========================================================================= */}
        <div className="w-full max-w-[1040px] mx-auto mt-12 mb-8">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-x-2 sm:gap-x-4 gap-y-6 justify-items-center">
            {filteredGridTools.map((tool) => {
              const gradient = getToolGradient(tool);

              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="w-[112px] h-[106px] flex flex-col items-center group cursor-pointer text-center select-none"
                >
                  {/* Big Sur Flat Squircle App Icon (60px, two-stop gradient, inner highlight, soft shadow) */}
                  <div 
                    className="w-[60px] h-[60px] rounded-[13.5px] flex items-center justify-center text-white shrink-0 shadow-[0_2px_6px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-120 group-hover:scale-105 group-active:scale-95"
                    style={{ background: gradient }}
                  >
                    <DynamicIcon name={tool.iconName} className="w-7 h-7 stroke-[1.6]" />
                  </div>

                  {/* 12px Label: two lines max, text-wrap: balance, NO ellipsis */}
                  <div className="mt-2 w-full h-[32px] flex items-center justify-center px-1">
                    <h3 className="text-[12px] font-normal text-mac-text leading-[1.25] text-center [text-wrap:balance] line-clamp-2 group-hover:text-mac-accent transition-colors">
                      {tool.name}
                      {tool.badge?.toLowerCase().includes('exp') && (
                        <span 
                          title="Experimental feature" 
                          className="inline-block w-1.5 h-1.5 rounded-full bg-[#FF9500] align-middle ml-1 cursor-help"
                          aria-label="Experimental"
                        />
                      )}
                    </h3>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

      </div>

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
