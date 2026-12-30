import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Sun, Moon, Settings, LucideIcon } from 'lucide-react';
import { name } from '../../config/brand';
import { useTheme } from '../../context/ThemeContext';
import { getToolIcon } from '../../config/tools';
import { ClinchLogo } from '../common/ClinchLogo';

const IMAGE_PATHS = new Set([
  '/resize-image',
  '/compress-image',
  '/convert-image',
  '/edit-image',
  '/image-studio',
]);

interface MobileHeaderProps {
  isToolScreen: boolean;
  toolTitle?: string;
  toolIconName?: string;
  onBack?: () => void;
  headerRightSlot?: React.ReactNode;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  isToolScreen,
  toolTitle,
  toolIconName,
  onBack,
  headerRightSlot,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const p = location.pathname;
  const activeKey = IMAGE_PATHS.has(p)
    ? 'images'
    : p === '/video-converter'
      ? 'video'
      : p === '/mac-files'
        ? 'mac'
        : 'pdf';

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const ToolIconComponent: LucideIcon | null = toolIconName ? getToolIcon(toolIconName) : null;

  if (isToolScreen) {
    return (
      <header className="sticky top-0 z-30 bg-[var(--bg-sidebar)] border-b border-[var(--border)] px-4 py-2 flex flex-col">
        <div className="flex items-center justify-between min-h-[44px] gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back"
              className="min-w-[44px] min-h-[44px] -ml-2 rounded-control flex items-center justify-center text-[var(--text-1)] hover:bg-[var(--bg-hover)] active:scale-[0.97] transition-all shrink-0"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {ToolIconComponent && (
                <ToolIconComponent className="w-4 h-4 text-[var(--accent-text)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              <h1 className="font-headline text-base font-semibold text-[var(--text-1)] truncate">
                {toolTitle || name}
              </h1>
            </div>
          </div>
          {headerRightSlot && (
            <div className="flex items-center shrink-0">
              {headerRightSlot}
            </div>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-sidebar)] border-b border-[var(--border)] px-4 py-2 flex flex-col gap-2">
      <div className="flex items-center justify-between min-h-[40px] gap-2">
        <Link to="/" className="flex items-center active:opacity-80 transition-opacity shrink-0" aria-label="Clinch home">
          <ClinchLogo showWordmark={true} />
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[40px] min-h-[40px] rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] active:scale-[0.97] transition-all"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-[var(--warning-fg)]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5 text-[var(--text-1)]" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            className={`min-w-[40px] min-h-[40px] rounded-control flex items-center justify-center hover:bg-[var(--bg-hover)] active:scale-[0.97] transition-all ${
              p === '/settings'
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
            }`}
          >
            <Settings className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clean standalone section row: PDF | Images | Video | Mac */}
      <nav aria-label="Sections" className="grid grid-cols-4 gap-1 p-0.5 rounded-control bg-[var(--bg-inset)] border border-[var(--border)]">
        {[
          { key: 'pdf', label: 'PDF', to: '/' },
          { key: 'images', label: 'Images', to: '/resize-image' },
          { key: 'video', label: 'Video', to: '/video-converter' },
          { key: 'mac', label: 'Mac', to: '/mac-files' },
        ].map((item) => (
          <Link
            key={item.key}
            to={item.to}
            className={`h-8 rounded-sm text-xs font-medium flex items-center justify-center transition-colors ${
              activeKey === item.key
                ? 'bg-[var(--bg-card)] text-[var(--text-1)] font-semibold'
                : 'text-[var(--text-2)]'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
};
