import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  X, 
  ChevronRight,
  FolderOpen,
  Globe,
  FileText
} from 'lucide-react';
import { TOOLS } from '../../data/tools';
import { ToolDefinition } from '../../types';
import { PaperForgeAppIcon } from '../common/PaperForgeAppIcon';
import { searchTools, filterByCategory, computeGhostCompletion } from '../../services/search/ranking';
import { getRecentToolIds, addRecentTool } from '../../services/search/recentTools';

export interface SpotlightProps {
  mode: 'inline' | 'overlay';
  isOpen?: boolean;
  onClose?: () => void;
  className?: string;
  initialQuery?: string;
  query?: string;
  onQueryChange?: (q: string) => void;
  activeCategory?: string;
  onCategoryChange?: (cat: string) => void;
  onPanelStateChange?: (isOpen: boolean) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'recent', label: 'Recent' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'advanced', label: 'Advanced' },
];

interface FormatCardInfo {
  matchKeywords: string[];
  title: string;
  subtitle: string;
  badge: string;
}

const FORMAT_CARDS: FormatCardInfo[] = [
  {
    matchKeywords: ['pdf', 'dpdf', 'acrobat'],
    title: 'PDF',
    subtitle: 'Family of file formats used to present documents',
    badge: 'Standard',
  },
  {
    matchKeywords: ['word', 'docx', 'doc'],
    title: 'Word Document',
    subtitle: 'Microsoft Word OpenXML document format (.docx)',
    badge: 'DOCX',
  },
  {
    matchKeywords: ['excel', 'xlsx', 'xls', 'spreadsheet'],
    title: 'Excel Spreadsheet',
    subtitle: 'Microsoft Excel OpenXML spreadsheet format (.xlsx)',
    badge: 'XLSX',
  },
  {
    matchKeywords: ['powerpoint', 'pptx', 'ppt', 'slides'],
    title: 'PowerPoint Presentation',
    subtitle: 'Microsoft PowerPoint presentation format (.pptx)',
    badge: 'PPTX',
  },
];

export const Spotlight: React.FC<SpotlightProps> = ({
  mode,
  isOpen = true,
  onClose,
  className = '',
  initialQuery = '',
  query: controlledQuery,
  onQueryChange,
  activeCategory: controlledCategory,
  onCategoryChange,
  onPanelStateChange,
}) => {
  const navigate = useNavigate();
  const [internalQuery, setInternalQuery] = useState(initialQuery);
  const [internalCategory, setInternalCategory] = useState<string>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);
  const [textWidth, setTextWidth] = useState(0);

  const query = controlledQuery !== undefined ? controlledQuery : internalQuery;
  const setQuery = useCallback(
    (newQ: string) => {
      if (onQueryChange) {
        onQueryChange(newQ);
      } else {
        setInternalQuery(newQ);
      }
    },
    [onQueryChange]
  );

  const activeCategory = controlledCategory !== undefined ? controlledCategory : internalCategory;
  const setActiveCategory = useCallback(
    (newCat: string) => {
      if (onCategoryChange) {
        onCategoryChange(newCat);
      } else {
        setInternalCategory(newCat);
      }
    },
    [onCategoryChange]
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const filePickerRef = useRef<HTMLInputElement>(null);

  const matchingFormatCard = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return FORMAT_CARDS.find((fc) => fc.matchKeywords.some((k) => q === k || q.startsWith(k) || k.startsWith(q))) || null;
  }, [query]);

  // Sync recents on mount and when modal opens
  useEffect(() => {
    setRecentToolIds(getRecentToolIds());
  }, [isOpen]);

  // Focus management
  useEffect(() => {
    if (mode === 'overlay' && isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [mode, isOpen]);

  // Measure typed text width to position inline ghost completion chip (exactly 2px gap)
  useEffect(() => {
    if (measureRef.current) {
      setTextWidth(measureRef.current.getBoundingClientRect().width);
    }
  }, [query]);

  // Click outside listener for inline mode
  useEffect(() => {
    if (mode !== 'inline') return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [mode]);

  // Escape key listener for overlay mode
  useEffect(() => {
    if (mode !== 'overlay' || !isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, isOpen, onClose]);

  // Compute search results using ranking service
  const searchResults = useMemo(() => {
    return searchTools(query, activeCategory, TOOLS, recentToolIds);
  }, [query, activeCategory, recentToolIds]);

  const { topHit, results, ghostCompletion } = searchResults;

  // Flattened results list for arrow key navigation
  const flatItems: ToolDefinition[] = useMemo(() => {
    if (!topHit) return [];
    return [topHit, ...results];
  }, [topHit, results]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeCategory]);

  // Select and navigate to tool
  const handleSelectTool = useCallback(
    (tool: ToolDefinition) => {
      addRecentTool(tool.id);
      setRecentToolIds(getRecentToolIds());
      if (mode === 'overlay') {
        onClose?.();
      } else {
        setIsFocused(false);
      }
      navigate(tool.path);
    },
    [mode, onClose, navigate]
  );

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % flatItems.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
    } else if (e.key === 'Tab' || e.key === 'ArrowRight') {
      // Tab or Right Arrow accepts autocomplete completion
      if (ghostCompletion && ghostCompletion.remainder && topHit) {
        e.preventDefault();
        setQuery(topHit.name);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatItems[selectedIndex]) {
        handleSelectTool(flatItems[selectedIndex]);
      } else if (topHit) {
        handleSelectTool(topHit);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (query) {
        setQuery('');
      } else if (mode === 'overlay') {
        onClose?.();
      } else {
        setIsFocused(false);
        inputRef.current?.blur();
      }
    }
  };

  // Determine available categories (only show 'Recent' if >=1 recent tool exists)
  const availableCategories = useMemo(() => {
    if (recentToolIds.length === 0) {
      return CATEGORIES.filter((c) => c.id !== 'recent');
    }
    return CATEGORIES;
  }, [recentToolIds]);

  // Panel visibility
  // In inline mode, panel is open when user is focused or has typed a query
  // In overlay mode, panel is always open
  const isPanelOpen = mode === 'overlay' || isFocused || query.length > 0;

  // Notify parent of panel open/close state
  useEffect(() => {
    onPanelStateChange?.(isPanelOpen);
  }, [isPanelOpen, onPanelStateChange]);

  // Glider positioning calculation
  // Top Hit row has height 58px, subsequent rows have height 52px, with 4px gap between items
  const gliderGeometry = useMemo(() => {
    if (flatItems.length === 0) return { top: 0, height: 0, visible: false };
    if (selectedIndex === 0) {
      return { top: 0, height: 58, visible: true };
    }
    const top = 58 + 4 + (selectedIndex - 1) * 56;
    return { top, height: 52, visible: true };
  }, [selectedIndex, flatItems.length]);

  if (mode === 'overlay' && !isOpen) {
    return null;
  }

  const content = (
    <div
      ref={containerRef}
      className={`liquid-spotlight-container relative mx-auto flex flex-col items-center select-none ${className}`}
      role="search"
    >
      {/* Hidden text measurer for inline ghost chip placement */}
      <span
        ref={measureRef}
        className="invisible absolute whitespace-pre font-normal text-[21px] tracking-[-0.015em] pointer-events-none"
        aria-hidden="true"
      >
        {query}
      </span>

      {/* 1. FLOATING SEARCH CAPSULE (Fully rounded, border-radius 9999px, 700px wide, 66px tall) */}
      <div
        className="liquid-glass-capsule w-full h-[56px] sm:h-[66px] px-4 sm:px-5 flex items-center gap-3 cursor-text z-30"
        onClick={() => inputRef.current?.focus()}
      >
        {/* Left Magnifier Icon - 20px, ONLY visible when query is empty/idle */}
        {!query && (
          <div className="flex items-center justify-center text-black/60 dark:text-white/70 shrink-0 transition-opacity duration-150">
            <Search className="w-5 h-5 stroke-[2]" />
          </div>
        )}

        {/* Center Input and Inline Ghost Completion Chip Container */}
        <div className="relative flex-1 flex items-center h-full min-w-0">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search tools, actions, file types..."
            className="w-full bg-transparent text-[18px] sm:text-[21px] h-[56px] sm:h-[66px] leading-[56px] sm:leading-[66px] font-normal text-[var(--glass-text-primary)] placeholder-[var(--glass-text-tertiary)] outline-none border-none tracking-[-0.015em] p-0 m-0 z-10"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isPanelOpen}
            aria-controls="liquid-spotlight-results"
            aria-activedescendant={flatItems[selectedIndex] ? `tool-opt-${flatItems[selectedIndex].id}` : undefined}
          />

          {/* Inline Ghost Completion Chip: font-size 21px, line-height 21px, exactly 2px gap after typed text */}
          {ghostCompletion && query.length > 0 && (
            <div
              className="absolute top-1/2 -translate-y-1/2 pointer-events-none flex items-center z-0 transition-opacity duration-100"
              style={{ left: `${Math.min(textWidth + 2, 420)}px` }}
              aria-hidden="true"
            >
              <span 
                className="inline-flex items-center text-[18px] sm:text-[21px] leading-[18px] sm:leading-[21px] text-[rgba(60,60,67,0.60)] dark:text-[rgba(245,245,247,0.55)] bg-[rgba(0,0,0,0.07)] dark:bg-[rgba(255,255,255,0.14)] rounded-[8px] px-2 py-0.5 select-none whitespace-nowrap shadow-xs"
              >
                {ghostCompletion.displayText}
              </span>
            </div>
          )}
        </div>

        {/* Right Corner: 32px Top Hit Squircle Icon (when typed) OR ⌘K Keycap (when empty) */}
        <div className="flex items-center gap-2 shrink-0">
          {query.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setQuery('');
                setIsFocused(false);
              }}
              aria-label="Clear search"
              className="w-5 h-5 flex items-center justify-center rounded-full bg-black/10 hover:bg-black/20 dark:bg-white/15 dark:hover:bg-white/25 text-black/60 dark:text-white/70 transition-colors"
            >
              <X className="w-3 h-3 stroke-[2.5]" />
            </button>
          )}

          {query.length > 0 ? (
            topHit ? (
              <div
                className="cursor-pointer transition-transform duration-120 hover:scale-105 active:scale-95"
                title={`Open ${topHit.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectTool(topHit);
                }}
              >
                <PaperForgeAppIcon
                  iconName={topHit.iconName}
                  category={topHit.category}
                  size={32}
                />
              </div>
            ) : null
          ) : (
            <kbd className="hidden sm:inline-flex items-center justify-center gap-0.5 h-[24px] px-2 text-[12px] font-medium rounded-[6px] bg-black/5 dark:bg-white/15 text-black/60 dark:text-white/70 border border-black/10 dark:border-white/10 shadow-xs">
              <span className="text-[12px] font-medium">⌘</span>K
            </kbd>
          )}
        </div>
      </div>

      {/* 2. RESULTS PANEL: Separate floating surface, 10-12px below capsule */}
      {isPanelOpen && (
        <div
          id="liquid-spotlight-results"
          className={`liquid-glass-panel w-full p-3 sm:p-3.5 flex flex-col max-h-[460px] z-40 ${
            mode === 'inline'
              ? 'absolute top-full left-0 right-0 mt-[10px] sm:mt-[12px]'
              : 'mt-[10px] sm:mt-[12px]'
          }`}
        >
          {/* Top Filter Chips Row (30-32px tall, 13px/500 text, NO divider line underneath) */}
          <div className="relative w-full pb-2">
            <div
              className="liquid-chips-mask flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 pr-8"
              role="group"
              aria-label="Filter chips"
            >
              {availableCategories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setSelectedIndex(0);
                    }}
                    className={`h-[32px] px-3.5 rounded-full text-[13px] font-medium shrink-0 transition-all duration-120 select-none flex items-center justify-center ${
                      isActive
                        ? 'bg-[var(--chip-bg-active)] text-[var(--glass-text-primary)] shadow-sm'
                        : 'bg-[var(--chip-bg)] text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--chip-bg-active)]'
                    }`}
                  >
                    {cat.id === 'all' ? 'All Tools' : cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results List or Zero-Results State */}
          <div
            ref={listRef}
            className="liquid-results-mask relative overflow-y-auto no-scrollbar flex-1 pt-1.5 pb-2"
            role="listbox"
          >
            {flatItems.length > 0 ? (
              <div className="relative flex flex-col gap-1">
                {/* Single Gliding Selection Highlight Pill (Translucent neutral grey) */}
                {gliderGeometry.visible && (
                  <div
                    className="liquid-selection-glider"
                    style={{
                      transform: `translateY(${gliderGeometry.top}px)`,
                      height: `${gliderGeometry.height}px`,
                    }}
                    aria-hidden="true"
                  />
                )}

                {/* 1. TOP HIT ROW (58px tall, radius 20px card) */}
                {topHit && (
                  <div
                    id={`tool-opt-${topHit.id}`}
                    role="option"
                    aria-selected={selectedIndex === 0}
                    onClick={() => handleSelectTool(topHit)}
                    className={`relative z-10 h-[58px] px-3.5 rounded-[20px] flex items-center justify-between cursor-pointer transition-colors ${
                      selectedIndex === 0
                        ? 'bg-black/[0.06] dark:bg-white/[0.08]'
                        : 'bg-black/[0.03] dark:bg-white/[0.04] hover:bg-black/[0.06] dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PaperForgeAppIcon
                        iconName={topHit.iconName}
                        category={topHit.category}
                        size={36}
                      />
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[16px] font-medium text-[var(--glass-text-primary)] tracking-tight truncate">
                            {topHit.name}
                          </span>
                          {(topHit.status === 'beta' || topHit.badge === 'Beta') && (
                            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FF9500]/15 text-[#FF9500] border border-[#FF9500]/30 text-[10px] font-semibold tracking-wide uppercase leading-none">
                              Beta
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                          <span className="capitalize">{topHit.category}</span> · {topHit.shortSubtitle}
                        </p>
                      </div>
                    </div>

                    {/* Right side: show Search ${name} [tab] (from Tahoe reference Image 1) + [↵] */}
                    <div className="flex items-center gap-2 shrink-0 ml-3">
                      <span className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[var(--glass-text-secondary)]">
                        <span>Search {topHit.name}</span>
                        <kbd className="h-[20px] px-1.5 rounded-[5px] bg-black/10 dark:bg-white/15 text-black/70 dark:text-white/80 text-[11px] font-medium flex items-center justify-center border border-black/10 dark:border-white/10 shadow-xs">
                          tab
                        </kbd>
                      </span>
                      <kbd className="h-[24px] px-2 rounded-[6px] bg-black/10 dark:bg-white/20 text-black/70 dark:text-white/80 text-[12px] font-medium flex items-center justify-center border border-black/10 dark:border-white/10 shadow-xs" title="Press Enter to open">
                        ↵
                      </kbd>
                    </div>
                  </div>
                )}

                {/* 2. SUBSEQUENT RESULT ROWS (52px tall, 34px icon, NO dot badges) */}
                {results.map((tool, idx) => {
                  const itemIndex = idx + 1;
                  const isSelected = selectedIndex === itemIndex;
                  return (
                    <div
                      key={tool.id}
                      id={`tool-opt-${tool.id}`}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectTool(tool)}
                      className={`relative z-10 h-[52px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors ${
                        isSelected ? '' : 'hover:bg-[var(--row-hover)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PaperForgeAppIcon
                          iconName={tool.iconName}
                          category={tool.category}
                          size={34}
                        />
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight truncate">
                              {tool.name}
                            </span>
                            {(tool.status === 'beta' || tool.badge === 'Beta') && (
                              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FF9500]/15 text-[#FF9500] border border-[#FF9500]/30 text-[10px] font-semibold tracking-wide uppercase leading-none">
                                Beta
                              </span>
                            )}
                          </div>
                          {/* Subtitle: <Category> · <shortSubtitle> */}
                          <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                            <span className="capitalize">{tool.category}</span> · {tool.shortSubtitle}
                          </span>
                        </div>
                      </div>

                      {/* Right side: show chevron ONLY on the currently selected row */}
                      <div className="flex items-center shrink-0 ml-3">
                        {isSelected && (
                          <ChevronRight className="w-4 h-4 text-white/70" />
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* 3. SMART DEFINITION / FORMAT CARD (from Tahoe reference Image 2) */}
                {matchingFormatCard && (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (topHit) handleSelectTool(topHit);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && topHit) handleSelectTool(topHit);
                    }}
                    className="relative z-10 h-[52px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-[34px] h-[34px] rounded-[9px] bg-gradient-to-b from-[#FF453A] to-[#D70015] flex items-center justify-center text-white shadow-sm shrink-0">
                        <FileText className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                          {matchingFormatCard.title}
                        </span>
                        <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                          {matchingFormatCard.subtitle}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. QUICK ACTION ROWS (from Tahoe reference Image 2: Search in Finder, Search The Web) */}
                {query.trim().length > 0 && (
                  <div className="pt-1 flex flex-col gap-1 border-t border-black/5 dark:border-white/5 mt-1">
                    <input
                      ref={filePickerRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          if (topHit) {
                            handleSelectTool(topHit);
                          } else {
                            navigate('/merge-pdf');
                          }
                        }
                      }}
                    />
                    {/* Search in Finder */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => filePickerRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') filePickerRef.current?.click();
                      }}
                      className="relative z-10 h-[48px] px-3.5 rounded-[16px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)] group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-[34px] h-[34px] rounded-[9px] bg-gradient-to-b from-[#4EB8FF] to-[#0A84FF] flex items-center justify-center text-white shadow-sm shrink-0">
                          <FolderOpen className="w-4 h-4 stroke-[2]" />
                        </div>
                        <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                          Search in Finder
                        </span>
                      </div>
                      <span className="text-[12px] text-[var(--glass-text-secondary)] opacity-0 group-hover:opacity-100 transition-opacity">
                        Choose file...
                      </span>
                    </div>

                    {/* Search The Web */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(query + ' pdf tool')}`, '_blank')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') window.open(`https://www.google.com/search?q=${encodeURIComponent(query + ' pdf tool')}`, '_blank');
                      }}
                      className="relative z-10 h-[48px] px-3.5 rounded-[16px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)] group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-[34px] h-[34px] rounded-[9px] bg-gradient-to-b from-[#34C759] to-[#248A3D] flex items-center justify-center text-white shadow-sm shrink-0">
                          <Globe className="w-4 h-4 stroke-[2]" />
                        </div>
                        <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                          Search The Web
                        </span>
                      </div>
                      <span className="text-[12px] text-[var(--glass-text-secondary)] opacity-0 group-hover:opacity-100 transition-opacity">
                        Google ↗
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Zero Results State with friendly recommendations */
              <div className="py-8 px-4 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-[var(--chip-bg)] flex items-center justify-center text-[var(--glass-text-secondary)] mb-3">
                  <Search className="w-6 h-6 stroke-[1.6]" />
                </div>
                <h4 className="text-[15px] font-semibold text-[var(--glass-text-primary)] mb-1">
                  No matching tools found for "{query}"
                </h4>
                <p className="text-[12px] text-[var(--glass-text-secondary)] max-w-sm mb-4">
                  No tools found for '{query}'. Try another search term or pick from popular tools:
                </p>

                {/* Popular tools recommendations */}
                <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
                  {TOOLS.filter((t) => t.isPopular)
                    .slice(0, 3)
                    .map((rec) => (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => handleSelectTool(rec)}
                        className="px-3 py-1.5 rounded-full bg-[var(--chip-bg)] hover:bg-[var(--chip-bg-active)] text-[12px] font-medium text-[var(--glass-text-primary)] transition-colors flex items-center gap-1.5"
                      >
                        <PaperForgeAppIcon iconName={rec.iconName} category={rec.category} size={16} />
                        <span>{rec.name}</span>
                      </button>
                    ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveCategory('all');
                    setIsFocused(false);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[var(--chip-bg-active)] hover:bg-[var(--row-selected)] text-[12px] font-medium text-[var(--glass-text-primary)] transition-colors"
                >
                  Reset search filters
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // If overlay mode, render with darkened backdrop
  if (mode === 'overlay') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] sm:pt-[18vh] px-3 bg-black/45 backdrop-blur-[8px] animate-fadeIn"
        onClick={onClose}
      >
        <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[700px]">
          {content}
        </div>
      </div>
    );
  }

  // Inline mode
  return content;
};
