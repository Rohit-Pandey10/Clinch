import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, HardDrive, Cpu, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-mac-separator/60 mt-16 py-6 px-4 text-xs text-mac-secondary select-none">
      <div className="max-w-[1020px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="space-y-1">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-mac-text font-medium">
            <ShieldCheck className="w-4 h-4 text-success shrink-0" />
            <span>PaperForge — 100% Client-Side In-Memory PDF Processing</span>
          </div>
          <p className="text-[11px] text-mac-tertiary">
            Your files are never uploaded. Processing happens on your device.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-[11px] text-mac-tertiary">
          <span>Hosting: Netlify Edge</span>
          <span className="hidden sm:inline">•</span>
          <span>Engine: pdf-lib, PDF.js, Tesseract.js</span>
          <span className="hidden sm:inline">•</span>
          <Link to="/privacy" className="hover:text-mac-text transition-colors">Privacy</Link>
          <span className="hidden sm:inline">•</span>
          <a 
            href="https://github.com/Rohit-Pandey10/file-toolkit" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="hover:text-mac-text transition-colors flex items-center gap-1"
          >
            <span>GitHub</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </footer>
  );
};
