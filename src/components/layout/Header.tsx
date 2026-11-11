import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  FileText, 
  Check, 
  Sun, 
  Moon, 
  ExternalLink, 
  ShieldCheck, 
  Command, 
  Menu,
  X
} from 'lucide-react';
import { TOOLS, CATEGORIES, getToolsByCategory } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';
import { useTheme } from '../../context/ThemeContext';
import { useDock } from '../../context/DockContext';
import { ShortcutsModal } from './ShortcutsModal';
import { TrustChip } from './TrustChip';
import { APP_NAME } from '../../constants/app';

export const Header: React.FC = () => {
  const { theme, themeMode, toggleTheme, setThemeMode, textSize, setTextSize } = useTheme();
  const { showDock, toggleDock } = useDock();
  const [activeMenu, setActiveMenu] = useState<'tools' | 'view' | 'help' | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const menuBarRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Close menus on outside click or route change
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuBarRef.current && !menuBarRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setActiveMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleMenuClick = (menu: 'tools' | 'view' | 'help') => {
    setActiveMenu(prev => prev === menu ? null : menu);
  };

  const handleSelectTool = (path: string) => {
    setActiveMenu(null);
    navigate(path);
  };

  // Group tools by category for the Tools menu (5 canonical categories from registry)
  const categories = CATEGORIES.map(cat => ({
    ...cat,
    tools: getToolsByCategory(cat.id),
  }));

  return (
    <>
      <header 
        ref={menuBarRef} 
        className="sticky top-0 z-50 h-[44px] mac-glass-menubar select-none flex items-center justify-between px-3 sm:px-4 text-xs font-medium transition-colors"
      >
        {/* Left Side: Logo & Working macOS Menus */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* PaperForge Mark & Wordmark */}
          <Link 
            to="/" 
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-control hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-mac-text font-bold"
            title="PaperForge Home"
          >
            <div className="w-5 h-5 rounded-[5px] bg-mac-accent flex items-center justify-center text-white shrink-0 shadow-xs">
              <FileText className="w-3 h-3 stroke-[2.2]" />
            </div>
            <span className="tracking-tight text-sm font-semibold">{APP_NAME}</span>
          </Link>

          {/* Desktop Working Menus */}
          <div className="hidden sm:flex items-center gap-0.5 relative text-mac-text">
            {/* Tools Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => handleMenuClick('tools')}
                className={`px-2.5 py-1 rounded-control text-xs font-medium transition-colors ${
                  activeMenu === 'tools' 
                    ? 'bg-mac-accent text-white shadow-xs' 
                    : 'hover:bg-black/5 dark:hover:bg-white/10 text-mac-text'
                }`}
                aria-haspopup="true"
                aria-expanded={activeMenu === 'tools'}
              >
                Tools
              </button>

              {activeMenu === 'tools' && (
                <div 
                  className="absolute top-[42px] left-0 w-[480px] mac-glass-window rounded-mac p-3 grid grid-cols-2 gap-3 text-mac-text shadow-xl border border-black/[0.08] dark:border-white/[0.12] animate-in fade-in zoom-in-95 duration-100 z-50"
                  role="menu"
                >
                  {categories.map((cat) => (
                    <div key={cat.id} className="space-y-0.5">
                      <div className="text-xs font-semibold text-mac-tertiary px-2 py-1">
                        {cat.label}
                      </div>
                      {cat.tools.map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => handleSelectTool(tool.path)}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors group"
                          role="menuitem"
                        >
                          <DynamicIcon 
                            name={tool.iconName} 
                            className="w-3.5 h-3.5 text-mac-secondary group-hover:text-white transition-colors shrink-0" 
                          />
                          <span className="text-caption font-normal truncate">{tool.name}</span>
                          {tool.badge && (
                            <span className="ml-auto text-xs px-1 py-0.2 rounded bg-black/5 dark:bg-white/10 group-hover:bg-white/20 text-mac-secondary group-hover:text-white">
                              {tool.badge}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* View Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => handleMenuClick('view')}
                className={`px-2.5 py-1 rounded-control text-xs font-medium transition-colors ${
                  activeMenu === 'view' 
                    ? 'bg-mac-accent text-white shadow-xs' 
                    : 'hover:bg-black/5 dark:hover:bg-white/10 text-mac-text'
                }`}
                aria-haspopup="true"
                aria-expanded={activeMenu === 'view'}
              >
                View
              </button>

              {activeMenu === 'view' && (
                <div 
                  className="absolute top-[42px] left-0 w-[190px] mac-glass-window rounded-mac p-1.5 shadow-xl border border-black/[0.08] dark:border-white/[0.12] animate-in fade-in zoom-in-95 duration-100 z-50 text-mac-text"
                  role="menu"
                >
                  <div className="text-xs font-semibold text-mac-tertiary px-2 py-1">
                    Theme
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setThemeMode('light');
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitemradio"
                    aria-checked={themeMode === 'light'}
                  >
                    <span>Light Theme</span>
                    {themeMode === 'light' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setThemeMode('dark');
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitemradio"
                    aria-checked={themeMode === 'dark'}
                  >
                    <span>Dark Theme</span>
                    {themeMode === 'dark' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setThemeMode('system');
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitemradio"
                    aria-checked={themeMode === 'system'}
                  >
                    <span>Match System</span>
                    {themeMode === 'system' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <div className="h-px bg-mac-separator my-1" />

                  <div className="text-xs font-semibold text-mac-tertiary px-2 py-1">
                    Text size
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTextSize('smaller');
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitemradio"
                    aria-checked={textSize === 'smaller'}
                  >
                    <span>Smaller (15px)</span>
                    {textSize === 'smaller' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTextSize('default');
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitemradio"
                    aria-checked={textSize === 'default'}
                  >
                    <span>Default (16px)</span>
                    {textSize === 'default' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTextSize('larger');
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitemradio"
                    aria-checked={textSize === 'larger'}
                  >
                    <span>Larger (18px)</span>
                    {textSize === 'larger' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <div className="h-px bg-mac-separator my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      toggleDock();
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitemcheckbox"
                    aria-checked={showDock}
                  >
                    <span>Show Dock</span>
                    {showDock && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
            </div>

            {/* Help Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => handleMenuClick('help')}
                className={`px-2.5 py-1 rounded-control text-xs font-medium transition-colors ${
                  activeMenu === 'help' 
                    ? 'bg-mac-accent text-white shadow-xs' 
                    : 'hover:bg-black/5 dark:hover:bg-white/10 text-mac-text'
                }`}
                aria-haspopup="true"
                aria-expanded={activeMenu === 'help'}
              >
                Help
              </button>

              {activeMenu === 'help' && (
                <div 
                  className="absolute top-[42px] left-0 w-[210px] mac-glass-window rounded-mac p-1.5 shadow-xl border border-black/[0.08] dark:border-white/[0.12] animate-in fade-in zoom-in-95 duration-100 z-50 text-mac-text"
                  role="menu"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShortcutsOpen(true);
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitem"
                  >
                    <div className="flex items-center gap-2">
                      <Command className="w-3.5 h-3.5" />
                      <span>Keyboard Shortcuts</span>
                    </div>
                    <span className="text-xs opacity-60">⌘?</span>
                  </button>

                  <div className="h-px bg-mac-separator my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/privacy');
                      setActiveMenu(null);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitem"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Privacy Architecture</span>
                  </button>

                  <a
                    href="https://github.com/Rohit-Pandey10/file-toolkit"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setActiveMenu(null)}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-control hover:bg-mac-accent hover:text-white text-left transition-colors text-caption"
                    role="menuitem"
                  >
                    <div className="flex items-center gap-2">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>GitHub Repository</span>
                    </div>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Merged Trust Chip & Theme Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Merged Trust Chip with Popover */}
          <TrustChip isOnline={isOnline} />

          {/* Mobile hamburger toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden w-8 h-8 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            aria-label="Toggle mobile navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          {/* Theme Toggle Button - matching E2E selector requirement */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-8 h-8 rounded-control flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors select-none"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-warning" />
            ) : (
              <Moon className="w-4 h-4 text-mac-secondary" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Collapsible Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden fixed inset-x-0 top-[44px] bottom-0 z-40 bg-black/40 backdrop-blur-sm animate-in fade-in duration-100" onClick={() => setMobileMenuOpen(false)}>
          <div 
            className="w-full max-h-[80vh] overflow-y-auto mac-glass-window border-b border-white/20 p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-mac-separator text-xs font-semibold">
              <span>All PDF Tools</span>
              <button onClick={() => setMobileMenuOpen(false)} className="text-mac-secondary">Close</button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TOOLS.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(tool.path);
                  }}
                  className="flex items-center gap-2 p-2 rounded-control bg-black/5 dark:bg-white/5 text-left text-xs text-mac-text hover:bg-mac-accent hover:text-white transition-colors"
                >
                  <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tool.name}</span>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-mac-separator flex items-center justify-around text-xs text-mac-secondary">
              <button 
                onClick={() => { setMobileMenuOpen(false); setShortcutsOpen(true); }}
                className="flex items-center gap-1.5 hover:text-mac-text py-2 px-1"
              >
                <Command className="w-3.5 h-3.5" />
                <span>Shortcuts</span>
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/privacy'); }}
                className="flex items-center gap-1.5 hover:text-mac-text py-2 px-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Privacy</span>
              </button>
              <a 
                href="https://github.com/Rohit-Pandey10/file-toolkit" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-mac-text py-2 px-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>GitHub</span>
              </a>
            </div>

            {/* Offline Proof & Airplane Mode Tip */}
            <div data-testid="mobile-offline-proof-tip" className="p-3 rounded-control bg-black/5 dark:bg-white/5 border border-mac-separator/60 text-xs text-mac-secondary space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-mac-text">
                <span>✈️ Offline Proof Tip</span>
                <span className={`w-1.5 h-1.5 rounded-full ml-auto ${isOnline ? 'bg-success' : 'bg-amber-500'}`} />
                <span className="text-xs font-normal">{isOnline ? 'Offline ready' : 'Offline'}</span>
              </div>
              <p>Turn on Airplane mode anytime. All PDF processing happens 100% locally on your phone.</p>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Sheet */}
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
};
