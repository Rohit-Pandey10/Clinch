import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getRecentOperations, formatRelativeTime, RecentOperation } from '../../utils/recentHistory';

export const MobileRecent: React.FC = () => {
  const [operations, setOperations] = useState<RecentOperation[]>([]);

  const loadOperations = () => {
    setOperations(getRecentOperations());
  };

  useEffect(() => {
    loadOperations();
    window.addEventListener('clinch_recent_updated', loadOperations);
    return () => window.removeEventListener('clinch_recent_updated', loadOperations);
  }, []);

  const getTileClasses = (color: RecentOperation['tileColor']) => {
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
        Recent
      </h1>

      {operations.length > 0 ? (
        <section
          aria-label="Recent operations"
          className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline overflow-hidden shadow-sm"
        >
          {operations.map((op) => (
            <Link
              key={op.id}
              to={op.toolPath}
              className="min-h-[64px] px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <div
                  className={`w-10 h-10 rounded-md ${getTileClasses(op.tileColor)} flex items-center justify-center shrink-0 shadow-xs`}
                >
                  <span className="material-symbols-outlined text-xl" aria-hidden="true">
                    {op.materialIcon}
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {op.fileName}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {op.summaryText} · {formatRelativeTime(op.timestamp)}
                  </span>
                </div>
              </div>
              <span
                className="material-symbols-outlined text-xl text-light-on-surface-subtle dark:text-dark-on-surface-subtle shrink-0"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </Link>
          ))}
        </section>
      ) : (
        <div className="rounded-xl bg-light-surface/70 dark:bg-dark-surface/70 border border-light-outline dark:border-dark-outline p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <div className="w-16 h-16 rounded-full bg-light-surface-raised dark:bg-dark-surface-raised flex items-center justify-center text-light-on-surface-subtle dark:text-dark-on-surface-subtle">
            <span className="material-symbols-outlined text-[2rem]" aria-hidden="true">
              history_toggle_off
            </span>
          </div>
          <h2 className="font-headline text-headline-md font-semibold text-light-on-surface dark:text-dark-on-surface">
            No recent operations
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
            Documents you compress, merge, or protect on this device will be listed here for quick access.
          </p>
        </div>
      )}
    </div>
  );
};
