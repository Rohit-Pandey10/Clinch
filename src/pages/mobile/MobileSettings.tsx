import React, { useState } from 'react';
import { Moon, ShieldCheck, Trash2, ExternalLink } from 'lucide-react';
import { useTheme, ThemeMode } from '../../context/ThemeContext';
import { clearRecentOperations } from '../../utils/recentHistory';
import { REPO_URL } from '../../constants/app';

export const MobileSettings: React.FC = () => {
  const { themeMode, setThemeMode } = useTheme();
  const [clearedNotice, setClearedNotice] = useState(false);

  const handleClearHistory = () => {
    clearRecentOperations();
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 1800);
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      <h1 className="font-display text-[1.875rem] font-bold leading-tight tracking-[-0.025em] text-[var(--text-1)]">
        Settings
      </h1>

      {/* Appearance */}
      <section aria-label="Appearance preferences" className="flex flex-col gap-3 pb-6 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <Moon className="w-4 h-4 text-[var(--accent-text)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <div className="flex flex-col">
            <span className="font-headline text-base font-semibold text-[var(--text-1)]">
              Appearance
            </span>
            <span className="font-body text-caption text-[var(--text-2)]">
              System, Light paper, or Dark carbon
            </span>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Theme mode"
          className="grid grid-cols-3 gap-1 p-1 rounded-control bg-[var(--bg-inset)] border border-[var(--border)]"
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
                className={`min-h-[40px] rounded-control font-label text-label-md capitalize transition-colors ${
                  isActive
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)] font-semibold'
                    : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy Guarantee */}
      <section aria-label="Privacy guarantee" className="flex items-start gap-3 pb-6 border-b border-[var(--border)]">
        <ShieldCheck className="w-5 h-5 text-[var(--success-fg)] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <h2 className="font-headline text-base font-semibold text-[var(--text-1)]">
            Private by design
          </h2>
          <p className="font-body text-body-sm text-[var(--text-2)] leading-snug">
            Files stay on this device. All PDF and image work runs in your browser.
          </p>
        </div>
      </section>

      {/* About & History */}
      <section aria-label="About Clinch" className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border)]">
        <div className="min-h-[52px] flex items-center justify-between">
          <span className="font-body text-body-sm text-[var(--text-1)]">Version</span>
          <span className="font-mono text-xs text-[var(--text-2)] tabular-nums">v1.0.0 · WASM</span>
        </div>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[52px] flex items-center justify-between text-[var(--text-1)] active:bg-[var(--bg-hover)]/60 transition-colors"
        >
          <span className="font-body text-body-sm">GitHub repository</span>
          <ExternalLink className="w-4 h-4 text-[var(--text-3)]" strokeWidth={1.75} aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={handleClearHistory}
          className="w-full min-h-[52px] flex items-center justify-between text-[var(--danger-fg)] active:bg-[var(--bg-hover)]/60 transition-colors"
        >
          <span className="font-label text-label-lg font-medium">
            {clearedNotice ? 'History cleared' : 'Clear recent history'}
          </span>
          <Trash2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
};
