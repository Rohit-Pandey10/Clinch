import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck } from 'lucide-react';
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
    <div className="mb-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-secondary mb-4">
        <Link to="/" className="hover:text-primary transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-primary font-medium">{title}</span>
      </nav>

      {/* Main Title Block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-accent-subtle flex items-center justify-center text-accent shrink-0 border border-accent-border/40">
            <DynamicIcon name={iconName} className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
                {title}
              </h1>
              {badge && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-accent-subtle text-accent border border-accent-border">
                  {badge}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-secondary mt-1 max-w-2xl leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {/* Local processing guarantee badge */}
        <div className="self-start sm:self-center flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border text-xs text-secondary shadow-subtle shrink-0">
          <ShieldCheck className="w-4 h-4 text-success" />
          <span>Local Device Processing</span>
        </div>
      </div>
    </div>
  );
};

