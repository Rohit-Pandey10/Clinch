import React, { useRef, useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { ToolDefinition } from '../../types';
import { PaperForgeAppIcon } from '../common/PaperForgeAppIcon';
import { PdfCraftLionIcon } from './SpotlightIcons';

export interface SpotlightSearchInputProps {
  inputRef: React.RefObject<HTMLInputElement>;
  query: string;
  onQueryChange: (q: string) => void;
  onFocus: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  isPanelOpen: boolean;
  activeDescendantId?: string;
  topHit: ToolDefinition | null;
  ghostCompletion: { displayText: string; remainder: string } | null;
  isDpdf: boolean;
  isPdfCraft: boolean;
  onSelectTopHit: () => void;
  onNavigateToCompress: () => void;
  onClear: () => void;
}

export const SpotlightSearchInput: React.FC<SpotlightSearchInputProps> = ({
  inputRef,
  query,
  onQueryChange,
  onFocus,
  onKeyDown,
  isPanelOpen,
  activeDescendantId,
  topHit,
  ghostCompletion,
  isDpdf,
  isPdfCraft,
  onSelectTopHit,
  onNavigateToCompress,
  onClear,
}) => {
  const measureRef = useRef<HTMLSpanElement>(null);
  const [textWidth, setTextWidth] = useState(0);

  // Measure typed text width to position inline ghost completion chip (exactly 2px gap)
  useEffect(() => {
    if (measureRef.current) {
      setTextWidth(measureRef.current.getBoundingClientRect().width);
    }
  }, [query]);

  return (
    <>
      {/* Hidden text measurer for inline ghost chip placement */}
      <span
        ref={measureRef}
        className="invisible absolute whitespace-pre font-normal text-[21px] tracking-[-0.015em] pointer-events-none"
        aria-hidden="true"
      >
        {query}
      </span>

      {/* Floating search capsule */}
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
            onChange={(e) => onQueryChange(e.target.value)}
            onFocus={onFocus}
            onKeyDown={onKeyDown}
            placeholder="Search tools, actions, file types..."
            data-testid="spotlight-search-input"
            aria-label="Search tools and features"
            className="w-full bg-transparent text-[18px] sm:text-[21px] h-[56px] sm:h-[66px] leading-[56px] sm:leading-[66px] font-normal text-[var(--glass-text-primary)] placeholder-[var(--glass-text-tertiary)] outline-none border-none tracking-[-0.015em] p-0 m-0 z-10"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isPanelOpen}
            aria-controls="liquid-spotlight-results"
            aria-activedescendant={isPanelOpen && activeDescendantId ? activeDescendantId : undefined}
          />

          {/* Inline Ghost Completion Chip: font-size 21px, line-height 21px, exactly 2px gap after typed text */}
          {ghostCompletion && query.length > 0 && (
            <div
              className="absolute top-1/2 -translate-y-1/2 pointer-events-none flex items-center z-0 transition-opacity duration-100"
              style={{ left: `${Math.min(textWidth + 2, 420)}px` }}
              aria-hidden="true"
            >
              <span className="inline-flex items-center text-[18px] sm:text-[21px] leading-[18px] sm:leading-[21px] text-[rgba(60,60,67,0.60)] dark:text-[rgba(245,245,247,0.55)] bg-[rgba(0,0,0,0.07)] dark:bg-[rgba(255,255,255,0.14)] rounded-[8px] px-2 py-0.5 select-none whitespace-nowrap shadow-xs">
                {ghostCompletion.displayText}
              </span>
            </div>
          )}

          {/* Tahoe Image 2 action badge under typed DPDF */}
          {isDpdf && (
            <div className="absolute left-2.5 bottom-1 sm:bottom-1.5 flex items-center gap-1 z-20 pointer-events-none">
              <div className="w-[18px] h-[18px] rounded-full bg-[#007AFF] text-white flex items-center justify-center shadow-xs">
                <span className="text-[10px] font-bold leading-none">⇧</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Corner: 34px Top Hit Squircle Icon / PdfCraft Icon OR ⌘K Keycap */}
        <div className="flex items-center gap-2 shrink-0">
          {query.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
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
                  onNavigateToCompress();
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
                  onSelectTopHit();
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
    </>
  );
};
