import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sun, 
  Moon, 
  PanelLeft, 
  Search, 
  Grid,
  Check,
  ShieldCheck
} from 'lucide-react';
import { ClinchLogo } from '../common/ClinchLogo';
import { useTheme } from '../../context/ThemeContext';
import { useWindowContext } from '../../context/WindowContext';
import { ShortcutsModal } from './ShortcutsModal';
import { REPO_URL } from '../../constants/app';

export const Header: React.FC = () => {
  const { theme, themeMode, toggleTheme, setThemeMode } = useTheme();
  const { isSidebarOpen, setIsSidebarOpen } = useWindowContext();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'tools' | 'view' | 'help' | null>(null);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Listen for keyboard shortcuts: Cmd+Opt+S / Ctrl+Alt+S toggles sidebar, ? opens shortcuts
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
        className="sticky top-0 z-40 h-[44px] w-full bg-[var(--bg-sidebar)] border-b border-[var(--border)] flex items-center justify-between px-3 sm:px-6 select-none transition-colors"
      >
        {/* Left Side: Clinch Logo & Top Menubar Navigation */}
        <div ref={menuRef} className="flex items-center gap-4 sm:gap-6">
          <Link 
            to="/" 
            className="flex items-center gap-2 rounded-control px-1.5 py-1 text-[var(--text-1)] hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]"
            title="Clinch Home"
          >
            <ClinchLogo size={20} showWordmark={true} />
          </Link>

          {/* Menubar (Tools, View, Help) */}
          <nav aria-label="Window menu" className="hidden sm:flex items-center gap-1">
            {/* Tools Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'tools' ? null : 'tools')}
                className="px-2.5 py-1 rounded-control text-caption font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]"
                aria-expanded={openMenu === 'tools'}
              >
                Tools
              </button>
              {openMenu === 'tools' && (
                <div
                  role="menu"
                  className="absolute top-full left-0 mt-1 w-48 rounded-card bg-[var(--bg-card)] border border-[var(--border)] p-1.5 shadow-elevated z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                  <button
                    role="menuitem"
                    onClick={() => { navigate('/#organize'); setOpenMenu(null); }}
                    className="w-full text-left px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-between"
                  >
                    <span>Organize</span>
                    <span className="text-xs text-[var(--text-3)]">7 tools</span>
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => { navigate('/#convert'); setOpenMenu(null); }}
                    className="w-full text-left px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-between"
                  >
                    <span>Convert</span>
                    <span className="text-xs text-[var(--text-3)]">6 tools</span>
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => { navigate('/#edit'); setOpenMenu(null); }}
                    className="w-full text-left px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-between"
                  >
                    <span>Edit</span>
                    <span className="text-xs text-[var(--text-3)]">4 tools</span>
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => { navigate('/#optimize-secure'); setOpenMenu(null); }}
                    className="w-full text-left px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-between"
                  >
                    <span>Optimize &amp; Secure</span>
                    <span className="text-xs text-[var(--text-3)]">4 tools</span>
                  </button>
                </div>
              )}
            </div>

            {/* View Menu (Theme: System default, Light, Dark) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
                className="px-2.5 py-1 rounded-control text-caption font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]"
                aria-expanded={openMenu === 'view'}
              >
                View
              </button>
              {openMenu === 'view' && (
                <div
                  role="menu"
                  className="absolute top-full left-0 mt-1 w-52 rounded-card bg-[var(--bg-card)] border border-[var(--border)] p-1.5 shadow-elevated z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="px-2.5 py-1 text-xs font-semibold text-[var(--text-3)] uppercase tracking-wider">
                    Theme
                  </div>
                  <button
                    role="menuitemradio"
                    aria-checked={themeMode === 'system'}
                    onClick={() => { setThemeMode('system'); setOpenMenu(null); }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <span>System default</span>
                    {themeMode === 'system' && <Check className="w-3.5 h-3.5 text-[var(--accent-text)] stroke-[2.5]" />}
                  </button>
                  <button
                    role="menuitemradio"
                    aria-checked={themeMode === 'light'}
                    onClick={() => { setThemeMode('light'); setOpenMenu(null); }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <span>Light</span>
                    {themeMode === 'light' && <Check className="w-3.5 h-3.5 text-[var(--accent-text)] stroke-[2.5]" />}
                  </button>
                  <button
                    role="menuitemradio"
                    aria-checked={themeMode === 'dark'}
                    onClick={() => { setThemeMode('dark'); setOpenMenu(null); }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <span>Dark</span>
                    {themeMode === 'dark' && <Check className="w-3.5 h-3.5 text-[var(--accent-text)] stroke-[2.5]" />}
                  </button>
                  <div className="my-1 border-t border-[var(--border)]" />
                  <button
                    role="menuitem"
                    onClick={() => { setIsSidebarOpen(!isSidebarOpen); setOpenMenu(null); }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <span>Toggle Sidebar</span>
                    <kbd className="text-xs text-[var(--text-3)] font-mono">⌘⌥S</kbd>
                  </button>
                </div>
              )}
            </div>

            {/* Help Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')}
                className="px-2.5 py-1 rounded-control text-caption font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]"
                aria-expanded={openMenu === 'help'}
              >
                Help
              </button>
              {openMenu === 'help' && (
                <div
                  role="menu"
                  className="absolute top-full left-0 mt-1 w-48 rounded-card bg-[var(--bg-card)] border border-[var(--border)] p-1.5 shadow-elevated z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                  <button
                    role="menuitem"
                    onClick={() => { setShortcutsOpen(true); setOpenMenu(null); }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <span>Keyboard Shortcuts</span>
                    <kbd className="text-xs text-[var(--text-3)] font-mono">?</kbd>
                  </button>
                  <div className="my-1 border-t border-[var(--border)]" />
                  <Link
                    to="/privacy"
                    onClick={() => setOpenMenu(null)}
                    className="w-full block px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    Privacy Policy
                  </Link>
                  <Link
                    to="/terms"
                    onClick={() => setOpenMenu(null)}
                    className="w-full block px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    Terms of Service
                  </Link>
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpenMenu(null)}
                    className="w-full block px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    GitHub Repository
                  </a>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right Side: Status Pill, Mobile Search, Sidebar Toggle, Theme Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Quiet Status Pill */}
          <div 
            data-testid="offline-ready-indicator"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-chip bg-[var(--bg-card)] border border-[var(--border)] text-xs text-[var(--text-2)] font-medium"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--success-fg)] shrink-0" strokeWidth={1.75} />
            <span className="whitespace-nowrap font-caption text-caption">Works offline, files stay on your device</span>
          </div>

          {/* Mobile Tool Picker Trigger (< 900px) */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-mobile-tool-picker'))}
            aria-label="Choose another PDF tool"
            title="All tools"
            className="min-[901px]:hidden min-w-[40px] min-h-[40px] rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]"
          >
            <Grid className="w-4 h-4 stroke-[1.8]" />
          </button>

          {/* Mobile Search Button (< 900px) */}
          <button
            type="button"
            data-testid="mobile-search-button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-global-spotlight'))}
            aria-label="Search tools"
            title="Search tools (⌘K)"
            className="min-[901px]:hidden min-w-[40px] min-h-[40px] rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]"
          >
            <Search className="w-4 h-4 stroke-[2]" />
          </button>

          {/* Desktop Sidebar Toggle Button (>= 900px) */}
          <button
            type="button"
            onClick={() => setIsSidebarOpen(prev => !prev)}
            aria-label="Toggle Sidebar"
            title={`Toggle Sidebar (${typeof navigator !== 'undefined' && navigator.platform.includes('Mac') ? '⌘⌥S' : 'Ctrl+Alt+S'})`}
            className={`hidden min-[901px]:flex w-7 h-7 rounded-control items-center justify-center transition-colors border ${
              isSidebarOpen
                ? 'bg-[var(--bg-hover)] text-[var(--text-1)] border-[var(--border)]'
                : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] border-transparent'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]`}
          >
            <PanelLeft className="w-3.5 h-3.5 stroke-[1.8]" />
          </button>

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-7 h-7 rounded-control bg-[var(--bg-card)] border border-[var(--border)] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-text)]"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-[var(--warning-fg)]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[var(--text-2)]" />
            )}
          </button>
        </div>
      </header>

      {/* Keyboard Shortcuts Sheet */}
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
};
