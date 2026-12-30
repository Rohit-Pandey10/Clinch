import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { TOOLS } from '../../data/tools';
import { ToolDefinition } from '../../types';
import { searchTools } from '../../services/search/ranking';
import { getRecentToolIds, addRecentTool } from '../../services/search/recentTools';
import { SpotlightSearchInput } from './SpotlightSearchInput';
import { SpotlightPanel } from './SpotlightPanel';
import { useSpotlightKeyboard } from './useSpotlightKeyboard';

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
  { id: 'images', label: 'Images' },
  { id: 'video', label: 'Video' },
  { id: 'mac', label: 'Mac' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize-secure', label: 'Security' },
];

const FORMAT_CARDS = [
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
  {
    matchKeywords: ['heic', 'heif', 'pages', 'keynote', 'numbers', 'icns', 'tiff'],
    title: 'Apple / Mac Formats',
    subtitle: 'HEIC, HEIF, TIFF, Pages, Numbers, Keynote & ICNS',
    badge: 'MAC',
  },
  {
    matchKeywords: ['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v', 'wmv', 'flv', 'gif', 'video'],
    title: 'Video & Audio Conversion',
    subtitle: 'Local FFmpeg transcoding for MP4, MOV, WebM, MKV, GIF & MP3',
    badge: 'VIDEO',
  },
  {
    matchKeywords: ['avif', 'webp', 'bmp', 'ico', 'favicon', 'exif'],
    title: 'Image Studio',
    subtitle: 'Resize, compress, convert & crop JPG, PNG, WebP, AVIF, BMP, ICO & SVG',
    badge: 'IMAGE',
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
  const [isFocused, setIsFocused] = useState(false);
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);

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
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const isDpdf = useMemo(() => query.trim().toLowerCase() === 'dpdf', [query]);
  const isClinchBrand = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q === 'pdf' || q === 'clinch';
  }, [query]);

  const matchingFormatCard = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return (
      FORMAT_CARDS.find((fc) =>
        fc.matchKeywords.some((k) => q === k || q.startsWith(k) || k.startsWith(q))
      ) || null
    );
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
    const handleWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleWindowKeyDown);
    return () => window.removeEventListener('keydown', handleWindowKeyDown);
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

  // Keyboard navigation hook
  const { selectedIndex, setSelectedIndex, gliderGeometry, handleKeyDown } =
    useSpotlightKeyboard({
      flatItems,
      topHit,
      ghostCompletion,
      query,
      mode,
      onSelectTool: handleSelectTool,
      onSetQuery: setQuery,
      onClose,
      onDismissInline: () => {
        setIsFocused(false);
        inputRef.current?.blur();
      },
    });

  // Available categories (only show 'Recent' if >=1 recent tool exists)
  const availableCategories = useMemo(() => {
    if (recentToolIds.length === 0) {
      return CATEGORIES.filter((c) => c.id !== 'recent');
    }
    return CATEGORIES;
  }, [recentToolIds]);

  // Panel visibility
  const isPanelOpen = mode === 'overlay' || isFocused || query.length > 0;

  // Notify parent of panel open/close state
  useEffect(() => {
    onPanelStateChange?.(isPanelOpen);
  }, [isPanelOpen, onPanelStateChange]);

  if (mode === 'overlay' && !isOpen) {
    return null;
  }

  const activeOptionId =
    isPanelOpen && flatItems[selectedIndex] ? `tool-opt-${flatItems[selectedIndex].id}` : undefined;

  const content = (
    <div
      ref={containerRef}
      className={`liquid-spotlight-container relative mx-auto flex flex-col items-center select-none ${className}`}
      role="search"
    >
      <SpotlightSearchInput
        inputRef={inputRef}
        query={query}
        onQueryChange={setQuery}
        onFocus={() => setIsFocused(true)}
        onKeyDown={handleKeyDown}
        isPanelOpen={isPanelOpen}
        activeDescendantId={activeOptionId}
        topHit={topHit}
        ghostCompletion={ghostCompletion}
        isDpdf={isDpdf}
        isClinchBrand={isClinchBrand}
        onSelectTopHit={() => topHit && handleSelectTool(topHit)}
        onNavigateToCompress={() => navigate('/compress-pdf')}
        onClear={() => {
          setQuery('');
          setIsFocused(false);
        }}
      />

      {isPanelOpen && (
        <SpotlightPanel
          listRef={listRef}
          isDpdf={isDpdf}
          isClinchBrand={isClinchBrand}
          activeCategory={activeCategory}
          availableCategories={availableCategories}
          onSelectCategory={(catId) => {
            setActiveCategory(catId);
            setSelectedIndex(0);
          }}
          query={query}
          topHit={topHit}
          results={results}
          flatItems={flatItems}
          selectedIndex={selectedIndex}
          gliderGeometry={gliderGeometry}
          matchingFormatCard={matchingFormatCard}
          onSelectTool={handleSelectTool}
          onResetFilters={() => {
            setQuery('');
            setActiveCategory('all');
            setIsFocused(false);
          }}
          onNavigateToCompress={() => navigate('/compress-pdf')}
          onNavigateToMerge={() => navigate('/merge-pdf')}
        />
      )}
    </div>
  );

  if (mode === 'overlay') {
    return (
      <div
        className="fixed inset-0 z-[100] flex items-start justify-center pt-0 max-[700px]:pt-0 sm:pt-[15vh] md:pt-[18vh] px-0 max-[700px]:px-0 sm:px-3 bg-[var(--bg-overlay)] backdrop-blur-[10px] animate-fadeIn"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[700px] max-[700px]:max-w-none max-[700px]:h-full max-[700px]:flex max-[700px]:flex-col max-[700px]:bg-surface max-[700px]:p-3 max-[700px]:overflow-y-auto"
        >
          {/* Mobile top close bar (< 700px) */}
          <div className="min-[701px]:hidden flex items-center justify-between pb-2 mb-2 border-b border-mac-separator/60">
            <span className="font-semibold text-sm text-mac-text">Search Tools</span>
            <button
              type="button"
              onClick={onClose}
              data-testid="spotlight-mobile-close"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-xs font-semibold text-mac-accent"
            >
              Done
            </button>
          </div>
          {content}
        </div>
      </div>
    );
  }

  return content;
};
