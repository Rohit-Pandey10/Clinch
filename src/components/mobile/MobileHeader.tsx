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
  const isImageRoute = IMAGE_PATHS.has(location.pathname);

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
          {headerRightSlot ? (
            <div className="flex items-center shrink-0">
              {headerRightSlot}
            </div>
          ) : (
            <Link
              to={isImageRoute ? '/' : '/resize-image'}
              className="shrink-0 h-8 px-2.5 rounded-control border border-[var(--border)] bg-[var(--bg-card)] text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] flex items-center"
            >
              {isImageRoute ? 'PDF' : 'Images'}
            </Link>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-sidebar)] border-b border-[var(--border)] px-5 py-2 flex flex-col">
      <div className="flex items-center justify-between min-h-[44px] gap-2">
        <Link to="/" className="flex items-center active:opacity-80 transition-opacity shrink-0" aria-label="Clinch home">
          <ClinchLogo showWordmark={true} />
        </Link>

        <div className="flex items-center gap-1">
          {/* Quick PDF / Images section switcher */}
          <div className="hidden min-[360px]:flex items-center p-0.5 rounded-control bg-[var(--bg-inset)] border border-[var(--border)] mr-1">
            <Link
              to="/"
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                !isImageRoute
                  ? 'bg-[var(--bg-card)] text-[var(--text-1)] font-semibold'
                  : 'text-[var(--text-2)]'
              }`}
            >
              PDF
            </Link>
            <Link
              to="/resize-image"
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                isImageRoute
                  ? 'bg-[var(--bg-card)] text-[var(--text-1)] font-semibold'
                  : 'text-[var(--text-2)]'
              }`}
            >
              Images
            </Link>
          </div>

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
              location.pathname === '/settings'
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
            }`}
          >
            <Settings className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
