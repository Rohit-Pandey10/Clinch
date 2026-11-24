import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ShieldCheck } from 'lucide-react';
import { DynamicIcon } from '../common/DynamicIcon';

interface ToolHeaderProps {
  title: string;
  description: string;
  iconName: string;
  badge?: string;
}

export const ToolHeader: React.FC<ToolHeaderProps> = ({
  title,
  description,
  iconName,
  badge,
}) => {
  return (
    <div className="mb-6 pb-4 border-b border-mac-separator">
      {/* Back to all tools link */}
      <div className="mb-3">
        <Link
          to="/"
          aria-label="Back to all tools"
          className="inline-flex items-center gap-1 text-xs font-medium text-mac-secondary hover:text-mac-text transition-colors group"
        >
          <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to all tools</span>
        </Link>
      </div>

      {/* Main Title Block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-mac bg-mac-accent/10 flex items-center justify-center text-mac-accent shrink-0 border border-mac-accent/20">
            <DynamicIcon name={iconName} className="w-5 h-5 stroke-[1.75]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-text-1">
                {title}
              </h1>
              {badge && (
                <span className="text-xs uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-[var(--warning-bg)] text-[var(--warning-fg)] border border-[var(--warning-fg)]">
                  {badge}
                </span>
              )}
            </div>
            <p className="text-base text-text-2 mt-0.5 max-w-2xl leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-control bg-[var(--bg-inset)] border border-[var(--border)] text-caption text-[var(--text-2)] self-start sm:self-center">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--success-fg)] shrink-0" />
          <span>Local Device Processing</span>
        </div>
      </div>
    </div>
  );
};
