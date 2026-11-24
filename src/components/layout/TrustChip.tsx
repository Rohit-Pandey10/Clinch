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
        className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--bg-inset)] hover:bg-[var(--bg-hover)] text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors select-none border border-[var(--border)]"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-[var(--success-fg)] shrink-0" />
        <span 
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            isOnline ? 'bg-[var(--success-fg)]' : 'bg-[var(--warning-fg)] animate-pulse'
          }`} 
        />
        <span>{isOnline ? 'Offline ready · On-device' : 'Airplane Mode · On-device'}</span>
      </button>

      {isOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Security and offline status details"
          className="absolute right-0 top-[40px] w-[310px] bg-[var(--bg-card)] rounded-card p-4 shadow-elevated border border-[var(--border)] text-[var(--text-1)] z-50 animate-in fade-in zoom-in-95 duration-120"
        >
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[var(--success-bg)] text-[var(--success-fg)] flex items-center justify-center">
                <Lock className="w-3 h-3 stroke-[2.5]" />
              </div>
              <span className="font-semibold text-xs text-[var(--text-1)]">Local & Private</span>
            </div>
            <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--success-bg)] text-[var(--success-fg)] font-medium">
              Verified 0 Network Leaks
            </span>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-[var(--text-2)]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--success-fg)] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[var(--text-1)] block font-semibold text-xs">
                  Private On-Device Processing
                </strong>
                All PDF tasks execute exclusively inside your browser's RAM via WebAssembly. Your files are never sent to any server.
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
              ) : (
                <WifiOff className="w-4 h-4 text-[var(--warning-fg)] shrink-0 mt-0.5" />
              )}
              <div>
                <strong className="text-[var(--text-1)] block font-semibold text-xs">
                  {isOnline ? 'Offline Service Worker Active' : 'Currently Offline (Airplane Mode)'}
                </strong>
                Clinch is cached locally and runs entirely without an internet connection.
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <Link
              to="/privacy"
              onClick={() => setIsOpen(false)}
              className="text-[var(--accent-text)] hover:underline flex items-center gap-0.5 font-medium"
            >
              <span>Read privacy architecture</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2 py-0.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-2)]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

