import React from 'react';

export interface ClinchLogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
}

/**
 * Clinch Brand Mark & Header Component
 * Precision-cut "C" mark paired with 16px semibold (-0.02em tracking) "Clinch" wordmark.
 */
export const ClinchLogo: React.FC<ClinchLogoProps> = ({
  className = '',
  showWordmark = false,
}) => {
  const icon = (
    <span
      className="w-6 h-6 rounded-control bg-light-text-1 dark:bg-dark-text-1 text-light-surface dark:text-dark-surface flex items-center justify-center shrink-0"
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
    <span className={`inline-flex items-center gap-gutter-sm select-none ${className}`}>
      {icon}
      <span className="font-headline text-headline-sm text-light-text-1 dark:text-dark-text-1">
        Clinch
      </span>
    </span>
  );
};

export const ClinchIconOnly: React.FC<{ size?: number; className?: string }> = ({
  className = '',
}) => (
  <span
    className={`w-6 h-6 rounded-control bg-light-text-1 dark:bg-dark-text-1 text-light-surface dark:text-dark-surface flex items-center justify-center shrink-0 ${className}`}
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

