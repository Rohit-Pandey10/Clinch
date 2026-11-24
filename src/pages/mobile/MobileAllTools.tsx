import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { TOOL_CATEGORIES, getToolsByCategory, MobileCategory, ToolItem } from '../../config/tools';

export const MobileAllTools: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<MobileCategory>('organize');
  const filteredTools = getToolsByCategory(activeCategory);

  const getTileClasses = (color: ToolItem['tileColor']) => {
    switch (color) {
      case 'red':
        return 'bg-tile-red text-tile-red-fg';
      case 'green':
        return 'bg-tile-green text-tile-green-fg';
      case 'blue':
        return 'bg-tile-blue text-tile-blue-fg';
      case 'orange':
      default:
        return 'bg-tile-orange text-tile-orange-fg';
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg pt-gutter-sm">
      {/* Title */}
      <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface font-bold tracking-tight">
        All Tools
      </h1>

      {/* Category Segmented Control */}
      <div
        role="tablist"
        aria-label="Tool categories"
        className="grid grid-cols-4 gap-1 p-1 rounded-full bg-light-surface/90 dark:bg-dark-surface/90 border border-light-outline dark:border-dark-outline shadow-xs"
      >
        {TOOL_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[40px] rounded-full font-label text-label-md transition-all duration-state-change ${
                isActive
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface active:bg-light-surface-raised dark:active:bg-dark-surface-raised'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Filtered Tool Rows */}
      <section
        role="tabpanel"
        aria-label={`${activeCategory} tools`}
        className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline overflow-hidden shadow-sm"
      >
        {filteredTools.map((tool) => (
          <Link
            key={tool.id}
            to={tool.path}
            className="min-h-[64px] px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <div
                className={`w-10 h-10 rounded-md ${getTileClasses(tool.tileColor)} flex items-center justify-center shrink-0 shadow-xs`}
              >
                <span className="material-symbols-outlined text-[1.375rem]" aria-hidden="true">
                  {tool.materialIcon}
                </span>
              </div>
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
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {tool.mobileSubtitle}
                </span>
              </div>
            </div>
            <span
              className="material-symbols-outlined text-[1.375rem] text-light-on-surface-subtle dark:text-dark-on-surface-subtle shrink-0"
              aria-hidden="true"
            >
              chevron_right
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
};
