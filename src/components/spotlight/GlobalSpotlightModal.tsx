import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  X, 
  CornerDownLeft, 
  Sparkles, 
  ShieldCheck,
  Command
} from 'lucide-react';
import { TOOLS } from '../../data/tools';
import { ToolDefinition } from '../../types';
import { DynamicIcon } from '../common/DynamicIcon';
import { PaperForgeAppIcon } from '../common/PaperForgeAppIcon';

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

interface GlobalSpotlightModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GlobalSpotlightModal: React.FC<GlobalSpotlightModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedIndex(0);
      setActiveCategory('all');
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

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

      return { topHit, tools: otherTools, suggestions };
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

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchResults]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatResultItems.length === 0) return;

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
        onClose();
      }
    } else if (e.key === 'Tab' && searchResults.topHit && searchQuery.trim() !== searchResults.topHit.name) {
      e.preventDefault();
      setSearchQuery(searchResults.topHit.name);
    }
  };

  if (!isOpen) return null;

  const totalResultsCount = flatResultItems.length;

  return (
    <div 
      className="fixed inset-0 z-[100] flex flex-col items-center pt-[14vh] sm:pt-[18vh] p-4 bg-black/45 backdrop-blur-md animate-in fade-in duration-150 select-none"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-[800px] flex flex-col items-center relative z-20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Spotlight Capsule Input */}
        <div className="w-full mac-glass-spotlight rounded-[28px] relative border border-white/60 dark:border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.18)]">
          <div className="flex items-center h-[64px] px-4 sm:px-5 gap-3 relative">
            <Search className="w-5 h-5 text-mac-secondary dark:text-white/60 shrink-0 stroke-[1.75]" />
            
            <div className="flex items-center flex-1 min-w-0 gap-2">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search for a PDF tool or describe a task"
                className="w-full bg-transparent text-mac-text dark:text-white placeholder:text-mac-tertiary/70 text-base sm:text-[20px] font-normal tracking-tight focus:outline-none"
              />

              {searchResults.topHit && searchQuery.trim() && (
                <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] bg-black/5 dark:bg-white/12 border border-black/10 dark:border-white/15 text-[12px] font-medium text-mac-secondary dark:text-white/80 select-none pointer-events-none shrink-0 animate-in fade-in duration-100">
                  <span className="truncate max-w-[150px]">{searchResults.topHit.name}</span>
                  <span className="opacity-60">— Open</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PaperForgeAppIcon
                iconName={searchResults.topHit ? searchResults.topHit.iconName : undefined}
                gradient={searchResults.topHit ? getToolGradient(searchResults.topHit) : undefined}
                size={32}
              />

              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors ml-1"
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

        {/* Floating Spotlight Results Window */}
        <div 
          className="mt-2.5 w-full mac-glass-spotlight rounded-[22px] border border-white/60 dark:border-white/15 shadow-[0_28px_70px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_32px_80px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.16)] p-3 max-h-[480px] overflow-y-auto animate-in fade-in duration-120 z-30"
        >
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 px-1 pb-2.5 overflow-x-auto no-scrollbar border-b border-mac-separator/60 mb-1.5">
            {CATEGORIES.map((cat) => {
              const isCatActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1 text-[11px] sm:text-[12px] font-medium rounded-full transition-all shrink-0 select-none ${
                    isCatActive
                      ? 'bg-mac-accent text-white shadow-xs'
                      : 'bg-black/5 dark:bg-white/8 text-mac-secondary dark:text-white/65 hover:text-mac-text dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/12 border border-black/5 dark:border-white/5'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {totalResultsCount === 0 ? (
            <div className="py-8 px-4 text-center">
              <p className="text-sm font-medium text-mac-text dark:text-white mb-1">No matching tools</p>
              <p className="text-xs text-mac-secondary dark:text-white/60 mb-4">
                Try describing what you need with words like "merge", "compress", or "extract".
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="px-3.5 py-1.5 rounded-control bg-mac-control text-xs font-medium text-mac-text hover:bg-mac-control-hover transition-colors"
              >
                Reset search filters
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Hero Top Hit */}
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
                        onClick={() => {
                          navigate(tool.path);
                          onClose();
                        }}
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

              {/* Tools List */}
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
                          onClick={() => {
                            navigate(tool.path);
                            onClose();
                          }}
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
                              <span className="hidden sm:inline">Open</span>
                              <CornerDownLeft className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {searchResults.suggestions.length > 0 && (
                <div className="pt-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-mac-tertiary px-3 py-1">
                    Suggestions
                  </div>
                  <div className="space-y-0.5">
                    {searchResults.suggestions.map((sug, idx) => {
                      const itemIndex = (searchResults.topHit ? 1 : 0) + searchResults.tools.length + idx;
                      const isSelected = selectedIndex === itemIndex;

                      return (
                        <div
                          key={sug.phrase}
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            navigate(sug.tool.path);
                            onClose();
                          }}
                          onMouseEnter={() => setSelectedIndex(itemIndex)}
                          className={`h-[44px] px-3 rounded-[9px] flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected 
                              ? 'bg-mac-accent text-white shadow-sm' 
                              : 'hover:bg-black/5 dark:hover:bg-white/5 text-mac-text dark:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-mac-secondary'}`} />
                            <span className="text-[13px] truncate">{sug.phrase}</span>
                            <span className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                              isSelected ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-mac-secondary'
                            }`}>
                              {sug.tool.name}
                            </span>
                          </div>

                          {isSelected && (
                            <div className="flex items-center gap-1 shrink-0 pl-2 text-white/90 text-[11px]">
                              <span className="hidden sm:inline">Open</span>
                              <CornerDownLeft className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Legend */}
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
      </div>
    </div>
  );
};
