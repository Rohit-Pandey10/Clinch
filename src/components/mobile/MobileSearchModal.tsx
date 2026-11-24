import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchTools, ToolItem } from '../../config/tools';

interface MobileSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RECENT_SEARCHES_KEY = 'clinch_recent_searches';
const DEFAULT_RECENT_SEARCHES = ['merge', 'compress', 'protect pdf', 'word to pdf'];

export const MobileSearchModal: React.FC<MobileSearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ToolItem[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRecentSearches(parsed.slice(0, 6));
          return;
        }
      }
    } catch {}
    setRecentSearches(DEFAULT_RECENT_SEARCHES);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      // Focus input with slight delay for mobile keyboard mount
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const matches = searchTools(query);
    setResults(matches);
  }, [query]);

  const saveRecentSearch = (term: string) => {
    const clean = term.trim().toLowerCase();
    if (!clean) return;
    try {
      const next = [clean, ...recentSearches.filter((s) => s !== clean)].slice(0, 6);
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

  const getTileClasses = (color: ToolItem['tileColor']) => {
    switch (color) {
      case 'red':
        return 'bg-tile-red text-tile-red-fg';
      case 'green':
        return 'bg-tile-green text-tile-green-fg';
      case 'blue':
        return 'bg-tile-blue text-tile-blue-fg';
      case 'orange':
      default:
        return 'bg-tile-orange text-tile-orange-fg';
    }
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
                        <div
                          className={`w-10 h-10 rounded-md ${getTileClasses(tool.tileColor)} flex items-center justify-center shrink-0`}
                        >
                          <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
                            {tool.materialIcon}
                          </span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                            {renderHighlightedText(tool.name, query)}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {renderHighlightedText(tool.mobileSubtitle || tool.description, query)}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`material-symbols-outlined text-xl shrink-0 ${
                          isTop
                            ? 'text-light-primary dark:text-dark-on-primary-soft'
                            : 'text-light-on-surface-subtle dark:text-dark-on-surface-subtle'
                        }`}
                        aria-hidden="true"
                      >
                        {isTop ? 'arrow_forward' : 'chevron_right'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-gutter-lg px-gutter-md text-center flex flex-col items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-4xl text-light-on-surface-subtle dark:text-dark-on-surface-subtle" aria-hidden="true">
                  search_off
                </span>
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
                    <span className="material-symbols-outlined text-base" aria-hidden="true">
                      history
                    </span>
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
          <span className="material-symbols-outlined text-[1.375rem] text-light-primary dark:text-dark-primary" aria-hidden="true">
            search
          </span>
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
              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                cancel
              </span>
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
