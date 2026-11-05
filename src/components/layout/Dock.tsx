import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Files, 
  Layers, 
  Scissors, 
  Minimize2, 
  Grid, 
  FileText, 
  ShieldCheck, 
  Search, 
  Sun, 
  Moon,
  AppWindow
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface DockItem {
  id: string;
  name: string;
  path: string;
  icon: React.ReactNode;
  gradient: string;
}

const DOCK_ITEMS: DockItem[] = [
  {
    id: 'home',
    name: 'PaperForge Studio',
    path: '/',
    icon: <Files className="w-5 h-5 stroke-[1.8]" />,
    gradient: 'linear-gradient(135deg, #FF6B4A 0%, #D9381E 100%)',
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    path: '/merge-pdf',
    icon: <Layers className="w-5 h-5 stroke-[1.8]" />,
    gradient: 'linear-gradient(135deg, #FF8008 0%, #FFC837 100%)',
  },
  {
    id: 'split-pdf',
    name: 'Split PDF',
    path: '/split-pdf',
    icon: <Scissors className="w-5 h-5 stroke-[1.8]" />,
    gradient: 'linear-gradient(135deg, #00B4DB 0%, #0083B0 100%)',
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    path: '/compress-pdf',
    icon: <Minimize2 className="w-5 h-5 stroke-[1.8]" />,
    gradient: 'linear-gradient(135deg, #11998E 0%, #38EF7D 100%)',
  },
  {
    id: 'organize-pdf',
    name: 'Organize PDF',
    path: '/organize-pdf',
    icon: <Grid className="w-5 h-5 stroke-[1.8]" />,
    gradient: 'linear-gradient(135deg, #8E2DE2 0%, #4A00E0 100%)',
  },
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    path: '/pdf-to-word',
    icon: <FileText className="w-5 h-5 stroke-[1.8]" />,
    gradient: 'linear-gradient(135deg, #2193B0 0%, #6DD5ED 100%)',
  },
  {
    id: 'protect-pdf',
    name: 'Protect PDF',
    path: '/protect-pdf',
    icon: <ShieldCheck className="w-5 h-5 stroke-[1.8]" />,
    gradient: 'linear-gradient(135deg, #F857A6 0%, #FF5858 100%)',
  },
];

export const Dock: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  const handleOpenSpotlight = () => {
    if (location.pathname === '/') {
      const input = document.querySelector<HTMLInputElement>('input[role="combobox"]');
      if (input) {
        input.focus();
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
    window.dispatchEvent(new CustomEvent('open-global-spotlight'));
  };

  const handleRestoreWindow = () => {
    window.dispatchEvent(new CustomEvent('restore-macos-window'));
  };

  return (
    <aside 
      aria-label="macOS Dock"
      className="fixed bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto"
    >
      <div className="bg-white/80 dark:bg-[#141720]/80 backdrop-blur-2xl border border-black/10 dark:border-white/15 px-2 sm:px-3 py-1.5 rounded-[20px] shadow-[0_16px_40px_rgba(0,0,0,0.22)] flex items-end gap-1.5 sm:gap-2">
        {/* Quick Access Apps */}
        {DOCK_ITEMS.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <div key={item.id} className="relative group flex flex-col items-center">
              {/* Tooltip */}
              {hoveredItem === item.id && (
                <div 
                  role="tooltip"
                  className="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-md bg-black/85 dark:bg-white/95 text-white dark:text-black text-[11px] font-medium tracking-tight whitespace-nowrap shadow-lg pointer-events-none animate-in fade-in zoom-in-95 duration-100 z-50"
                >
                  {item.name}
                </div>
              )}

              {/* Dock Icon Button */}
              <button
                type="button"
                role="link"
                onClick={() => {
                  handleRestoreWindow();
                  navigate(item.path);
                }}
                onMouseEnter={() => setHoveredItem(item.id)}
                onMouseLeave={() => setHoveredItem(null)}
                aria-label={item.name}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-[11px] flex items-center justify-center text-white shrink-0 shadow-sm transition-all duration-150 ease-out hover:scale-125 hover:-translate-y-2 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-mac-accent border border-white/20"
                style={{ background: item.gradient }}
              >
                {item.icon}
              </button>

              {/* Active Indicator Dot */}
              <div className="h-1.5 flex items-center justify-center mt-0.5">
                {isActive && (
                  <span className="w-1 h-1 rounded-full bg-mac-text dark:bg-white shadow-xs" />
                )}
              </div>
            </div>
          );
        })}

        {/* Divider */}
        <div className="w-px h-7 bg-black/10 dark:bg-white/15 mx-0.5 self-center" />

        {/* Spotlight Finder Trigger */}
        <div className="relative group flex flex-col items-center">
          {hoveredItem === 'spotlight' && (
            <div 
              role="tooltip"
              className="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-md bg-black/85 dark:bg-white/95 text-white dark:text-black text-[11px] font-medium tracking-tight whitespace-nowrap shadow-lg pointer-events-none animate-in fade-in zoom-in-95 duration-100 z-50"
            >
              Spotlight Search (⌘K)
            </div>
          )}
          <button
            type="button"
            onClick={handleOpenSpotlight}
            onMouseEnter={() => setHoveredItem('spotlight')}
            onMouseLeave={() => setHoveredItem(null)}
            aria-label="Open Spotlight Search"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-[11px] bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-text flex items-center justify-center shrink-0 transition-all duration-150 ease-out hover:scale-125 hover:-translate-y-2 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-mac-accent border border-black/5 dark:border-white/10"
          >
            <Search className="w-4 h-4 stroke-[2]" />
          </button>
          <div className="h-1.5" />
        </div>

        {/* Theme Switcher in Dock */}
        <div className="relative group flex flex-col items-center">
          {hoveredItem === 'theme' && (
            <div 
              role="tooltip"
              className="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-md bg-black/85 dark:bg-white/95 text-white dark:text-black text-[11px] font-medium tracking-tight whitespace-nowrap shadow-lg pointer-events-none animate-in fade-in zoom-in-95 duration-100 z-50"
            >
              {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            </div>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            onMouseEnter={() => setHoveredItem('theme')}
            onMouseLeave={() => setHoveredItem(null)}
            aria-label="Toggle Theme"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-[11px] bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-text flex items-center justify-center shrink-0 transition-all duration-150 ease-out hover:scale-125 hover:-translate-y-2 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-mac-accent border border-black/5 dark:border-white/10"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-warning stroke-[2]" />
            ) : (
              <Moon className="w-4 h-4 text-mac-secondary stroke-[2]" />
            )}
          </button>
          <div className="h-1.5" />
        </div>
      </div>
    </aside>
  );
};

