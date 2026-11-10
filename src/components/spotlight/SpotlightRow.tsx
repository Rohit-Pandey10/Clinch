import React from 'react';
import { ToolDefinition } from '../../types';
import { PaperForgeAppIcon } from '../common/PaperForgeAppIcon';
import {
  PdfCraftLionIcon,
  GreenDocTsIcon,
  PdfFormatIcon,
  FinderIcon,
  WebChromeIcon,
  SiriOrbIcon,
} from './SpotlightIcons';

export interface TopHitRowProps {
  tool: ToolDefinition;
  isSelected: boolean;
  onSelect: (tool: ToolDefinition) => void;
}

export const TopHitRow: React.FC<TopHitRowProps> = ({ tool, isSelected, onSelect }) => (
  <div
    id={`tool-opt-${tool.id}`}
    role="option"
    aria-selected={isSelected}
    onClick={() => onSelect(tool)}
    className={`relative z-10 h-[58px] px-3.5 rounded-[20px] flex items-center justify-between cursor-pointer transition-colors ${
      isSelected
        ? 'bg-black/[0.06] dark:bg-white/[0.08]'
        : 'bg-black/[0.03] dark:bg-white/[0.04] hover:bg-black/[0.06] dark:hover:bg-white/[0.07]'
    }`}
  >
    <div className="flex items-center gap-3 min-w-0">
      <PaperForgeAppIcon
        iconName={tool.iconName}
        category={tool.category}
        size={36}
      />
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[16px] font-medium text-[var(--glass-text-primary)] tracking-tight truncate">
            {tool.name}
          </span>
          {(tool.status === 'beta' || tool.badge === 'Beta') && (
            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FF9500]/15 text-[#FF9500] border border-[#FF9500]/30 text-[10px] font-semibold tracking-wide uppercase leading-none">
              Beta
            </span>
          )}
        </div>
        <p className="text-[12px] text-[var(--glass-text-secondary)] truncate">
          <span className="capitalize">{tool.category}</span> · {tool.shortSubtitle}
        </p>
      </div>
    </div>

    <div className="flex items-center gap-2 shrink-0 ml-3">
      <span className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[var(--glass-text-secondary)]">
        <span>Search {tool.name}</span>
        <kbd className="h-[20px] px-1.5 rounded-[5px] bg-black/10 dark:bg-white/15 text-black/70 dark:text-white/80 text-[11px] font-medium flex items-center justify-center border border-black/10 dark:border-white/10 shadow-xs">
          tab
        </kbd>
      </span>
      <kbd className="h-[24px] px-2 rounded-[6px] bg-black/10 dark:bg-white/20 text-black/70 dark:text-white/80 text-[12px] font-medium flex items-center justify-center border border-black/10 dark:border-white/10 shadow-xs" title="Press Enter to open">
        ↵
      </kbd>
    </div>
  </div>
);

export interface ToolResultRowProps {
  tool: ToolDefinition;
  isSelected: boolean;
  onSelect: (tool: ToolDefinition) => void;
}

export const ToolResultRow: React.FC<ToolResultRowProps> = ({ tool, isSelected, onSelect }) => (
  <div
    id={`tool-opt-${tool.id}`}
    role="option"
    aria-selected={isSelected}
    onClick={() => onSelect(tool)}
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

export interface FormatCardRowProps {
  title: string;
  subtitle: string;
  onClick: () => void;
}

export const FormatCardRow: React.FC<FormatCardRowProps> = ({ title, subtitle, onClick }) => (
  <div
    role="button"
    tabIndex={0}
    onClick={onClick}
    onKeyDown={(e) => {
      if (e.key === 'Enter') onClick();
    }}
    className="relative z-10 h-[52px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
  >
    <div className="flex items-center gap-3 min-w-0">
      <PdfFormatIcon />
      <div className="flex flex-col min-w-0">
        <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight">
          {title}
        </span>
        <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
          {subtitle}
        </span>
      </div>
    </div>
  </div>
);

export const PdfCraftTopHitRow: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <div
    role="option"
    aria-selected={true}
    onClick={onClick}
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
);

export const PdfCraftFileRow: React.FC<{
  name: string;
  subtitle: string;
  onClick: () => void;
}> = ({ name, subtitle, onClick }) => (
  <div
    role="button"
    tabIndex={0}
    onClick={onClick}
    className="relative z-10 h-[52px] px-3.5 rounded-[18px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--row-hover)]"
  >
    <div className="flex items-center gap-3 min-w-0">
      <GreenDocTsIcon />
      <div className="flex flex-col min-w-0">
        <span className="text-[15px] font-medium text-[var(--glass-text-primary)] tracking-tight truncate">
          {name}
        </span>
        <span className="text-[12px] text-[var(--glass-text-secondary)] truncate">
          {subtitle}
        </span>
      </div>
    </div>
  </div>
);

export const QuickActionsBlock: React.FC<{
  query: string;
  onFinderClick: () => void;
}> = ({ query, onFinderClick }) => (
  <div className="pt-1 flex flex-col gap-1 border-t border-black/5 dark:border-white/5 mt-1">
    <div
      role="button"
      tabIndex={0}
      onClick={onFinderClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onFinderClick();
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
);
