import React, { useEffect } from 'react';

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  children,
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      {/* Scrim */}
      <div
        className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-sm animate-in fade-in duration-surface-enter"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet Container */}
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Bottom sheet'}
        className="relative z-10 w-full max-w-[430px] mx-auto rounded-t-2xl bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-2xl border-t border-x border-light-outline dark:border-dark-outline px-page-margin pt-gutter-md pb-[max(env(safe-area-inset-bottom,0px),20px)] shadow-2xl flex flex-col gap-gutter-lg animate-in slide-in-from-bottom duration-surface-enter max-h-[85dvh] overflow-y-auto no-scrollbar"
      >
        {/* Drag Handle */}
        <div className="flex justify-center" aria-hidden="true">
          <div className="w-10 h-1.5 rounded-full bg-light-outline-strong/40 dark:bg-dark-outline-strong/40" />
        </div>

        {/* Header */}
        {title && (
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="min-w-[48px] min-h-[48px] -mr-gutter-sm rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-raised dark:hover:bg-dark-surface-raised active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex flex-col gap-gutter-md">{children}</div>
      </section>
    </div>
  );
};
