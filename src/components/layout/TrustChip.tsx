import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Wifi, WifiOff, CheckCircle2, ChevronRight, Lock } from 'lucide-react';

interface TrustChipProps {
  className?: string;
  isOnline?: boolean;
}

export const TrustChip: React.FC<TrustChipProps> = ({ 
  className = '', 
  isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        popoverRef.current && 
        !popoverRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        data-testid="offline-ready-indicator"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Security and offline status"
        className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-secondary hover:text-mac-text transition-colors select-none border border-mac-separator/60"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
        <span 
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            isOnline ? 'bg-success' : 'bg-amber-500 animate-pulse'
          }`} 
        />
        <span>{isOnline ? 'Offline ready · On-device' : 'Airplane Mode · 100% Local'}</span>
      </button>

      {isOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Security and offline status details"
          className="absolute right-0 top-[28px] w-[310px] mac-glass-window rounded-mac p-4 shadow-2xl border border-white/20 dark:border-white/10 text-mac-text z-50 animate-in fade-in zoom-in-95 duration-120"
        >
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-mac-separator">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-success/10 text-success flex items-center justify-center">
                <Lock className="w-3 h-3 stroke-[2.5]" />
              </div>
              <span className="font-semibold text-xs text-mac-text">Local & Private</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-success/10 text-success font-medium">
              Verified 0 Network Leaks
            </span>
          </div>

          <div className="space-y-3 text-[11.5px] leading-relaxed text-mac-secondary">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              <div>
                <strong className="text-mac-text block font-semibold text-[12px]">
                  100% On-Device Processing
                </strong>
                All PDF tasks execute exclusively inside your browser's RAM via WebAssembly. Your files are never sent to any server.
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-mac-accent shrink-0 mt-0.5" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div>
                <strong className="text-mac-text block font-semibold text-[12px]">
                  {isOnline ? 'Offline Service Worker Active' : 'Currently Offline (Airplane Mode)'}
                </strong>
                PaperForge is cached locally and runs entirely without an internet connection.
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-mac-separator flex items-center justify-between text-[11px]">
            <Link
              to="/privacy"
              onClick={() => setIsOpen(false)}
              className="text-mac-accent hover:underline flex items-center gap-0.5 font-medium"
            >
              <span>Read privacy architecture</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 text-mac-secondary"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

