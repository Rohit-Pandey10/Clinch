import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { TOOL_CATEGORIES, getToolsByCategory, MobileCategory, TOOLS_REGISTRY, ToolItem } from '../../config/tools';

export const MobileAllTools: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'All' },
    ...TOOL_CATEGORIES,
  ];

  const getCategoryBorderClass = (catId: MobileCategory) => {
    switch (catId) {
      case 'organize':
        return 'border-cat-organize-light dark:border-cat-organize-dark';
      case 'convert':
        return 'border-cat-convert-light dark:border-cat-convert-dark';
      case 'optimize':
        return 'border-cat-optimize-light dark:border-cat-optimize-dark';
      case 'security':
      default:
        return 'border-cat-edit-light dark:border-cat-edit-dark';
    }
  };

  const visibleGroups = activeCategory === 'all'
    ? TOOL_CATEGORIES
    : TOOL_CATEGORIES.filter((c) => c.id === activeCategory);

  return (
    <div className="flex flex-col gap-gutter-lg pt-gutter-sm">
      {/* Title */}
      <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface font-bold tracking-tight">
        All Tools
      </h1>

      {/* Category Segmented Scrollable Control */}
      <div
        role="tablist"
        aria-label="Tool categories"
        className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar -mx-page-margin px-page-margin py-1"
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
              className={`shrink-0 min-h-[40px] px-gutter-md rounded-full font-label text-label-md transition-all duration-state-change ${
                isActive
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold shadow-xs'
                  : 'bg-light-surface/90 dark:bg-dark-surface/90 border border-light-outline dark:border-dark-outline text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface active:bg-light-surface-raised dark:active:bg-dark-surface-raised'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Text-First List (No icons on rows, 3px category left accent on headers) */}
      <div className="flex flex-col gap-gutter-xl pb-24">
        {visibleGroups.map((group) => {
          const tools = getToolsByCategory(group.id);
          if (tools.length === 0) return null;

          return (
            <section key={group.id} aria-label={`${group.label} tools`} className="flex flex-col gap-gutter-sm">
              <h2 className={`border-l-[3px] ${getCategoryBorderClass(group.id)} pl-2.5 font-badge text-badge uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant font-semibold`}>
                {group.label}
              </h2>

              <div className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline overflow-hidden shadow-sm">
                {tools.map((tool: ToolItem) => (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    className="min-h-[64px] px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {tool.name}
                        </span>
                        {tool.isExperimental && (
                          <span className="px-2 py-0.5 rounded-full bg-light-warning dark:bg-dark-warning text-light-on-warning dark:text-dark-on-warning font-label text-badge font-semibold">
                            Experimental
                          </span>
                        )}
                      </div>
                      <span className="font-caption text-caption text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {tool.mobileSubtitle}
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-light-on-surface-subtle dark:text-dark-on-surface-subtle shrink-0" strokeWidth={1.75} aria-hidden="true" />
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
