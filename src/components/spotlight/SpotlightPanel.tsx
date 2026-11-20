import React, { useRef } from 'react';
import { Search } from 'lucide-react';
import { ToolDefinition } from '../../types';
import { TOOLS } from '../../data/tools';
import { ClinchAppIcon } from '../common/ClinchAppIcon';
import {
  TopHitRow,
  ToolResultRow,
  FormatCardRow,
  ClinchTopHitRow,
  ClinchFileRow,
  QuickActionsBlock,
} from './SpotlightRow';
import {
  NewsThumbnailIcon,
  StockWaveformIcon,
  PdfFormatIcon,
  FinderIcon,
  WebChromeIcon,
  SiriOrbIcon,
} from './SpotlightIcons';

const PDF_FILTER_PILLS = [
  { id: 'pdf', label: 'PDF' },
  { id: 'clipboard', label: 'Clipboard' },
  { id: 'textedit', label: 'TextEdit' },
  { id: 'iina', label: 'IINA' },
  { id: 'tips', label: 'Tips' },
  { id: 'dictionary', label: 'Dictionary' },
  { id: 'folders', label: 'Folders' },
];

const CLINCH_FILES = [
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

export interface SpotlightPanelProps {
  listRef: React.RefObject<HTMLDivElement>;
  isDpdf: boolean;
  isClinchBrand?: boolean;
  activeCategory: string;
  availableCategories: { id: string; label: string }[];
  onSelectCategory: (catId: string) => void;
  query: string;
  topHit: ToolDefinition | null;
  results: ToolDefinition[];
  flatItems: ToolDefinition[];
  selectedIndex: number;
  gliderGeometry: { top: number; height: number; visible: boolean };
  matchingFormatCard: { title: string; subtitle: string } | null;
  onSelectTool: (tool: ToolDefinition) => void;
  onResetFilters: () => void;
  onNavigateToCompress: () => void;
  onNavigateToMerge: () => void;
}

export const SpotlightPanel: React.FC<SpotlightPanelProps> = ({
  listRef,
  isDpdf,
  isClinchBrand,
  activeCategory,
  availableCategories,
  onSelectCategory,
  query,
  topHit,
  results,
  flatItems,
  selectedIndex,
  gliderGeometry,
  matchingFormatCard,
  onSelectTool,
  onResetFilters,
  onNavigateToCompress,
  onNavigateToMerge,
}) => {
  const filePickerRef = useRef<HTMLInputElement>(null);

  const isBrandHit = Boolean(isClinchBrand);
  const hasItemsToShow =
    flatItems.length > 0 || matchingFormatCard !== null || isDpdf || isBrandHit;

  return (
    <div
      id="liquid-spotlight-results"
      className="liquid-glass-panel w-full p-3 sm:p-3.5 flex flex-col max-h-[480px] z-40 mt-2 sm:mt-2.5"
    >
      {/* Top Filter Chips Row (ONLY shown when NOT dpdf) */}
      {!isDpdf && (
        <div className="relative w-full pb-2">
          <div
            className="liquid-chips-mask flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 pr-8"
            role="group"
            aria-label="Filter chips"
          >
            {isBrandHit ? (
              PDF_FILTER_PILLS.map((cat, idx) => {
                const isActive = idx === 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isActive}
                    className={`h-[32px] px-3.5 rounded-full text-caption font-medium shrink-0 transition-all duration-120 select-none flex items-center justify-center ${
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
                    onClick={() => onSelectCategory(cat.id)}
                    className={`h-[32px] px-3.5 rounded-full text-caption font-medium shrink-0 transition-all duration-120 select-none flex items-center justify-center ${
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
        {!hasItemsToShow ? (
          <div className="py-8 px-4 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--chip-bg)] flex items-center justify-center text-[var(--glass-text-secondary)] mb-3">
              <Search className="w-6 h-6 stroke-[1.6]" />
            </div>
            <h4 className="text-base font-semibold text-[var(--glass-text-primary)] mb-1">
              No matching tools found for "{query}"
            </h4>
            <p className="text-sm text-[var(--glass-text-secondary)] max-w-sm mb-4">
              No tools found for '{query}'. Try another search term or pick from popular tools:
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
              {TOOLS.filter((t) => t.isPopular)
                .slice(0, 3)
                .map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectTool(rec)}
                    className="px-3 py-1.5 rounded-full bg-[var(--chip-bg)] hover:bg-[var(--chip-bg-active)] text-caption font-medium text-[var(--glass-text-primary)] transition-colors flex items-center gap-1.5"
                  >
                    <ClinchAppIcon iconName={rec.iconName} category={rec.category} size={16} />
                    <span>{rec.name}</span>
                  </button>
                ))}
            </div>

            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-1.5 rounded-lg bg-[var(--chip-bg-active)] hover:bg-[var(--row-selected)] text-caption font-medium text-[var(--glass-text-primary)] transition-colors"
            >
              Reset search filters
            </button>
          </div>
        ) : isDpdf ? (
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
                  <span className="text-base font-medium text-[var(--glass-text-primary)] tracking-tight truncate">
                    CISCE Class 10, 12 Date Sheet LIVE: Direct Link To Download ICSE,...
                  </span>
                  <span className="text-caption text-[var(--glass-text-secondary)] truncate">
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
                  <span className="text-base font-semibold text-[var(--glass-text-primary)] tracking-tight flex items-center gap-1.5">
                    <span className="text-[#30D158] text-xs">▲</span> PDFS
                  </span>
                  <span className="text-caption text-[var(--glass-text-secondary)] truncate">
                    PDF Solutions, Inc.
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end shrink-0 ml-3">
                <span className="text-base tabular-nums font-semibold text-[var(--glass-text-primary)] tracking-tight">
                  42.19
                </span>
                <span className="text-caption tabular-nums font-medium text-[#30D158]">
                  +3.22 (8.26%)
                </span>
              </div>
            </div>

            {/* 3. PDF Format Definition Row */}
            <div
              role="button"
              tabIndex={0}
              onClick={onNavigateToCompress}
              className="relative z-10 h-[52px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <PdfFormatIcon />
                <div className="flex flex-col min-w-0">
                  <span className="text-base font-medium text-[var(--glass-text-primary)] tracking-tight">
                    PDF
                  </span>
                  <span className="text-caption text-[var(--glass-text-secondary)] truncate">
                    Family of file formats used to present documents
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-1 flex flex-col gap-1 border-t border-black/5 dark:border-white/5 mt-1">
              <div
                role="button"
                tabIndex={0}
                onClick={() => filePickerRef.current?.click()}
                className="relative z-10 h-[46px] px-3.5 rounded-[16px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FinderIcon />
                  <span className="text-base font-medium text-[var(--glass-text-primary)] tracking-tight">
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
                  <span className="text-base font-medium text-[var(--glass-text-primary)] tracking-tight">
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
                  <span className="text-base font-medium text-[var(--glass-text-primary)] tracking-tight">
                    Ask Siri
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : isBrandHit ? (
          <div className="relative flex flex-col gap-1">
            <ClinchTopHitRow onClick={onNavigateToCompress} />

            {CLINCH_FILES.map((file, idx) => (
              <ClinchFileRow
                key={idx}
                name={file.name}
                subtitle={file.subtitle}
                onClick={onNavigateToCompress}
              />
            ))}
          </div>
        ) : (
          <div className="relative flex flex-col gap-1">
            {/* Single Gliding Selection Highlight Pill */}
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

            {/* Top Hit */}
            {topHit && (
              <TopHitRow
                tool={topHit}
                isSelected={selectedIndex === 0}
                onSelect={onSelectTool}
              />
            )}

            {/* Subsequent items */}
            {results.map((tool, idx) => {
              const itemIndex = idx + 1;
              const isSelected = selectedIndex === itemIndex;
              return (
                <ToolResultRow
                  key={tool.id}
                  tool={tool}
                  isSelected={isSelected}
                  onSelect={onSelectTool}
                />
              );
            })}

            {/* Smart Format Card */}
            {matchingFormatCard && (
              <FormatCardRow
                title={matchingFormatCard.title}
                subtitle={matchingFormatCard.subtitle}
                onClick={() => {
                  if (topHit) onSelectTool(topHit);
                }}
              />
            )}

            {/* Quick Actions */}
            {query.trim().length > 0 && (
              <>
                <input
                  ref={filePickerRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      if (topHit) {
                        onSelectTool(topHit);
                      } else {
                        onNavigateToMerge();
                      }
                    }
                  }}
                />
                <QuickActionsBlock
                  query={query}
                  onFinderClick={() => filePickerRef.current?.click()}
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
