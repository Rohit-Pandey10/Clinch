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
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[1.875rem] font-bold leading-tight tracking-[-0.025em] text-[var(--text-1)]">
          Recent
        </h1>
        {operations.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearRecentOperations();
              loadOperations();
            }}
            className="min-h-[44px] px-2 flex items-center font-label text-label-md text-[var(--accent-text)] hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {operations.length > 0 ? (
        <section aria-label="Recent operations" className="flex flex-col gap-3">
          <p className="font-mono text-xs text-[var(--text-3)]">
            Stored only on this device.
          </p>

          <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border)]">
            {operations.map((op) => {
              const ext = getExtension(op.fileName);
              return (
                <Link
                  key={op.id}
                  to={op.toolPath}
                  className="min-h-[64px] py-3 flex items-center justify-between gap-3 active:bg-[var(--bg-hover)]/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2 py-1 rounded-control bg-[var(--bg-inset)] border border-[var(--border)] font-mono text-xs text-[var(--text-2)] shrink-0 font-medium">
                      {ext}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-[0.9375rem] font-semibold text-[var(--text-1)] truncate">
                        {op.fileName}
                      </span>
                      <span className="font-caption text-caption text-[var(--text-2)] truncate flex items-center gap-1.5 tabular-nums">
                        <span>{op.toolName}</span>
                        <span>·</span>
                        <span className="font-mono text-xs">{formatFileSize(op.fileSize)}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(op.timestamp)}</span>
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-3)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="crop-mark-sheet p-7 text-center flex flex-col items-center gap-3 mt-2">
          <span className="crop-marks-bottom" aria-hidden="true" />
          <div className="w-11 h-11 rounded-control bg-[var(--bg-inset)] border border-[var(--border)] flex items-center justify-center text-[var(--text-3)]">
            <History className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="font-headline text-lg font-semibold text-[var(--text-1)]">
            No recent files yet
          </h2>
          <p className="font-body text-body-sm text-[var(--text-2)] max-w-[28ch]">
            Documents you compress, merge, or lock on this phone appear here.
          </p>
          <Link
            to="/all-tools"
            className="mt-1 h-10 px-4 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-label-lg inline-flex items-center justify-center hover:bg-[var(--primary-hover)] transition-colors"
          >
            Browse tools
          </Link>
        </div>
      )}
    </div>
  );
};
