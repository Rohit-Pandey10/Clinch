import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Files, 
  Sun, 
  Moon, 
  Search
} from 'lucide-react';
import { getToolById } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';
import { CATEGORY_GRADIENTS, getToolGradient } from '../../utils/toolColors';
import { useTheme } from '../../context/ThemeContext';
import { useDock } from '../../context/DockContext';
import { APP_NAME } from '../../constants/app';

interface DockItem {
  id: string;
  name: string;
  path: string;
  icon: React.ReactNode;
  gradient: string;
}

const DOCK_PRIMARY_TOOL_IDS = [
  'merge-pdf',
  'split-pdf',
  'compress-pdf',
  'organize-pdf',
  'pdf-to-word',
  'protect-pdf'
];

const DOCK_ITEMS: DockItem[] = [
  {
    id: 'home',
    name: APP_NAME,
    path: '/',
    icon: <Files className="w-5 h-5 stroke-[1.8]" />,
    gradient: CATEGORY_GRADIENTS.organize,
  },
  ...DOCK_PRIMARY_TOOL_IDS.map(id => {
    const tool = getToolById(id);
    return {
      id: tool ? tool.id : id,
      name: tool ? tool.name : id,
      path: tool ? tool.path : `/${id}`,
      icon: tool ? <DynamicIcon name={tool.iconName} className="w-5 h-5 stroke-[1.8]" /> : <Files className="w-5 h-5 stroke-[1.8]" />,
      gradient: tool ? getToolGradient(tool.category) : CATEGORY_GRADIENTS.organize,
    };
  })
];

export const Dock: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { showDock } = useDock();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  // User requirement: "Remove the Dock by default (keep it as an option in the View menu, hide it below 1200px wide)"
  if (!showDock || location.pathname !== '/') {
    return null;
  }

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
      className="hidden min-[1200px]:block fixed bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-40 select-none pointer-events-auto"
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

              {/* Active App Indicator Dot */}
              <div 
                className={`w-1 h-1 rounded-full mt-1 transition-all ${
                  isActive ? 'bg-mac-accent' : 'bg-transparent'
                }`} 
              />
            </div>
          );
        })}

        {/* Separator Divider */}
        <div className="w-px h-8 bg-black/10 dark:bg-white/10 mx-0.5 self-center" />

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
            aria-label="Spotlight Search"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-[11px] bg-gradient-to-b from-[#6B7280] to-[#374151] flex items-center justify-center text-white shrink-0 shadow-sm transition-all duration-150 ease-out hover:scale-125 hover:-translate-y-2 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-mac-accent border border-white/20"
          >
            <Search className="w-5 h-5 stroke-[2]" />
          </button>
          <div className="w-1 h-1 rounded-full mt-1 bg-transparent" />
        </div>

        {/* Theme Switcher in Dock */}
        <div className="relative group flex flex-col items-center">
          {hoveredItem === 'theme' && (
            <div 
              role="tooltip"
              className="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-md bg-black/85 dark:bg-white/95 text-white dark:text-black text-[11px] font-medium tracking-tight whitespace-nowrap shadow-lg pointer-events-none animate-in fade-in zoom-in-95 duration-100 z-50"
            >
              {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
            </div>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            onMouseEnter={() => setHoveredItem('theme')}
            onMouseLeave={() => setHoveredItem(null)}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-[11px] bg-gradient-to-b from-[#4F46E5] to-[#3730A3] flex items-center justify-center text-white shrink-0 shadow-sm transition-all duration-150 ease-out hover:scale-125 hover:-translate-y-2 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-mac-accent border border-white/20"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 stroke-[1.8] text-amber-300" />
            ) : (
              <Moon className="w-5 h-5 stroke-[1.8]" />
            )}
          </button>
          <div className="w-1 h-1 rounded-full mt-1 bg-transparent" />
        </div>
      </div>
    </aside>
  );
};
