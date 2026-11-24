import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, History } from 'lucide-react';
import { getRecentOperations, formatRelativeTime, clearRecentOperations, RecentOperation } from '../../utils/recentHistory';
import { formatFileSize } from '../../utils/formatFileSize';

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

  const getExtension = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toUpperCase();
    return ext || 'PDF';
  };

  return (
    <div className="flex flex-col gap-gutter-lg pt-gutter-sm">
      {/* Title + Action */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface font-bold tracking-tight">
          Recent
        </h1>
        {operations.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearRecentOperations();
              loadOperations();
            }}
            className="min-h-[48px] px-gutter-xs flex items-center font-label text-label-md text-light-primary dark:text-dark-accent-text hover:underline"
          >
            Clear history
          </button>
        )}
      </div>

      {operations.length > 0 ? (
        <section aria-label="Recent operations" className="flex flex-col gap-gutter-sm">
          <p className="font-caption text-caption text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Stored only on this phone.
          </p>

          <div className="rounded-xl bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-xl border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline overflow-hidden shadow-sm">
            {operations.map((op) => {
              const ext = getExtension(op.fileName);
              return (
                <Link
                  key={op.id}
                  to={op.toolPath}
                  className="min-h-[64px] px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <span className="px-2 py-1 rounded bg-light-surface-raised dark:bg-dark-surface-raised border border-light-outline dark:border-dark-outline font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 font-medium">
                      {ext}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {op.fileName}
                      </span>
                      <span className="font-caption text-caption text-light-on-surface-variant dark:text-dark-on-surface-variant truncate flex items-center gap-1.5">
                        <span>{op.toolName}</span>
                        <span>•</span>
                        <span className="font-mono text-mono-sm">{formatFileSize(op.fileSize)}</span>
                        <span>•</span>
                        <span>{formatRelativeTime(op.timestamp)}</span>
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-light-on-surface-subtle dark:text-dark-on-surface-subtle shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="rounded-xl bg-light-surface/70 dark:bg-dark-surface/70 border border-light-outline dark:border-dark-outline p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <div className="w-16 h-16 rounded-full bg-light-surface-raised dark:bg-dark-surface-raised flex items-center justify-center text-light-on-surface-subtle dark:text-dark-on-surface-subtle">
            <History className="w-8 h-8" strokeWidth={1.75} aria-hidden="true" />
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
