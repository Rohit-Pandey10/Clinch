import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, X } from 'lucide-react';
import { Button } from './Button';

export interface SuggestedToolNoticeProps {
  toolName: string;
  toolPath: string;
  message: string;
  onDismiss: () => void;
}

export const SuggestedToolNotice: React.FC<SuggestedToolNoticeProps> = ({
  toolName,
  toolPath,
  message,
  onDismiss,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-lg mx-auto bg-mac-accent/10 dark:bg-mac-accent/15 border border-mac-accent/30 rounded-mac p-4 text-left flex items-start gap-3 shadow-sm animate-in fade-in duration-200"
    >
      <div className="w-8 h-8 rounded-full bg-mac-accent/20 text-mac-accent flex items-center justify-center shrink-0 mt-0.5">
        <Info className="w-4 h-4 stroke-[2]" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-mac-text">
            Recommended Tool Available
          </h4>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss recommendation"
            className="p-1 rounded-control text-mac-tertiary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-xs text-mac-secondary mt-1 leading-relaxed">
          {message}
        </p>

        <div className="mt-3 flex items-center gap-2">
          <Link
            to={toolPath}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control text-xs font-medium bg-mac-accent text-white hover:bg-mac-accent/90 transition-colors shadow-sm"
          >
            <span>Open {toolName}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={onDismiss}
            className="px-2.5 py-1.5 rounded-control text-xs text-mac-secondary hover:text-mac-text transition-colors"
          >
            Choose another file
          </button>
        </div>
      </div>
    </div>
  );
};

