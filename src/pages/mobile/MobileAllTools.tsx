import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { TOOL_CATEGORIES, getToolsByCategory, MobileCategory, ToolItem } from '../../config/tools';

export const MobileAllTools: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'All' },
    ...TOOL_CATEGORIES,
  ];

  const getCategoryDotColor = (catId: MobileCategory) => {
    switch (catId) {
      case 'organize':
        return 'var(--cat-organize)';
      case 'convert':
        return 'var(--cat-convert)';
      case 'optimize':
        return 'var(--cat-optimize)';
      case 'images':
        return 'var(--cat-images)';
      case 'security':
      default:
        return 'var(--cat-edit)';
    }
  };

  const visibleGroups = activeCategory === 'all'
    ? TOOL_CATEGORIES
    : TOOL_CATEGORIES.filter((c) => c.id === activeCategory);

  return (
    <div className="flex flex-col gap-5 pt-2">
      <h1 className="font-display text-[1.875rem] font-bold leading-tight tracking-[-0.025em] text-[var(--text-1)]">
        All Tools
      </h1>

      <div
        role="tablist"
        aria-label="Tool categories"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-5 px-5 py-0.5"
      >
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(cat.id)}
              className={`shrink-0 min-h-[36px] px-2.5 rounded-control font-label text-xs transition-colors ${
                isActive
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)] font-semibold'
                  : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-2)] active:bg-[var(--bg-hover)]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-7">
        {visibleGroups.map((group) => {
          const tools = getToolsByCategory(group.id);
          if (tools.length === 0) return null;

          return (
            <section key={group.id} aria-label={`${group.label} tools`} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: getCategoryDotColor(group.id) }}
                  aria-hidden="true"
                />
                <h2 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                  {group.label}
                </h2>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border)]">
                {tools.map((tool: ToolItem) => (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    className="min-h-[60px] py-3 flex items-center justify-between gap-3 active:bg-[var(--bg-hover)]/60 transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-headline text-[0.9375rem] font-semibold text-[var(--text-1)]">
                          {tool.name}
                        </span>
                        {tool.isExperimental && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--warning-bg)] text-[var(--warning-fg)] font-mono text-xs leading-none">
                            Beta
                          </span>
                        )}
                      </div>
                      <span className="font-caption text-caption text-[var(--text-2)] leading-snug">
                        {tool.mobileSubtitle}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--text-3)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
