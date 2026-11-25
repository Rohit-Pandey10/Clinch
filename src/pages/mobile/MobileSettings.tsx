import React, { useState } from 'react';
import { Moon, ShieldCheck, Trash2, ChevronRight, ExternalLink } from 'lucide-react';
import { useTheme, ThemeMode } from '../../context/ThemeContext';
import { clearRecentOperations } from '../../utils/recentHistory';
import { REPO_URL } from '../../constants/app';

export const MobileSettings: React.FC = () => {
  const { themeMode, setThemeMode } = useTheme();
  const [clearedNotice, setClearedNotice] = useState(false);

  const handleClearHistory = () => {
    clearRecentOperations();
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 2500);
  };

  return (
    <div className="flex flex-col gap-gutter-xl pt-gutter-sm">
      {/* Title */}
      <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface font-bold tracking-tight">
        Settings
      </h1>

      {/* Appearance Section */}
      <section
        aria-label="Appearance preferences"
        className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
      >
        <div className="flex items-center gap-gutter-md">
          <Moon className="w-5 h-5 text-light-primary dark:text-dark-on-primary-soft shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <div className="flex flex-col">
            <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Appearance
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              System, Light, or Midnight Dark
            </span>
          </div>
        </div>

        {/* 3-Way Segmented Control */}
        <div
          role="radiogroup"
          aria-label="Theme mode"
          className="grid grid-cols-3 gap-1 p-1 rounded-full bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline"
        >
          {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => {
            const isActive = themeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => setThemeMode(mode)}
                className={`min-h-[40px] rounded-full font-label text-label-md capitalize transition-all duration-state-change ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy Guarantee Card */}
      <section
        aria-label="Privacy guarantee"
        className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline p-gutter-lg flex items-center gap-gutter-md shadow-sm"
      >
        <ShieldCheck className="w-6 h-6 text-light-success dark:text-dark-success shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <div className="flex flex-col">
          <h2 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            100% on-device
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
            Files never leave your phone or touch a server. All PDF parsing and rendering happens in browser memory.
          </p>
        </div>
      </section>

      {/* Storage & Clear History */}
      <section
        aria-label="Storage management"
        className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline overflow-hidden shadow-sm flex flex-col"
      >
        <button
          type="button"
          onClick={handleClearHistory}
          className="w-full min-h-[56px] px-gutter-lg py-gutter-md flex items-center justify-center gap-gutter-sm text-light-danger dark:text-dark-danger active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
        >
          <Trash2 className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="font-label text-label-lg font-semibold">
            {clearedNotice ? 'History cleared!' : 'Clear recent history'}
          </span>
        </button>
      </section>

      {/* About Section */}
      <section
        aria-label="About Clinch"
        className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline overflow-hidden shadow-sm"
      >
        <div className="min-h-[52px] px-gutter-lg flex items-center justify-between">
          <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">Version</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">v1.0.0 (WASM)</span>
        </div>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[52px] px-gutter-lg flex items-center justify-between text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-raised dark:hover:bg-dark-surface-raised active:bg-light-hover dark:active:bg-dark-hover transition-colors"
        >
          <span className="font-body text-body-md">GitHub</span>
          <ExternalLink className="w-4 h-4 text-light-on-surface-subtle dark:text-dark-on-surface-subtle" strokeWidth={1.75} aria-hidden="true" />
        </a>
      </section>
    </div>
  );
};
