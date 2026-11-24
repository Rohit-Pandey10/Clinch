import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { getPopularTools, TOOLS_REGISTRY, ToolItem, getToolIcon } from '../../config/tools';
import { getRecentOperations } from '../../utils/recentHistory';

export const MobileHome: React.FC = () => {
  const popularTools = getPopularTools().slice(0, 6);
  const recentOps = getRecentOperations();

  // Pick recent tools from operations or fallback to top 4 popular tools
  const recentTools: ToolItem[] = recentOps.length > 0
    ? recentOps
        .map((op) => TOOLS_REGISTRY.find((t) => t.id === op.toolId || t.path === op.toolPath))
        .filter((t): t is ToolItem => !!t)
        .slice(0, 5)
    : popularTools.slice(0, 4);

  return (
    <div className="flex flex-col gap-gutter-xl pt-gutter-sm">
      {/* Hero Headline & Subtitle */}
      <div className="flex flex-col gap-gutter-sm items-start">
        <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance font-bold tracking-tight">
          Your PDFs. Your phone. Nothing uploaded.
        </h1>
        <span
          role="status"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-light-surface/90 dark:bg-dark-surface/90 border border-light-outline dark:border-dark-outline font-caption text-caption text-light-on-surface-variant dark:text-dark-on-surface-variant shadow-xs"
        >
          <ShieldCheck className="w-4 h-4 text-light-success dark:text-dark-success shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Processed locally in browser memory</span>
        </span>
      </div>

      {/* Recent Tools Horizontal Chips */}
      <section aria-label="Recent tools" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar -mx-page-margin px-page-margin py-gutter-xs">
          {recentTools.map((tool) => (
            <Link
              key={tool.id}
              to={tool.path}
              className="shrink-0 min-h-[48px] px-gutter-lg rounded-full bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md border border-light-outline dark:border-dark-outline flex items-center font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface shadow-xs active:scale-95 transition-transform"
            >
              {tool.name} PDF
            </Link>
          ))}
        </div>
      </section>

      {/* Popular 2-Column Grid (No tinted tile backgrounds, 28px Lucide outline icons) */}
      <section aria-label="Popular tools" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            Popular
          </h2>
          <Link
            to="/all-tools"
            className="min-h-[48px] px-gutter-xs flex items-center font-label text-label-md text-light-primary dark:text-dark-accent-text hover:underline"
          >
            See all tools
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-gutter-md items-stretch">
          {popularTools.map((tool) => {
            const ToolIcon = getToolIcon(tool.iconName);
            return (
              <Link
                key={tool.id}
                to={tool.path}
                className="h-full rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline p-gutter-lg flex flex-col justify-between gap-gutter-lg shadow-sm active:scale-[0.98] transition-transform duration-state-change"
              >
                <div className="flex items-start justify-between">
                  <ToolIcon
                    size={28}
                    strokeWidth={1.75}
                    className="text-light-on-surface dark:text-dark-on-surface shrink-0"
                    aria-hidden="true"
                  />
                  {tool.isExperimental && (
                    <span className="px-1.5 py-0.5 rounded bg-light-warning dark:bg-dark-warning text-light-on-warning dark:text-dark-on-warning font-badge text-badge font-semibold">
                      Beta
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {tool.name}
                  </h3>
                  <p className="font-caption text-caption text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                    {tool.mobileSubtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Privacy Trust Badge Footer */}
      <div className="flex justify-center pt-gutter-xs">
        <span
          role="status"
          className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-success-soft dark:bg-dark-success-soft text-light-on-success-soft dark:text-dark-on-success-soft border border-light-outline dark:border-dark-outline shadow-xs"
        >
          <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="font-body text-body-sm font-medium">
            100% private, files stay on your device
          </span>
        </span>
      </div>
    </div>
  );
};
