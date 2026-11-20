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
  size = 20,
  className = '',
  showWordmark = false,
}) => {
  const icon = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      className="shrink-0 select-none rounded-[6px]"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="var(--btn-primary-bg, #09090B)" />
      <path
        d="M23.5 12.25A8.5 8.5 0 1 0 23.5 19.75H19.4A4.75 4.75 0 1 1 19.4 12.25H23.5Z"
        fill="var(--btn-primary-fg, #FAFAFA)"
      />
    </svg>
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
      <span className="font-semibold text-base leading-none tracking-[-0.02em] text-[var(--text-1)]">
        Clinch
      </span>
    </span>
  );
};

export const ClinchIconOnly: React.FC<{ size?: number; className?: string }> = ({
  size = 20,
  className = '',
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 32 32"
    width={size}
    height={size}
    fill="none"
    className={`shrink-0 select-none rounded-[6px] ${className}`}
    aria-hidden="true"
  >
    <rect width="32" height="32" rx="8" fill="var(--btn-primary-bg, #09090B)" />
    <path
      d="M23.5 12.25A8.5 8.5 0 1 0 23.5 19.75H19.4A4.75 4.75 0 1 1 19.4 12.25H23.5Z"
      fill="var(--btn-primary-fg, #FAFAFA)"
    />
  </svg>
);
