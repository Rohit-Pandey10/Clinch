import React, { useState } from 'react';
import { useTheme, ThemeMode } from '../../context/ThemeContext';
import { clearRecentOperations } from '../../utils/recentHistory';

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
          <div className="w-10 h-10 rounded-md bg-light-primary-soft dark:bg-dark-primary-soft text-light-primary dark:text-dark-on-primary-soft flex items-center justify-center shrink-0 shadow-xs">
            <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
              dark_mode
            </span>
          </div>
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
        <div className="w-10 h-10 rounded-md bg-tile-green text-tile-green-fg flex items-center justify-center shrink-0 shadow-xs">
          <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
            verified_user
          </span>
        </div>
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
          <span className="material-symbols-outlined text-xl" aria-hidden="true">
            delete_sweep
          </span>
          <span className="font-label text-label-lg font-semibold">
            {clearedNotice ? 'History cleared!' : 'Clear recent history'}
          </span>
        </button>
      </section>
    </div>
  );
};
