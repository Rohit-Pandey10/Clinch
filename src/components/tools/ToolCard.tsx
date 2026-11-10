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
      className="group relative flex flex-col justify-between p-5 bg-surface hover:bg-surface-muted/50 rounded-[14px] border border-border hover:border-border-strong hover:shadow-subtle transition-all duration-150 min-h-[120px] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none select-none"
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="w-9 h-9 rounded-lg bg-surface-muted group-hover:bg-primary-soft flex items-center justify-center text-primary transition-colors border border-border/70 shrink-0">
            <DynamicIcon name={tool.iconName} className="w-4 h-4" />
          </div>

          <div className="flex items-center gap-1.5">
            {tool.status === 'unsupported' && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-surface-muted text-muted border border-border">
                Notice
              </span>
            )}
            {tool.badge && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary-soft text-[#0055D4] dark:text-[#60A5FA] border border-primary/20">
                {tool.badge}
              </span>
            )}
            <ArrowUpRight className="w-4 h-4 text-text-subtle group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
          </div>
        </div>

        <h3 className="font-semibold text-[15px] text-main group-hover:text-primary transition-colors">
          {tool.name}
        </h3>
        <p className="text-[13px] text-muted mt-1 line-clamp-2 leading-relaxed">
          {tool.description}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs text-muted">
        <span className="capitalize text-[11px] text-text-subtle">{tool.category}</span>
        <span className="text-xs font-medium text-main group-hover:text-primary flex items-center gap-0.5">
          Open tool
        </span>
      </div>
    </Link>
  );
};
