import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Sun, Moon, Settings, LucideIcon } from 'lucide-react';
import { name } from '../../config/brand';
import { useTheme } from '../../context/ThemeContext';
import { getToolIcon } from '../../config/tools';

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

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate('/');
      }
    }
  };

  const ToolIconComponent: LucideIcon | null = toolIconName ? getToolIcon(toolIconName) : null;

  if (isToolScreen) {
    return (
      <header className="sticky top-0 z-30 bg-light-background/90 dark:bg-dark-background/90 backdrop-blur-xl px-page-margin pt-gutter-md pb-gutter-sm flex flex-col gap-gutter-sm border-b border-light-outline/40 dark:border-dark-outline/40">
        <div className="flex items-center justify-between min-h-[48px]">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back"
              className="min-w-[48px] min-h-[48px] -ml-gutter-sm rounded-full flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-raised dark:hover:bg-dark-surface-raised active:scale-95 transition-transform duration-state-change"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {ToolIconComponent && (
                <ToolIconComponent className="w-6 h-6 text-light-on-surface dark:text-dark-on-surface shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              <h1 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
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
    <header className="sticky top-0 z-30 bg-light-background/90 dark:bg-dark-background/90 backdrop-blur-xl px-page-margin pt-gutter-md pb-gutter-sm flex flex-col gap-gutter-sm border-b border-light-outline/30 dark:border-dark-outline/30">
      <div className="flex items-center justify-between min-h-[48px]">
        {/* Brand Lockup */}
        <Link to="/" className="flex items-center gap-gutter-sm active:opacity-80 transition-opacity" aria-label="Clinch home">
          <div
            className="w-8 h-8 rounded bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-surface flex items-center justify-center shadow-sm"
            aria-hidden="true"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
              <path d="M17.5 8.5a6.5 6.5 0 1 0 0 7" />
            </svg>
          </div>
          <span className="font-headline text-headline-sm font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            {name}
          </span>
        </Link>

        {/* Header Actions */}
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 active:scale-95 transition-all duration-state-change"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-light-on-surface dark:text-dark-on-surface" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5 text-light-on-surface dark:text-dark-on-surface" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            className={`min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface/70 dark:hover:bg-dark-surface/70 active:scale-95 transition-all duration-state-change ${
              location.pathname === '/settings' ? 'text-light-primary dark:text-dark-accent-text font-bold' : ''
            }`}
          >
            <Settings className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
