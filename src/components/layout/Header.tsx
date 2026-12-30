import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Sun,
  Moon,
  PanelLeft,
  Search,
  Grid,
  Check,
  ChevronDown,
  MoreHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import { ClinchLogo } from '../common/ClinchLogo';
import { DynamicIcon } from '../common/DynamicIcon';
import { useTheme } from '../../context/ThemeContext';
import { useWindowContext } from '../../context/WindowContext';
import { ShortcutsModal } from './ShortcutsModal';
import { REPO_URL } from '../../constants/app';
import { getToolsByCategory } from '../../data/tools';

type MenuKey = 'pdf' | 'images' | 'compress' | 'more' | null;
type ActiveSection = 'pdf' | 'images' | 'video' | 'mac' | 'compress' | null;

const IMAGE_PATHS = new Set([
  '/resize-image',
  '/compress-image',
  '/convert-image',
  '/edit-image',
  '/image-studio',
]);

export const Header: React.FC = () => {
  const { theme, themeMode, toggleTheme, setThemeMode } = useTheme();
  const { isSidebarOpen, setIsSidebarOpen } = useWindowContext();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const navContainerRef = useRef<HTMLDivElement>(null);

  const organizeTools = useMemo(() => getToolsByCategory('organize'), []);
  const pdfConvertTools = useMemo(
    () => getToolsByCategory('convert').filter((t) => t.id !== 'mac-files' && t.id !== 'video-converter'),
    []
  );
  const editTools = useMemo(() => getToolsByCategory('edit'), []);
  const optimizeTools = useMemo(() => getToolsByCategory('optimize-secure'), []);
  const imageTools = useMemo(() => getToolsByCategory('images'), []);

  const activeSection: ActiveSection = useMemo(() => {
    const p = location.pathname;
    const h = location.hash;
    if (p === '/video-converter') return 'video';
    if (p === '/mac-files') return 'mac';
    if (p === '/compress-pdf' || p === '/compress-image') return 'compress';
    if (IMAGE_PATHS.has(p) || (p === '/' && h === '#images')) return 'images';
    if (p !== '/' && p !== '/privacy' && p !== '/terms' && p !== '/licenses') return 'pdf';
    if (p === '/' && (h === '#organize' || h === '#convert' || h === '#edit' || h === '#optimize-secure')) return 'pdf';
    return null;
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    setOpenMenu(null);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setIsSidebarOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsSidebarOpen]);

  const toggleMenu = (key: MenuKey) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const navItemClass = (section: Exclude<ActiveSection, null>, isOpen = false) => {
    const isActive = activeSection === section;
    return `relative h-[48px] px-2.5 inline-flex items-center gap-1 text-caption font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)] ${
      isActive || isOpen
        ? 'text-[var(--text-1)] font-semibold'
        : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
    }`;
  };

  const activeBar = (section: Exclude<ActiveSection, null>) =>
    activeSection === section ? (
      <span
        className="absolute bottom-0 left-2 right-2 h-[2px] bg-[var(--primary)]"
        aria-hidden="true"
      />
    ) : null;

  return (
    <>
      <header
        ref={navContainerRef}
        data-testid="app-header"
        className="sticky top-0 z-40 h-[48px] w-full bg-[var(--bg-sidebar)] border-b border-[var(--border)] flex min-[1440px]:grid min-[1440px]:grid-cols-[1fr_auto_1fr] items-center justify-between gap-3 px-3 sm:px-5 select-none transition-colors"
      >
        {/* Left: Sidebar Toggle + Wordmark + Dedicated Sections (PDF, Images, Video, Mac, Compress) */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0 min-[1440px]:justify-self-start">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            aria-label="Toggle Sidebar"
            title={`Toggle Sidebar (${typeof navigator !== 'undefined' && navigator.platform.includes('Mac') ? '⌘⌥S' : 'Ctrl+Alt+S'})`}
            className={`hidden min-[901px]:flex w-8 h-8 rounded-control items-center justify-center shrink-0 transition-colors border active:scale-[0.97] ${
              isSidebarOpen
                ? 'bg-[var(--bg-hover)] text-[var(--text-1)] border-[var(--border)]'
                : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] border-transparent'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]`}
          >
            <PanelLeft className="w-4 h-4 stroke-[1.75]" />
          </button>

          <Link
            to="/"
            className="flex items-center rounded-control px-1 py-1 text-[var(--text-1)] hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] shrink-0"
            title="Clinch Workbench"
          >
            <ClinchLogo size={22} showWordmark={true} />
          </Link>

          <span className="hidden sm:block h-4 w-px bg-[var(--border)] shrink-0" aria-hidden="true" />

          <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-0.5">
            {/* PDF Section (Organize, Convert PDF/Office, Edit, Optimize) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('pdf')}
                aria-expanded={openMenu === 'pdf'}
                aria-haspopup="menu"
                className={navItemClass('pdf', openMenu === 'pdf')}
              >
                <span>PDF</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--text-3)] transition-transform duration-150 ${
                    openMenu === 'pdf' ? 'rotate-180' : ''
                  }`}
                />
                {activeBar('pdf')}
              </button>

              {openMenu === 'pdf' && (
                <div
                  role="menu"
                  className="absolute top-full left-0 mt-px w-[680px] max-w-[calc(100vw-32px)] rounded-b-card rounded-tr-card bg-[var(--bg-card)] border border-[var(--border)] p-4 shadow-elevated z-50"
                >
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <div className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-2 px-1.5">
                        Organize
                      </div>
                      <div className="space-y-0.5">
                        {organizeTools.map((tool) => (
                          <Link
                            key={tool.id}
                            to={tool.path}
                            role="menuitem"
                            className="flex items-center gap-2 px-1.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                          >
                            <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-[var(--text-3)] shrink-0" />
                            <span className="truncate">{tool.name.replace('Add Page Numbers', 'Page Numbers').replace(' PDF', '')}</span>
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-2 px-1.5">
                        Convert PDF
                      </div>
                      <div className="space-y-0.5">
                        {pdfConvertTools.map((tool) => (
                          <Link
                            key={tool.id}
                            to={tool.path}
                            role="menuitem"
                            className="flex items-center gap-2 px-1.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                          >
                            <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-[var(--text-3)] shrink-0" />
                            <span className="truncate">{tool.name}</span>
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-2 px-1.5">
                        Edit &amp; annotate
                      </div>
                      <div className="space-y-0.5">
                        {editTools.map((tool) => (
                          <Link
                            key={tool.id}
                            to={tool.path}
                            role="menuitem"
                            className="flex items-center gap-2 px-1.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                          >
                            <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-[var(--text-3)] shrink-0" />
                            <span className="truncate">{tool.name}</span>
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-2 px-1.5">
                        Optimize &amp; lock
                      </div>
                      <div className="space-y-0.5">
                        {optimizeTools.map((tool) => (
                          <Link
                            key={tool.id}
                            to={tool.path}
                            role="menuitem"
                            className="flex items-center gap-2 px-1.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                          >
                            <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-[var(--text-3)] shrink-0" />
                            <span className="truncate">{tool.name.replace(' Scanned PDF', '')}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <span className="font-mono text-xs text-[var(--text-3)]">
                      Runs locally in your browser
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigate('/#organize');
                        setOpenMenu(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                    >
                      <span>View all PDF tools</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Images Section (Standalone) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('images')}
                aria-expanded={openMenu === 'images'}
                aria-haspopup="menu"
                className={navItemClass('images', openMenu === 'images')}
              >
                <span>Images</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--text-3)] transition-transform duration-150 ${
                    openMenu === 'images' ? 'rotate-180' : ''
                  }`}
                />
                {activeBar('images')}
              </button>

              {openMenu === 'images' && (
                <div
                  role="menu"
                  className="absolute top-full left-0 mt-px w-[310px] rounded-b-card rounded-tr-card bg-[var(--bg-card)] border border-[var(--border)] p-2 shadow-elevated z-50"
                >
                  <div className="px-2 pt-1 pb-1.5 font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                    JPG · PNG · WebP · AVIF · BMP · ICO · SVG
                  </div>
                  <div className="space-y-0.5">
                    {imageTools.map((tool) => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        role="menuitem"
                        className="flex items-start gap-2.5 px-2 py-2 rounded-control hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <DynamicIcon
                          name={tool.iconName}
                          className="w-4 h-4 text-[var(--cat-images)] shrink-0 mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="text-caption font-semibold text-[var(--text-1)] leading-snug">
                            {tool.name}
                          </div>
                          <div className="text-xs text-[var(--text-2)] leading-snug">
                            {tool.shortSubtitle}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>

                  <div className="my-1.5 border-t border-[var(--border-subtle)]" />

                  <div className="grid grid-cols-2 gap-1">
                    <Link
                      to="/jpg-to-pdf"
                      role="menuitem"
                      className="px-2 py-1.5 rounded-control text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors text-center"
                    >
                      JPG → PDF
                    </Link>
                    <Link
                      to="/pdf-to-jpg"
                      role="menuitem"
                      className="px-2 py-1.5 rounded-control text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors text-center"
                    >
                      PDF → JPG
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Video Converter (Standalone) */}
            <Link to="/video-converter" className={navItemClass('video')}>
              <span>Video</span>
              {activeBar('video')}
            </Link>

            {/* Mac Files (Standalone) */}
            <Link to="/mac-files" className={navItemClass('mac')}>
              <span>Mac</span>
              {activeBar('mac')}
            </Link>

            {/* Compress Quick Section */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('compress')}
                aria-expanded={openMenu === 'compress'}
                aria-haspopup="menu"
                className={navItemClass('compress', openMenu === 'compress')}
              >
                <span>Compress</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--text-3)] transition-transform duration-150 ${
                    openMenu === 'compress' ? 'rotate-180' : ''
                  }`}
                />
                {activeBar('compress')}
              </button>

              {openMenu === 'compress' && (
                <div
                  role="menu"
                  className="absolute top-full left-0 mt-px w-[248px] rounded-b-card rounded-tr-card bg-[var(--bg-card)] border border-[var(--border)] p-1.5 shadow-elevated z-50"
                >
                  <Link
                    to="/compress-pdf"
                    role="menuitem"
                    className="flex items-start gap-2.5 px-2.5 py-2 rounded-control hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <DynamicIcon name="Minimize2" className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-caption font-semibold text-[var(--text-1)]">Compress PDF</div>
                      <div className="text-xs text-[var(--text-2)]">Shrink documents &amp; scans</div>
                    </div>
                  </Link>
                  <Link
                    to="/compress-image"
                    role="menuitem"
                    className="flex items-start gap-2.5 px-2.5 py-2 rounded-control hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <DynamicIcon name="ImageDown" className="w-4 h-4 text-[var(--cat-images)] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-caption font-semibold text-[var(--text-1)]">Compress Image</div>
                      <div className="text-xs text-[var(--text-2)]">JPG, PNG &amp; WebP to target KB</div>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Center: Global Search */}
        <div className="hidden min-[901px]:flex items-center justify-center flex-1 min-[1440px]:flex-none min-w-0 px-1">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-global-spotlight'))}
            aria-label="Search tools"
            title="Jump to any tool (⌘K)"
            className="w-full max-w-[280px] min-[1440px]:w-[280px] inline-flex items-center justify-between gap-2 h-8 px-2.5 rounded-control bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--border-strong)] text-caption text-[var(--text-3)] hover:text-[var(--text-1)] transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate whitespace-nowrap">Search tools…</span>
            </span>
            <kbd className="hidden min-[1000px]:inline font-mono text-xs px-1 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--border)] leading-none text-[var(--text-3)] shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Controls & More Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-[1440px]:justify-self-end">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-mobile-tool-picker'))}
            aria-label="Choose another tool"
            title="All tools"
            className="min-[901px]:hidden min-w-[40px] min-h-[40px] rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <Grid className="w-4 h-4 stroke-[1.8]" />
          </button>

          <button
            type="button"
            data-testid="mobile-search-button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-global-spotlight'))}
            aria-label="Search tools"
            title="Search tools (⌘K)"
            className="min-[901px]:hidden min-w-[40px] min-h-[40px] rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <Search className="w-4 h-4 stroke-[2]" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-8 h-8 rounded-control border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:border-[var(--border-strong)] transition-colors active:scale-[0.97] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--warning-fg)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--text-2)]" />
            )}
          </button>

          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => toggleMenu('more')}
              aria-label="More options"
              aria-expanded={openMenu === 'more'}
              className={`w-8 h-8 rounded-control flex items-center justify-center transition-colors border active:scale-[0.97] ${
                openMenu === 'more'
                  ? 'bg-[var(--bg-hover)] text-[var(--text-1)] border-[var(--border)]'
                  : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] border-transparent'
              }`}
            >
              <MoreHorizontal className="w-4 h-4 stroke-[1.75]" />
            </button>

            {openMenu === 'more' && (
              <div
                role="menu"
                className="absolute top-full right-0 mt-1.5 w-52 rounded-card bg-[var(--bg-card)] border border-[var(--border)] p-1 shadow-elevated z-50"
              >
                <div className="px-2.5 py-1.5 font-mono text-xs text-[var(--text-3)] uppercase tracking-[0.06em]">
                  Theme
                </div>
                {(['system', 'light', 'dark'] as const).map((m) => (
                  <button
                    key={m}
                    role="menuitemradio"
                    aria-checked={themeMode === m}
                    onClick={() => { setThemeMode(m); setOpenMenu(null); }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <span>
                      {m === 'system' ? 'System default' : m === 'light' ? 'Light paper' : 'Dark carbon'}
                    </span>
                    {themeMode === m && <Check className="w-3.5 h-3.5 text-[var(--accent-text)] stroke-[2.5]" />}
                  </button>
                ))}
                <div className="my-1 border-t border-[var(--border-subtle)]" />
                <button
                  role="menuitem"
                  onClick={() => { setShortcutsOpen(true); setOpenMenu(null); }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <span>Keyboard shortcuts</span>
                  <kbd className="text-xs text-[var(--text-3)] font-mono">?</kbd>
                </button>
                <div className="my-1 border-t border-[var(--border-subtle)]" />
                <Link
                  to="/privacy"
                  onClick={() => setOpenMenu(null)}
                  className="w-full block px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  Privacy policy
                </Link>
                <Link
                  to="/terms"
                  onClick={() => setOpenMenu(null)}
                  className="w-full block px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  Terms of service
                </Link>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpenMenu(null)}
                  className="w-full block px-2.5 py-1.5 rounded-control text-caption text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  GitHub
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
};
