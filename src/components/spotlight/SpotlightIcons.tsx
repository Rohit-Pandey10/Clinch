import React from 'react';

/* Tahoe Spotlight authentic SVG Icons (matching Image 1 and Image 2) */
export const FinderIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" className="w-[34px] h-[34px] rounded-[9px] shadow-sm shrink-0">
    <defs>
      <linearGradient id="finder-bg-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4BB8FF" />
        <stop offset="100%" stopColor="#0A82FF" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="7.5" fill="url(#finder-bg-grad)" />
    <path d="M16 5c-6.07 0-11 4.93-11 11 0 3.2 1.37 6.08 3.56 8.11C10.6 25.86 13.16 27 16 27V5z" fill="#FFFFFF" fillOpacity="0.22" />
    <ellipse cx="11.5" cy="13" rx="1.6" ry="2.2" fill="#FFFFFF" />
    <ellipse cx="20.5" cy="13" rx="1.6" ry="2.2" fill="#FFFFFF" />
    <path d="M16 6v12.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M9.5 18c1.8 3 4.2 3.8 6.5 3.8s4.7-.8 6.5-3.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const WebChromeIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" className="w-[34px] h-[34px] rounded-[9px] shadow-sm shrink-0">
    <rect width="32" height="32" rx="7.5" fill="#FFFFFF" />
    <circle cx="16" cy="16" r="11" fill="#EA4335" />
    <path d="M16 5a11 11 0 0 1 9.5 5.5H16z" fill="#EA4335" />
    <path d="M25.5 10.5A11 11 0 0 1 19.5 26.5L14 17h11.5z" fill="#FBBC05" />
    <path d="M19.5 26.5A11 11 0 0 1 5 16l5.5 9.5 9 1z" fill="#34A853" />
    <circle cx="16" cy="16" r="5" fill="#FFFFFF" />
    <circle cx="16" cy="16" r="4" fill="#1A73E8" />
  </svg>
);

export const SiriOrbIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" className="w-[34px] h-[34px] rounded-[9px] shadow-sm shrink-0">
    <defs>
      <radialGradient id="siri-glow-mesh" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="30%" stopColor="#FF60D2" stopOpacity="0.9" />
        <stop offset="60%" stopColor="#7B42F6" stopOpacity="0.85" />
        <stop offset="85%" stopColor="#00D2FF" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#0B132B" />
      </radialGradient>
    </defs>
    <rect width="32" height="32" rx="7.5" fill="#111218" />
    <circle cx="16" cy="16" r="11.5" fill="url(#siri-glow-mesh)" />
    <ellipse cx="16" cy="16" rx="9" ry="4.5" fill="#FFFFFF" fillOpacity="0.35" transform="rotate(-30 16 16)" />
  </svg>
);

export const StockWaveformIcon: React.FC = () => (
  <svg viewBox="0 0 34 34" className="w-[34px] h-[34px] rounded-[8.5px] shadow-sm shrink-0 border border-white/5">
    <rect width="34" height="34" rx="8" fill="#18191E" />
    <line x1="14" y1="4" x2="14" y2="30" stroke="#00D2FF" strokeWidth="1" strokeOpacity="0.45" />
    <line x1="4" y1="17" x2="30" y2="17" stroke="#FFFFFF" strokeWidth="0.6" strokeOpacity="0.08" />
    <path
      d="M5 21h3l3.5-7 3.5 10 3-7 3.5 4 4.5-5h3"
      fill="none"
      stroke="#30D158"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PdfFormatIcon: React.FC = () => (
  <div className="w-[34px] h-[34px] rounded-[8.5px] bg-white flex flex-col items-center justify-center shadow-sm shrink-0 border border-black/10">
    <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#E02020] fill-current">
      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9.5 8.5h-2v3h-1.5V7H10c1.4 0 2.5 1.1 2.5 2.5v.5c0 1.4-1.1 2.5-2.5 2.5zm1.5-2.5c0-.6-.4-1-1-1h-1v2h1c.6 0 1-.4 1-1v0zm7 7h-1.5v-3h-2v3H13V7h1.5v3h2V7H18v10z" />
    </svg>
    <span className="text-[7.5px] font-bold tracking-tight text-[#E02020] -mt-0.5 leading-none">PDF</span>
  </div>
);

export const PdfCraftLionIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg
    viewBox="0 0 34 34"
    style={{ width: size, height: size }}
    className="rounded-[8.5px] shadow-sm shrink-0"
  >
    <defs>
      <linearGradient id="pdfcraft-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#35D2B3" />
        <stop offset="100%" stopColor="#179C8A" />
      </linearGradient>
    </defs>
    <rect width="34" height="34" rx="8" fill="url(#pdfcraft-bg)" />
    <circle cx="17" cy="17" r="11.5" fill="#FFFFFF" fillOpacity="0.95" />
    <g stroke="#1F2937" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M17 7.5c-2 1.5-4 4-4 7s2 6 4 7 4-4 4-7-2-5.5-4-7z" fill="#E5E7EB" fillOpacity="0.4" strokeWidth="0.5" />
      <path d="M12 11c-1.5 1-2.5 3-2.5 5.5s1.2 4 3 5" />
      <path d="M22 11c1.5 1 2.5 3 2.5 5.5s-1.2 4-3 5" />
      <path d="M10.5 14.5c-1 1-1.5 2.5-1.5 4" />
      <path d="M23.5 14.5c1 1 1.5 2.5 1.5 4" />
      <path d="M12.5 11.5c-0.8-1.5-0.2-3 1.2-3 1.2 0 1.6 1.2 1.6 2" fill="#E5E7EB" />
      <path d="M21.5 11.5c0.8-1.5 0.2-3-1.2-3-1.2 0-1.6 1.2-1.6 2" fill="#E5E7EB" />
      <ellipse cx="14.8" cy="15.8" rx="0.75" ry="0.9" fill="#1F2937" />
      <ellipse cx="19.2" cy="15.8" rx="0.75" ry="0.9" fill="#1F2937" />
      <path d="M13.5 14.8c0.6-0.5 1.6-0.5 2.2 0" />
      <path d="M18.3 14.8c0.6-0.5 1.6-0.5 2.2 0" />
      <path d="M16.3 17.5h1.4l-0.7 0.9z" fill="#1F2937" />
      <path d="M17 18.4v1" />
      <path d="M17 19.4c-0.7 0.5-1.4 0.3-2-0.2" />
      <path d="M17 19.4c0.7 0.5 1.4 0.3 2-0.2" />
      <path d="M13.5 18.8l-2.5-0.4" strokeWidth="0.5" />
      <path d="M13.5 19.8l-2.8 0.3" strokeWidth="0.5" />
      <path d="M20.5 18.8l2.5-0.4" strokeWidth="0.5" />
      <path d="M20.5 19.8l2.8 0.3" strokeWidth="0.5" />
      <path d="M15.5 21c0.8 0.6 2.2 0.6 3 0" />
    </g>
  </svg>
);

export const GreenDocTsIcon: React.FC = () => (
  <svg viewBox="0 0 34 34" className="w-[34px] h-[34px] shrink-0 shadow-sm">
    <defs>
      <linearGradient id="doc-green-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3CD665" />
        <stop offset="100%" stopColor="#22A145" />
      </linearGradient>
      <linearGradient id="doc-corner-fold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#D4F8DE" />
        <stop offset="100%" stopColor="#8BE3A5" />
      </linearGradient>
    </defs>
    <path
      d="M7 6a3 3 0 0 1 3-3h10l8 8v17a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V6z"
      fill="url(#doc-green-bg)"
    />
    <path
      d="M20 3v5a3 3 0 0 0 3 3h5L20 3z"
      fill="url(#doc-corner-fold)"
    />
    <text
      x="9.5"
      y="21"
      fill="#FFFFFF"
      fontSize="7.5"
      fontWeight="700"
      fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
      letterSpacing="-0.3px"
    >
      TS
    </text>
    <circle cx="24.5" cy="24.5" r="5" fill="#0A84FF" stroke="#FFFFFF" strokeWidth="1" />
    <polygon points="23.5,22.8 26.8,24.5 23.5,26.2" fill="#FFFFFF" />
  </svg>
);

export const NewsThumbnailIcon: React.FC = () => (
  <div className="relative w-[34px] h-[34px] rounded-[8px] overflow-hidden shrink-0 shadow-sm border border-white/10">
    <svg viewBox="0 0 34 34" className="w-full h-full">
      <defs>
        <linearGradient id="news-scene" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2A1B18" />
          <stop offset="40%" stopColor="#54382E" />
          <stop offset="70%" stopColor="#221B26" />
          <stop offset="100%" stopColor="#0F1016" />
        </linearGradient>
      </defs>
      <rect width="34" height="34" fill="url(#news-scene)" />
      <circle cx="10" cy="14" r="3.5" fill="#E5B299" fillOpacity="0.85" />
      <path d="M6 24c0-3 2.5-5 5.5-5s5.5 2 5.5 5z" fill="#3B4252" />
      <circle cx="23" cy="12" r="3.2" fill="#D89D82" fillOpacity="0.8" />
      <path d="M19 23c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5z" fill="#4C566A" />
      <rect x="4" y="24" width="26" height="3" rx="1" fill="#8A6552" />
      <rect x="8" y="22" width="7" height="3" rx="0.5" fill="#FFFFFF" fillOpacity="0.7" />
    </svg>
    <div className="absolute -bottom-0.5 -right-0.5 w-[14px] h-[14px] rounded-full bg-white shadow-xs p-[1px] flex items-center justify-center">
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <circle cx="16" cy="16" r="16" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="14" fill="#EA4335" />
        <path d="M16 2a14 14 0 0 1 12.1 7H16z" fill="#EA4335" />
        <path d="M28.1 9A14 14 0 0 1 20.5 29.5L13.5 17.5h14.6z" fill="#FBBC05" />
        <path d="M20.5 29.5A14 14 0 0 1 2 16l7 12 11.5 1.5z" fill="#34A853" />
        <circle cx="16" cy="16" r="6.5" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="5" fill="#1A73E8" />
      </svg>
    </div>
  </div>
);

