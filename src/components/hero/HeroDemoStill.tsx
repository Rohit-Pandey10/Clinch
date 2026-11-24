import React from 'react';
import { FileText, ArrowRight, CheckCircle2 } from 'lucide-react';

export const HeroDemoStill: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`w-full max-w-[760px] mx-auto rounded-card bg-[var(--bg-card)] border border-[var(--border)] p-5 select-none ${className}`}
    >
      <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-control bg-[var(--cat-optimize-bg)] text-[var(--cat-optimize)] flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 stroke-[2]" />
          </div>
          <div>
            <div className="font-headline text-headline-sm text-[var(--text-1)]">
              Quarterly-Report.pdf
            </div>
            <div className="font-caption text-caption text-[var(--text-2)]">
              Standard Compression · WebAssembly
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-mono-sm text-[var(--text-2)] line-through tabular-nums">
            15.02 MB
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-3)]" />
          <span className="font-mono text-mono-sm font-semibold text-[var(--text-1)] tabular-nums">
            8.56 MB
          </span>
          <span className="px-2 py-0.5 rounded-chip bg-[var(--success-bg)] text-[var(--success-fg)] font-badge text-badge">
            -43%
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-caption text-[var(--text-2)]">
          <CheckCircle2 className="w-4 h-4 text-[var(--success-fg)]" />
          <span>Local client-side compression complete</span>
        </div>

        <div className="px-3.5 py-1.5 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] font-label text-label-md">
          Download PDF
        </div>
      </div>
    </div>
  );
};
