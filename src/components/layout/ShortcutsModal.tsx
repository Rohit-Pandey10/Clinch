import React, { useEffect } from 'react';
import { X, Command } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
  const modKey = isMac ? '⌘' : 'Ctrl';

  const shortcuts = [
    { key: `${modKey} K`, description: 'Focus Spotlight search from anywhere' },
    { key: '↑ / ↓', description: 'Navigate through search suggestions and tools' },
    { key: '↵ Enter', description: 'Open currently highlighted search result' },
    { key: 'esc', description: 'Close search popover or active dialog sheet' },
    { key: `${modKey} [`, description: 'Navigate back to home / all tools' },
  ];

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-start justify-center pt-16 px-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md mac-glass-window rounded-mac p-5 text-mac-text shadow-2xl border border-white/20 relative"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard Shortcuts"
      >
        <div className="flex items-center justify-between pb-3 border-b border-mac-separator mb-4">
          <div className="flex items-center gap-2">
            <Command className="w-4 h-4 text-mac-accent" />
            <h3 className="text-sm font-semibold tracking-tight">Keyboard Shortcuts</h3>
          </div>
          <button
            onClick={onClose}
            className="w-6 h-6 rounded flex items-center justify-center text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            aria-label="Close shortcuts"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {shortcuts.map((item, index) => (
            <div 
              key={index} 
              className="flex items-center justify-between py-2 px-2.5 rounded-control hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-xs"
            >
              <span className="text-mac-secondary">{item.description}</span>
              <kbd className="px-2 py-0.5 rounded bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 font-mono text-[11px] font-medium text-mac-text shadow-sm">
                {item.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="mt-5 pt-3 border-t border-mac-separator text-center">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-control bg-mac-accent text-white text-xs font-medium hover:bg-mac-accent-hover transition-colors shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

