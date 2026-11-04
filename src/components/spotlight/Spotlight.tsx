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

/* Tahoe Spotlight authentic SVG Icons (matching Image 1 and Image 2) */
const FinderIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" className="w-[34px] h-[34px] rounded-[9px] shadow-sm shrink-0">
    <defs>
      <linearGradient id="finder-bg-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4BB8FF" />
        <stop offset="100%" stopColor="#0A82FF" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="7.5" fill="url(#finder-bg-grad)" />
    <path d="M16 5c-6.07 0-11 4.93-11 11 0 3.2 1.37 6.08 3.56 8.11C10.6 25.86 13.16 27 16 27V5z" fill="#FFFFFF" fillOpacity="0.22" />
    <ellipse cx="11.5" cy="13" rx="1.6" ry="2.2" fill="#FFFFFF" />
    <ellipse cx="20.5" cy="13" rx="1.6" ry="2.2" fill="#FFFFFF" />
    <path d="M16 6v12.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M9.5 18c1.8 3 4.2 3.8 6.5 3.8s4.7-.8 6.5-3.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const WebChromeIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" className="w-[34px] h-[34px] rounded-[9px] shadow-sm shrink-0">
    <rect width="32" height="32" rx="7.5" fill="#FFFFFF" />
    <circle cx="16" cy="16" r="11" fill="#EA4335" />
    <path d="M16 5a11 11 0 0 1 9.5 5.5H16z" fill="#EA4335" />
    <path d="M25.5 10.5A11 11 0 0 1 19.5 26.5L14 17h11.5z" fill="#FBBC05" />
    <path d="M19.5 26.5A11 11 0 0 1 5 16l5.5 9.5 9 1z" fill="#34A853" />
    <circle cx="16" cy="16" r="5" fill="#FFFFFF" />
    <circle cx="16" cy="16" r="4" fill="#1A73E8" />
  </svg>
);

const SiriOrbIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" className="w-[34px] h-[34px] rounded-[9px] shadow-sm shrink-0">
    <defs>
      <radialGradient id="siri-glow-mesh" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="30%" stopColor="#FF60D2" stopOpacity="0.9" />
        <stop offset="60%" stopColor="#7B42F6" stopOpacity="0.85" />
        <stop offset="85%" stopColor="#00D2FF" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#0B132B" />
      </radialGradient>
    </defs>
    <rect width="32" height="32" rx="7.5" fill="#111218" />
    <circle cx="16" cy="16" r="11.5" fill="url(#siri-glow-mesh)" />
    <ellipse cx="16" cy="16" rx="9" ry="4.5" fill="#FFFFFF" fillOpacity="0.35" transform="rotate(-30 16 16)" />
  </svg>
);

const StockWaveformIcon: React.FC = () => (
  <svg viewBox="0 0 34 34" className="w-[34px] h-[34px] rounded-[8.5px] shadow-sm shrink-0 border border-white/5">
    <rect width="34" height="34" rx="8" fill="#18191E" />
    {/* Subtle grid line */}
    <line x1="14" y1="4" x2="14" y2="30" stroke="#00D2FF" strokeWidth="1" strokeOpacity="0.45" />
    {/* Horizontal grid guide */}
    <line x1="4" y1="17" x2="30" y2="17" stroke="#FFFFFF" strokeWidth="0.6" strokeOpacity="0.08" />
    {/* Stock line */}
    <path
      d="M5 21h3l3.5-7 3.5 10 3-7 3.5 4 4.5-5h3"
      fill="none"
      stroke="#30D158"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const PdfFormatIcon: React.FC = () => (
  <div className="w-[34px] h-[34px] rounded-[8.5px] bg-white flex flex-col items-center justify-center shadow-sm shrink-0 border border-black/10">
    <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#E02020] fill-current">
      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9.5 8.5h-2v3h-1.5V7H10c1.4 0 2.5 1.1 2.5 2.5v.5c0 1.4-1.1 2.5-2.5 2.5zm1.5-2.5c0-.6-.4-1-1-1h-1v2h1c.6 0 1-.4 1-1v0zm7 7h-1.5v-3h-2v3H13V7h1.5v3h2V7H18v10z" />
    </svg>
    <span className="text-[7.5px] font-bold tracking-tight text-[#E02020] -mt-0.5 leading-none">PDF</span>
  </div>
);

/* Tahoe Image 1 Authentic Lion Squircle Icon (PdfCraft) */
const PdfCraftLionIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg
    viewBox="0 0 34 34"
    style={{ width: size, height: size }}
    className="rounded-[8.5px] shadow-sm shrink-0"
  >
    <defs>
      <linearGradient id="pdfcraft-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#35D2B3" />
        <stop offset="100%" stopColor="#179C8A" />
      </linearGradient>
    </defs>
    <rect width="34" height="34" rx="8" fill="url(#pdfcraft-bg)" />
    <circle cx="17" cy="17" r="11.5" fill="#FFFFFF" fillOpacity="0.95" />
    <g stroke="#1F2937" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" fill="none">
      {/* Mane radiating strokes */}
      <path d="M17 7.5c-2 1.5-4 4-4 7s2 6 4 7 4-4 4-7-2-5.5-4-7z" fill="#E5E7EB" fillOpacity="0.4" strokeWidth="0.5" />
      <path d="M12 11c-1.5 1-2.5 3-2.5 5.5s1.2 4 3 5" />
      <path d="M22 11c1.5 1 2.5 3 2.5 5.5s-1.2 4-3 5" />
      <path d="M10.5 14.5c-1 1-1.5 2.5-1.5 4" />
      <path d="M23.5 14.5c1 1 1.5 2.5 1.5 4" />
      {/* Ears */}
      <path d="M12.5 11.5c-0.8-1.5-0.2-3 1.2-3 1.2 0 1.6 1.2 1.6 2" fill="#E5E7EB" />
      <path d="M21.5 11.5c0.8-1.5 0.2-3-1.2-3-1.2 0-1.6 1.2-1.6 2" fill="#E5E7EB" />
      {/* Eyes & brow */}
      <ellipse cx="14.8" cy="15.8" rx="0.75" ry="0.9" fill="#1F2937" />
      <ellipse cx="19.2" cy="15.8" rx="0.75" ry="0.9" fill="#1F2937" />
      <path d="M13.5 14.8c0.6-0.5 1.6-0.5 2.2 0" />
      <path d="M18.3 14.8c0.6-0.5 1.6-0.5 2.2 0" />
      {/* Nose & snout */}
      <path d="M16.3 17.5h1.4l-0.7 0.9z" fill="#1F2937" />
      <path d="M17 18.4v1" />
      <path d="M17 19.4c-0.7 0.5-1.4 0.3-2-0.2" />
      <path d="M17 19.4c0.7 0.5 1.4 0.3 2-0.2" />
      {/* Whiskers */}
      <path d="M13.5 18.8l-2.5-0.4" strokeWidth="0.5" />
      <path d="M13.5 19.8l-2.8 0.3" strokeWidth="0.5" />
      <path d="M20.5 18.8l2.5-0.4" strokeWidth="0.5" />
      <path d="M20.5 19.8l2.8 0.3" strokeWidth="0.5" />
      {/* Chin */}
      <path d="M15.5 21c0.8 0.6 2.2 0.6 3 0" />
    </g>
  </svg>
);

/* Tahoe Image 1 Authentic Green Document Icon with TS and Video Badge */
const GreenDocTsIcon: React.FC = () => (
  <svg viewBox="0 0 34 34" className="w-[34px] h-[34px] shrink-0 shadow-sm">
    <defs>
      <linearGradient id="doc-green-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3CD665" />
        <stop offset="100%" stopColor="#22A145" />
      </linearGradient>
      <linearGradient id="doc-corner-fold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#D4F8DE" />
        <stop offset="100%" stopColor="#8BE3A5" />
      </linearGradient>
    </defs>
    {/* Page base with folded corner */}
    <path
      d="M7 6a3 3 0 0 1 3-3h10l8 8v17a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V6z"
      fill="url(#doc-green-bg)"
    />
    {/* Folded dogear */}
    <path
      d="M20 3v5a3 3 0 0 0 3 3h5L20 3z"
      fill="url(#doc-corner-fold)"
    />
    {/* TS lettering */}
    <text
      x="9.5"
      y="21"
      fill="#FFFFFF"
      fontSize="7.5"
      fontWeight="700"
      fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
      letterSpacing="-0.3px"
    >
      TS
    </text>
    {/* Circular video play badge on bottom right */}
    <circle cx="24.5" cy="24.5" r="5" fill="#0A84FF" stroke="#FFFFFF" strokeWidth="1" />
    <polygon points="23.5,22.8 26.8,24.5 23.5,26.2" fill="#FFFFFF" />
  </svg>
);

/* Tahoe Image 2 News Thumbnail with Chrome Badge */
const NewsThumbnailIcon: React.FC = () => (
  <div className="relative w-[34px] h-[34px] rounded-[8px] overflow-hidden shrink-0 shadow-sm border border-white/10">
    <svg viewBox="0 0 34 34" className="w-full h-full">
      <defs>
        <linearGradient id="news-scene" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2A1B18" />
          <stop offset="40%" stopColor="#54382E" />
          <stop offset="70%" stopColor="#221B26" />
          <stop offset="100%" stopColor="#0F1016" />
        </linearGradient>
      </defs>
      <rect width="34" height="34" fill="url(#news-scene)" />
      <circle cx="10" cy="14" r="3.5" fill="#E5B299" fillOpacity="0.85" />
      <path d="M6 24c0-3 2.5-5 5.5-5s5.5 2 5.5 5z" fill="#3B4252" />
      <circle cx="23" cy="12" r="3.2" fill="#D89D82" fillOpacity="0.8" />
      <path d="M19 23c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5z" fill="#4C566A" />
      <rect x="4" y="24" width="26" height="3" rx="1" fill="#8A6552" />
      <rect x="8" y="22" width="7" height="3" rx="0.5" fill="#FFFFFF" fillOpacity="0.7" />
    </svg>
    <div className="absolute -bottom-0.5 -right-0.5 w-[14px] h-[14px] rounded-full bg-white shadow-xs p-[1px] flex items-center justify-center">
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <circle cx="16" cy="16" r="16" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="14" fill="#EA4335" />
        <path d="M16 2a14 14 0 0 1 12.1 7H16z" fill="#EA4335" />
        <path d="M28.1 9A14 14 0 0 1 20.5 29.5L13.5 17.5h14.6z" fill="#FBBC05" />
        <path d="M20.5 29.5A14 14 0 0 1 2 16l7 12 11.5 1.5z" fill="#34A853" />
        <circle cx="16" cy="16" r="6.5" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="5" fill="#1A73E8" />
      </svg>
    </div>
  </div>
);

const PDF_FILTER_PILLS = [
  { id: 'pdf', label: 'PDF' },
  { id: 'clipboard', label: 'Clipboard' },
  { id: 'textedit', label: 'TextEdit' },
  { id: 'iina', label: 'IINA' },
  { id: 'tips', label: 'Tips' },
  { id: 'dictionary', label: 'Dictionary' },
  { id: 'folders', label: 'Folders' },
];

const PDFCRAFT_FILES = [
  {
    name: 'pdf.d.mts',
    subtitle: 'AVCHD MPEG-2 Transport Stream · 28 bytes · Yesterday, 12:15 PM',
  },
  {
    name: 'pdf_viewer.d.mts',
    subtitle: 'AVCHD MPEG-2 Transport Stream · 54 bytes · Yesterday, 12:18 PM',
  },
  {
    name: 'pdf_viewer.d.mts',
    subtitle: 'AVCHD MPEG-2 Transport Stream · 57 bytes · Yesterday, 12:20 PM',
  },
  {
    name: 'pdf.d.ts',
    subtitle: 'MPEG-2 Transport Stream · 4 KB · Yesterday, 12:30 PM · 📁 src',
  },
  {
    name: 'PDFWriter.d.ts',
    subtitle: 'TypeScript Declaration · 12 KB · Yesterday, 12:35 PM',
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

  const isDpdf = useMemo(() => query.trim().toLowerCase() === 'dpdf', [query]);
  const isPdfCraft = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q === 'pdf' || q === 'pdfcraft';
  }, [query]);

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

          {/* Special Tahoe Image 2 action badge under typed DPDF */}
          {isDpdf && (
            <div className="absolute left-2.5 bottom-1 sm:bottom-1.5 flex items-center gap-1 z-20 pointer-events-none">
              <div className="w-[18px] h-[18px] rounded-full bg-[#007AFF] text-white flex items-center justify-center shadow-xs">
                <span className="text-[10px] font-bold leading-none">⇧</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Corner: 34px Top Hit Squircle Icon / PdfCraft Icon (when typed) OR ⌘K Keycap (when empty) */}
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
            isDpdf ? null : isPdfCraft ? (
              <div
                className="cursor-pointer transition-transform duration-120 hover:scale-105 active:scale-95"
                title="PdfCraft"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/compress-pdf');
                }}
              >
                <PdfCraftLionIcon size={34} />
              </div>
            ) : topHit ? (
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
                  size={34}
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
          {/* Top Filter Chips Row (ONLY shown when NOT dpdf) */}
          {!isDpdf && (
            <div className="relative w-full pb-2">
              <div
                className="liquid-chips-mask flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 pr-8"
                role="group"
                aria-label="Filter chips"
              >
                {isPdfCraft ? (
                  PDF_FILTER_PILLS.map((cat, idx) => {
                    const isActive = idx === 0;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={isActive}
                        className={`h-[32px] px-3.5 rounded-full text-[13px] font-medium shrink-0 transition-all duration-120 select-none flex items-center justify-center ${
                          isActive
                            ? 'bg-[var(--chip-bg-active)] text-[var(--glass-text-primary)] shadow-sm'
                            : 'bg-[var(--chip-bg)] text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--chip-bg-active)]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })
                ) : (
                  availableCategories.map((cat) => {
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
                  })
                )}
              </div>
            </div>
          )}

          {/* Results List or Zero-Results State */}
          <div
            ref={listRef}
            className="liquid-results-mask relative overflow-y-auto no-scrollbar flex-1 pt-1.5 pb-2"
            role="listbox"
          >
            {(() => {
              const hasItemsToShow = flatItems.length > 0 || matchingFormatCard !== null || isDpdf || isPdfCraft;

              if (!hasItemsToShow) {
                return (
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
                );
              }

              if (isDpdf) {
                /* Tahoe Reference Image 2: DPDF rich card presentation */
                return (
                  <div className="relative flex flex-col gap-1">
                    {/* 1. News Result Row */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => window.open('https://ndtv.com', '_blank')}
                      className="relative z-10 h-[56px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors bg-black/[0.03] dark:bg-white/[0.04] hover:bg-black/[0.06] dark:hover:bg-white/[0.07]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <NewsThumbnailIcon />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[14px] font-medium text-[var(--glass-text-primary)] tracking-tight truncate">
                            CISCE Class 10, 12 Date Sheet LIVE: Direct Link To Download ICSE,...
                          </span>
                          <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                            ndtv.com · 24m ago
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 2. Stock / Market Result Row */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => window.open('https://finance.yahoo.com/quote/PDFS', '_blank')}
                      className="relative z-10 h-[54px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <StockWaveformIcon />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[14px] font-semibold text-[var(--glass-text-primary)] tracking-tight flex items-center gap-1.5">
                            <span className="text-[#30D158] text-[10px]">▲</span> PDFS
                          </span>
                          <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                            PDF Solutions, Inc.
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0 ml-3">
                        <span className="text-[14px] font-semibold text-[var(--glass-text-primary)] tracking-tight">
                          42.19
                        </span>
                        <span className="text-[12px] font-medium text-[#30D158]">
                          +3.22 (8.26%)
                        </span>
                      </div>
                    </div>

                    {/* 3. PDF Format Definition Row */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate('/compress-pdf')}
                      className="relative z-10 h-[52px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PdfFormatIcon />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[14px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                            PDF
                          </span>
                          <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                            Family of file formats used to present documents
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions (Finder, Web, Siri) */}
                    <div className="pt-1 flex flex-col gap-1 border-t border-black/5 dark:border-white/5 mt-1">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => filePickerRef.current?.click()}
                        className="relative z-10 h-[46px] px-3.5 rounded-[16px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FinderIcon />
                          <span className="text-[14px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                            Search in Finder
                          </span>
                        </div>
                      </div>

                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank')}
                        className="relative z-10 h-[46px] px-3.5 rounded-[16px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <WebChromeIcon />
                          <span className="text-[14px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                            Search The Web
                          </span>
                        </div>
                      </div>

                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank')}
                        className="relative z-10 h-[46px] px-3.5 rounded-[16px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SiriOrbIcon />
                          <span className="text-[14px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                            Ask Siri
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              if (isPdfCraft) {
                /* Tahoe Reference Image 1: PdfCraft App and File Results */
                return (
                  <div className="relative flex flex-col gap-1">
                    {/* 1. App Top Hit Row: PdfCraft (NO SUBTITLE) */}
                    <div
                      role="option"
                      aria-selected={true}
                      onClick={() => navigate('/compress-pdf')}
                      className="relative z-10 h-[56px] px-3.5 rounded-[20px] flex items-center justify-between cursor-pointer transition-colors bg-black/[0.06] dark:bg-white/[0.08]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PdfCraftLionIcon size={34} />
                        <span className="text-[16px] font-semibold text-[var(--glass-text-primary)] tracking-tight truncate">
                          PdfCraft
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[var(--glass-text-secondary)]">
                          <span>Search PdfCraft</span>
                          <kbd className="h-[20px] px-1.5 rounded-[5px] bg-black/10 dark:bg-white/15 text-black/70 dark:text-white/80 text-[11px] font-medium flex items-center justify-center border border-black/10 dark:border-white/10 shadow-xs">
                            tab
                          </kbd>
                        </span>
                      </div>
                    </div>

                    {/* 2. File Results (Matching Image 1) */}
                    {PDFCRAFT_FILES.map((file, idx) => (
                      <div
                        key={idx}
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate('/compress-pdf')}
                        className="relative z-10 h-[52px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <GreenDocTsIcon />
                          <div className="flex flex-col min-w-0">
                            <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight truncate">
                              {file.name}
                            </span>
                            <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                              {file.subtitle}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              }

              return (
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

                  {/* 2. SUBSEQUENT RESULT ROWS (52px tall, 34px icon, clean right edge) */}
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
                            <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
                              <span className="capitalize">{tool.category}</span> · {tool.shortSubtitle}
                            </span>
                          </div>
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
                        <PdfFormatIcon />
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

                  {/* 4. QUICK ACTION ROWS (Search in Finder, Search The Web, Ask Siri) */}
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
                          <FinderIcon />
                          <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                            Search in Finder
                          </span>
                        </div>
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
                          <WebChromeIcon />
                          <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                            Search The Web
                          </span>
                        </div>
                      </div>

                      {/* Ask Siri */}
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
                        }}
                        className="relative z-10 h-[48px] px-3.5 rounded-[16px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)] group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SiriOrbIcon />
                          <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight">
                            Ask Siri
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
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
