import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto py-3 px-4 text-center text-[11px] text-mac-tertiary select-none tracking-tight">
      <div className="max-w-[1040px] mx-auto flex items-center justify-center gap-x-2 opacity-70 hover:opacity-100 transition-opacity truncate">
        <span>Hosting: Vercel Edge</span>
        <span>·</span>
        <span>Engine: pdf-lib, PDF.js, Tesseract.js</span>
        <span>·</span>
        <span>Your files are never uploaded. Processing happens on your device.</span>
      </div>
    </footer>
  );
};
