import React from 'react';

interface PaperForgeLogoProps {
  size?: number | string;
  className?: string;
  showShadow?: boolean;
}

/**
 * Authentic PaperForge Brand Logo
 * Replaces the generic blue outline document with a distinctive,
 * high-contrast macOS-grade squircle featuring precision layered
 * origami forge sheets in cyan, cobalt, and titanium white.
 */
export const PaperForgeLogo: React.FC<PaperForgeLogoProps> = ({
  size = 22,
  className = '',
  showShadow: _showShadow = true,
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pf-logo-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E2330" />
          <stop offset="100%" stopColor="#0E1017" />
        </linearGradient>
        <linearGradient id="pf-logo-back" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="pf-logo-front" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="pf-logo-accent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0071E3" />
          <stop offset="100%" stopColor="#004FB8" />
        </linearGradient>
      </defs>

      {/* Dark Graphite Squircle Container */}
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="7"
        fill="url(#pf-logo-bg)"
        stroke="rgba(255, 255, 255, 0.18)"
        strokeWidth="1"
      />

      {/* Back Layer: Vibrant Angled Cyan/Blue Sheet */}
      <path
        d="M12 6.5H19.5L24 11V21C24 21.8284 23.3284 22.5 22.5 22.5H12C11.1716 22.5 10.5 21.8284 10.5 21V8C10.5 7.17157 11.1716 6.5 12 6.5Z"
        fill="url(#pf-logo-back)"
        opacity="0.95"
      />
      <path d="M19.5 6.5V11H24L19.5 6.5Z" fill="#93C5FD" />

      {/* Front Layer: Crisp High-Contrast White Sheet */}
      <path
        d="M8 9.5H15.5L20 14V24C20 24.8284 19.3284 25.5 18.5 25.5H8C7.17157 25.5 6.5 24.8284 6.5 24V11C6.5 10.1716 7.17157 9.5 8 9.5Z"
        fill="url(#pf-logo-front)"
      />
      <path d="M15.5 9.5V14H20L15.5 9.5Z" fill="#CBD5E1" />

      {/* Forge Glyph: Stylized Geometric 'P' Monogram */}
      <path
        d="M9.5 14H14.2C15.3 14 16.2 14.9 16.2 16C16.2 17.1 15.3 18 14.2 18H11.5V22H9.5V14ZM11.5 16.3H13.8C14.1 16.3 14.3 16.1 14.3 15.9C14.3 15.7 14.1 15.5 13.8 15.5H11.5V16.3Z"
        fill="url(#pf-logo-accent)"
      />

      {/* Glowing Forge Spark */}
      <circle cx="17.5" cy="20.5" r="1.3" fill="#38BDF8" />
    </svg>
  );
};
