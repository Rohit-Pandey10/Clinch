import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Sun, 
  Moon, 
  PanelLeft,
  Search,
  Grid
} from 'lucide-react';
import { ClinchLogo } from '../common/ClinchLogo';
import { useTheme } from '../../context/ThemeContext';
import { useWindowContext } from '../../context/WindowContext';
import { ShortcutsModal } from './ShortcutsModal';

export const Header: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { isSidebarOpen, setIsSidebarOpen } = useWindowContext();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const location = useLocation();

  // Listen for keyboard shortcut: Cmd+Opt+S / Ctrl+Alt+S toggles sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setIsSidebarOpen(prev => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsSidebarOpen]);

  return (
    <>
      <header 
        data-testid="app-header"
        className="sticky top-0 z-40 h-[52px] w-full bg-[var(--bg-canvas)] border-b border-[var(--border-subtle)] flex items-center justify-between px-3 sm:px-6 select-none transition-colors"
      >
        {/* Left Side: Clinch Logo & Wordmark */}
        <div className="flex items-center gap-3">
          <Link 
            to="/" 
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-[var(--text-1)] hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            title="Clinch Home"
          >
            <ClinchLogo size={22} showWordmark={true} />
          </Link>
        </div>

        {/* Right Side: Status Pill, Mobile Search, Sidebar Toggle, Theme Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Quiet Status Pill */}
          <div 
            data-testid="offline-ready-indicator"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-2)] font-medium shadow-xs"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] shrink-0 shadow-[0_0_6px_rgba(74,222,128,0.5)]" />
            <span className="whitespace-nowrap">Private · On-device</span>
          </div>

          {/* Mobile Tool Picker Trigger (< 900px) */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-mobile-tool-picker'))}
            aria-label="Choose another PDF tool"
            title="All tools"
            className="min-[901px]:hidden min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Grid className="w-4 h-4 stroke-[1.8]" />
          </button>

          {/* Mobile Search Button (< 900px, min 44x44px touch target) */}
          <button
            type="button"
            data-testid="mobile-search-button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-global-spotlight'))}
            aria-label="Search tools"
            title="Search tools (⌘K)"
            className="min-[901px]:hidden min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Search className="w-4 h-4 stroke-[2]" />
          </button>

          {/* Desktop Sidebar Toggle Button (>= 900px) */}
          <button
            type="button"
            onClick={() => setIsSidebarOpen(prev => !prev)}
            aria-label="Toggle Sidebar"
            title={`Toggle Sidebar (${typeof navigator !== 'undefined' && navigator.platform.includes('Mac') ? '⌘⌥S' : 'Ctrl+Alt+S'})`}
            className={`hidden min-[901px]:flex w-8 h-8 rounded-lg items-center justify-center transition-colors border ${
              isSidebarOpen
                ? 'bg-[var(--bg-inset)] text-[var(--text-1)] border-[var(--border-subtle)] shadow-xs'
                : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)] border-transparent'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]`}
          >
            <PanelLeft className="w-4 h-4 stroke-[1.8]" />
          </button>

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-inset)] border border-transparent hover:border-[var(--border-subtle)] transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#FBBF24]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--text-2)]" />
            )}
          </button>
        </div>
      </header>

      {/* Keyboard Shortcuts Sheet */}
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
};
