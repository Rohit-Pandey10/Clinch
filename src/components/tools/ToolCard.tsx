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
      className="group relative flex flex-col justify-between p-5 bg-surface hover:bg-surface-hover rounded-card border border-border hover:border-accent/30 hover:shadow-card transition-all duration-200"
    >
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div className="w-10 h-10 rounded-lg bg-surface-muted group-hover:bg-accent-subtle flex items-center justify-center text-secondary group-hover:text-accent transition-colors border border-border group-hover:border-accent-border/50">
            <DynamicIcon name={tool.iconName} className="w-5 h-5" />
          </div>

          <div className="flex items-center gap-1.5">
            {tool.status === 'unsupported' && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-surface-muted text-secondary border border-border">
                Notice
              </span>
            )}
            {tool.badge && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-accent-subtle text-accent border border-accent-border">
                {tool.badge}
              </span>
            )}
            <ArrowUpRight className="w-4 h-4 text-secondary/40 group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
          </div>
        </div>

        <h3 className="font-semibold text-sm text-primary group-hover:text-accent transition-colors">
          {tool.name}
        </h3>
        <p className="text-xs text-secondary mt-1 line-clamp-2 leading-relaxed">
          {tool.description}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-[11px] text-secondary">
        <span className="capitalize">{tool.category}</span>
        <span className="font-medium text-primary group-hover:text-accent flex items-center gap-0.5">
          Open tool
        </span>
      </div>
    </Link>
  );
};

