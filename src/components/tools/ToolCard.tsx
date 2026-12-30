import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ToolDefinition } from '../../types';
import { DynamicIcon } from '../common/DynamicIcon';

interface ToolCardProps {
  tool: ToolDefinition;
}

export const ToolCard: React.FC<ToolCardProps> = ({ tool }) => {
  return (
    <Link
      to={tool.path}
      className="group flex flex-col justify-between py-4 px-2 -mx-2 border-b border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]/60 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none select-none"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <DynamicIcon
            name={tool.iconName}
            className="w-4 h-4 text-[var(--text-3)] group-hover:text-[var(--accent-text)] shrink-0 mt-1 transition-colors"
            strokeWidth={1.75}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-headline font-semibold text-base text-[var(--text-1)]">
                {tool.name}
              </h3>
              {tool.status === 'unsupported' && (
                <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--bg-inset)] text-[var(--text-2)] border border-[var(--border)]">
                  Notice
                </span>
              )}
              {tool.badge && (
                <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--warning-bg)] text-[var(--warning-fg)]">
                  {tool.badge}
                </span>
              )}
            </div>
            <p className="text-caption leading-snug text-[var(--text-2)] mt-0.5">
              {tool.shortSubtitle || tool.description}
            </p>
          </div>
        </div>
        <ArrowUpRight className="w-4 h-4 text-[var(--text-3)] opacity-50 group-hover:opacity-100 group-hover:text-[var(--accent-text)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 mt-1" />
      </div>
    </Link>
  );
};
