import React from 'react';

export interface ClinchLogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
}

/**
 * Clinch Brand Mark & Header Component
 * Precision-cut "C" stamp paired with Space Grotesk "Clinch" wordmark.
 */
export const ClinchLogo: React.FC<ClinchLogoProps> = ({
  className = '',
  showWordmark = false,
}) => {
  const icon = (
    <span
      className="w-6 h-6 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      >
        <path d="M17.5 8.5a6.5 6.5 0 1 0 0 7" />
      </svg>
    </span>
  );

  if (!showWordmark) {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        {icon}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      {icon}
      <span className="font-headline text-[1.0625rem] font-bold tracking-[-0.03em] text-[var(--text-1)] leading-none">
        Clinch
      </span>
    </span>
  );
};

export const ClinchIconOnly: React.FC<{ size?: number; className?: string }> = ({
  className = '',
}) => (
  <span
    className={`w-6 h-6 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] flex items-center justify-center shrink-0 ${className}`}
    aria-hidden="true"
  >
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    >
      <path d="M17.5 8.5a6.5 6.5 0 1 0 0 7" />
    </svg>
  </span>
);
