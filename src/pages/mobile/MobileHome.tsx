import React from 'react';
import { Link } from 'react-router-dom';
import { getPopularTools, TOOLS_REGISTRY, ToolItem } from '../../config/tools';
import { getRecentOperations } from '../../utils/recentHistory';

export const MobileHome: React.FC = () => {
  const popularTools = getPopularTools();
  const recentOps = getRecentOperations();

  // Pick recent tools from operations or fallback to top 4 popular tools
  const recentTools: ToolItem[] = recentOps.length > 0
    ? recentOps
        .map((op) => TOOLS_REGISTRY.find((t) => t.id === op.toolId || t.path === op.toolPath))
        .filter((t): t is ToolItem => !!t)
        .slice(0, 5)
    : popularTools.slice(0, 4);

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
    <div className="flex flex-col gap-gutter-xl pt-gutter-sm">
      {/* Large Title */}
      <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance font-bold tracking-tight">
        What do you want to do with your PDF?
      </h1>

      {/* Recent Tools Horizontal Chips */}
      <section aria-label="Recent tools" className="flex flex-col gap-gutter-sm">
        <span className="font-label text-label-md font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Recent tools
        </span>
        <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar -mx-page-margin px-page-margin py-gutter-xs">
          {recentTools.map((tool) => (
            <Link
              key={tool.id}
              to={tool.path}
              className="shrink-0 min-h-[48px] px-gutter-lg rounded-full bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md border border-light-outline dark:border-dark-outline flex items-center gap-gutter-sm shadow-sm active:scale-95 transition-transform"
            >
              <span className={`w-6 h-6 rounded-full ${getTileClasses(tool.tileColor)} flex items-center justify-center shrink-0`}>
                <span className="material-symbols-outlined text-sm" aria-hidden="true">
                  {tool.materialIcon}
                </span>
              </span>
              <span className="font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
                {tool.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Tools 2-Column Grid */}
      <section aria-label="Popular tools" className="grid grid-cols-2 gap-gutter-md items-stretch">
        {popularTools.map((tool) => (
          <Link
            key={tool.id}
            to={tool.path}
            className="h-full rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline p-gutter-lg flex flex-col justify-between gap-gutter-md shadow-sm active:scale-[0.98] transition-transform duration-state-change"
          >
            <div className={`w-11 h-11 rounded-md ${getTileClasses(tool.tileColor)} flex items-center justify-center shadow-xs`}>
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                {tool.materialIcon}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {tool.name}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                {tool.mobileSubtitle}
              </p>
            </div>
          </Link>
        ))}
      </section>

      {/* Privacy Trust Badge */}
      <div className="flex justify-center pt-gutter-xs">
        <span
          role="status"
          className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-success-soft dark:bg-dark-success-soft text-light-on-success-soft dark:text-dark-on-success-soft border border-light-outline dark:border-dark-outline shadow-xs"
        >
          <span className="material-symbols-outlined text-lg" aria-hidden="true">
            verified_user
          </span>
          <span className="font-body text-body-sm font-medium">
            100% private, files stay on your device
          </span>
        </span>
      </div>
    </div>
  );
};
