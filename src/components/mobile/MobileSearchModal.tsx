import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, History, ArrowRight, ChevronRight, X, SearchX } from 'lucide-react';
import { searchTools, ToolItem, getToolIcon } from '../../config/tools';

interface MobileSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RECENT_SEARCHES_KEY = 'clinch_recent_searches';
const DEFAULT_RECENTS = ['compress', 'merge', 'protect', 'pdf to jpg'];

export const MobileSearchModal: React.FC<MobileSearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(DEFAULT_RECENTS);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRecentSearches(parsed.slice(0, 5));
        }
      }
    } catch {}
  }, []);

  // Autofocus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const results = searchTools(query);

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    try {
      const filtered = recentSearches.filter((item) => item.toLowerCase() !== clean.toLowerCase());
      const next = [clean, ...filtered].slice(0, 5);
      setRecentSearches(next);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleSelectTool = (tool: ToolItem) => {
    if (query.trim()) {
      saveRecentSearch(query);
    }
    onClose();
    navigate(tool.path);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0) {
      handleSelectTool(results[0]);
    }
  };

  if (!isOpen) return null;

  // Helper to highlight matched query substring
  const renderHighlightedText = (text: string, term: string) => {
    if (!term.trim()) return text;
    const regex = new RegExp(`(${term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      part.toLowerCase() === term.trim().toLowerCase() ? (
        <mark
          key={i}
          className="bg-light-primary/20 dark:bg-dark-primary/30 text-light-primary dark:text-dark-on-primary-soft rounded-sm px-0.5 font-bold"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-[var(--bg-overlay)] backdrop-blur-sm animate-in fade-in duration-surface-enter">
      {/* Background click to dismiss */}
      <div className="flex-1" onClick={onClose} aria-hidden="true" />

      {/* Floating Panel + Expanded Capsule */}
      <div className="w-full max-w-[430px] mx-auto px-page-margin pb-gutter-md flex flex-col gap-gutter-md">
        {/* Results Panel */}
        <section
          aria-label="Search suggestions"
          className="rounded-xl bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-2xl border border-light-outline dark:border-dark-outline p-gutter-md shadow-2xl flex flex-col gap-gutter-sm max-h-[50vh] overflow-y-auto no-scrollbar"
        >
          {query.trim().length > 0 ? (
            results.length > 0 ? (
              <div className="flex flex-col gap-gutter-xs" role="listbox" aria-label="Matching tools">
                {results.map((tool, idx) => {
                  const isTop = idx === 0;
                  const ToolIcon = getToolIcon(tool.iconName);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      role="option"
                      aria-selected={isTop}
                      onClick={() => handleSelectTool(tool)}
                      className={`min-h-[56px] w-full px-gutter-md py-gutter-sm rounded-md flex items-center justify-between gap-gutter-md text-left transition-colors duration-state-change ${
                        isTop
                          ? 'bg-light-primary-soft dark:bg-dark-primary-soft border border-light-primary/20 dark:border-dark-primary/30'
                          : 'hover:bg-light-surface-raised dark:hover:bg-dark-surface-raised active:bg-light-surface-raised dark:active:bg-dark-surface-raised'
                      }`}
                    >
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <ToolIcon className="w-5 h-5 text-light-on-surface dark:text-dark-on-surface shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <div className="flex flex-col min-w-0">
                          <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                            {renderHighlightedText(tool.name, query)}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {renderHighlightedText(tool.mobileSubtitle || tool.description, query)}
                          </span>
                        </div>
                      </div>
                      {isTop ? (
                        <ArrowRight className="w-5 h-5 text-light-primary dark:text-dark-on-primary-soft shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-light-on-surface-subtle dark:text-dark-on-surface-subtle shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-gutter-lg px-gutter-md text-center flex flex-col items-center gap-gutter-xs">
                <SearchX className="w-8 h-8 text-light-on-surface-subtle dark:text-dark-on-surface-subtle" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  No matching tools found
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Try searching for &quot;compress&quot;, &quot;merge&quot;, or &quot;protect&quot;
                </span>
              </div>
            )
          ) : (
            /* Recent searches when input is empty */
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-sm">
                Recent searches
              </span>
              <div className="flex flex-wrap gap-gutter-sm px-gutter-sm py-gutter-xs">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="min-h-[40px] px-gutter-md rounded-full bg-light-surface-raised dark:bg-dark-surface-raised border border-light-outline dark:border-dark-outline flex items-center gap-gutter-xs text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant active:scale-95 transition-transform"
                  >
                    <History className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" strokeWidth={1.75} aria-hidden="true" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Expanded Search Capsule */}
        <form
          role="search"
          onSubmit={handleSubmit}
          className="min-h-14 w-full rounded-full bg-light-surface dark:bg-dark-surface border-2 border-light-primary dark:border-dark-primary px-gutter-lg flex items-center gap-gutter-sm shadow-2xl"
        >
          <Search className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools, e.g. compress, merge…"
            aria-label="Search tools"
            className="w-full bg-transparent border-0 p-0 font-body text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-subtle dark:placeholder:text-dark-on-surface-subtle focus:ring-0 outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search text"
              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant active:scale-95"
            >
              <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-gutter-sm font-label text-label-md text-light-primary dark:text-dark-on-primary-soft hover:underline"
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
};
