import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Minimize2 } from 'lucide-react';
import { getPopularTools, TOOLS_REGISTRY, ToolItem, getToolIcon } from '../../config/tools';
import { getRecentOperations } from '../../utils/recentHistory';

export const MobileHome: React.FC = () => {
  const popularTools = getPopularTools().slice(0, 6);
  const recentOps = getRecentOperations();

  // Rank Compress first as the featured sheet action; list the remaining 5 cleanly
  const leadTool = popularTools.find((t) => t.id === 'compress-pdf') || popularTools[0];
  const restPopular = popularTools.filter((t) => t.id !== leadTool?.id);

  const recentTools: ToolItem[] = recentOps.length > 0
    ? recentOps
        .map((op) => TOOLS_REGISTRY.find((t) => t.id === op.toolId || t.path === op.toolPath))
        .filter((t): t is ToolItem => !!t)
        .slice(0, 5)
    : popularTools.slice(0, 4);

  return (
    <div className="flex flex-col gap-7 pt-2">
      {/* Editorial Lead Headline */}
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[2rem] font-bold leading-[1.06] tracking-[-0.03em] text-[var(--text-1)]">
          Document &amp; image tools.
        </h1>
        <p className="font-body text-body-sm text-[var(--text-2)]">
          Processed locally on this device.
        </p>
      </div>

      {/* Featured Lead Action (Crop-mark sheet) */}
      {leadTool && (
        <Link
          to={leadTool.path}
          className="crop-mark-sheet paper-sheet-shadow p-5 flex items-center justify-between gap-4 active:scale-[0.99] transition-transform"
        >
          <span className="crop-marks-bottom" aria-hidden="true" />
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] flex items-center justify-center shrink-0">
              <Minimize2 className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-headline text-lg font-bold text-[var(--text-1)] leading-snug">
                {leadTool.name} PDF
              </h2>
              <p className="font-body text-caption text-[var(--text-2)] mt-0.5 leading-snug">
                {leadTool.mobileSubtitle}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-5 h-5 text-[var(--text-3)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      )}

      {/* Quick Jump Horizontal Chips */}
      <section aria-label="Recent tools" className="flex flex-col gap-2">
        <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
          Quick open
        </span>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 py-0.5">
          {recentTools.map((tool) => (
            <Link
              key={tool.id}
              to={tool.path}
              className="shrink-0 min-h-[40px] px-3.5 rounded-control bg-[var(--bg-card)] border border-[var(--border)] flex items-center font-label text-label-md text-[var(--text-1)] active:bg-[var(--bg-hover)] transition-colors"
            >
              {tool.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Remaining Popular Tools — Clean Hairline Ledger */}
      <section aria-label="Popular tools" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
            Popular tools
          </h2>
          <Link
            to="/all-tools"
            className="min-h-[36px] flex items-center font-label text-label-md text-[var(--accent-text)] hover:underline"
          >
            All {TOOLS_REGISTRY.length} tools
          </Link>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border)]">
          {restPopular.map((tool) => {
            const ToolIcon = getToolIcon(tool.iconName);
            return (
              <Link
                key={tool.id}
                to={tool.path}
                className="min-h-[60px] py-3 flex items-center justify-between gap-3 active:bg-[var(--bg-hover)]/60 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <ToolIcon
                    size={20}
                    strokeWidth={1.75}
                    className="text-[var(--text-2)] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-headline text-[0.9375rem] font-semibold text-[var(--text-1)]">
                        {tool.name}
                      </span>
                      {tool.isExperimental && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--warning-bg)] text-[var(--warning-fg)] font-mono text-xs leading-none">
                          Beta
                        </span>
                      )}
                    </div>
                    <p className="font-body text-caption text-[var(--text-2)] leading-snug">
                      {tool.mobileSubtitle}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-3)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
