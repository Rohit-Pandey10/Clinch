import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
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
      {/* Back to all tools link */}
      <div className="mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-main transition-colors group focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none rounded"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to all tools</span>
        </Link>
      </div>

      {/* Main Title Block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-primary-soft flex items-center justify-center text-primary shrink-0 border border-primary/20">
            <DynamicIcon name={iconName} className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-main">
                {title}
              </h1>
              {badge && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary-soft text-primary border border-primary/20">
                  {badge}
                </span>
              )}
            </div>
            <p className="text-sm text-muted mt-1 max-w-2xl leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {/* Local processing guarantee badge */}
        <div className="self-start sm:self-center flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border text-xs text-muted shadow-subtle shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
          <span>Local Device Processing</span>
        </div>
      </div>
    </div>
  );
};
