import React, { useState, useEffect } from 'react';
import { FileText, ArrowRight, CheckCircle2 } from 'lucide-react';
import { HeroDemoStill } from './HeroDemoStill';

type DemoStep = 'approach' | 'drop' | 'click' | 'compressing' | 'result';

export const HeroDemo: React.FC = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [step, setStep] = useState<DemoStep>('approach');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let timer: NodeJS.Timeout;

    if (step === 'approach') {
      timer = setTimeout(() => setStep('drop'), 1200);
    } else if (step === 'drop') {
      timer = setTimeout(() => setStep('click'), 1000);
    } else if (step === 'click') {
      timer = setTimeout(() => {
        setStep('compressing');
        setProgress(20);
      }, 700);
    } else if (step === 'compressing') {
      const p1 = setTimeout(() => setProgress(65), 400);
      const p2 = setTimeout(() => setProgress(100), 800);
      timer = setTimeout(() => setStep('result'), 1100);
      return () => {
        clearTimeout(p1);
        clearTimeout(p2);
        clearTimeout(timer);
      };
    } else if (step === 'result') {
      timer = setTimeout(() => {
        setProgress(0);
        setStep('approach');
      }, 4200);
    }

    return () => clearTimeout(timer);
  }, [step, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <div className="hidden min-[901px]:block w-full">
        <p className="sr-only">
          Interactive demo: drop a 15 MB PDF, click Compress, and reduce it to 8.56 MB in your browser.
        </p>
        <div aria-hidden="true">
          <HeroDemoStill />
        </div>
      </div>
    );
  }

  // Cursor positions based on step
  let cursorX = 80;
  let cursorY = 20;
  let cursorClicking = false;

  if (step === 'approach') {
    cursorX = 140;
    cursorY = 50;
  } else if (step === 'drop') {
    cursorX = 380;
    cursorY = 70;
  } else if (step === 'click') {
    cursorX = 640;
    cursorY = 75;
    cursorClicking = true;
  } else if (step === 'compressing') {
    cursorX = 640;
    cursorY = 75;
  } else if (step === 'result') {
    cursorX = 660;
    cursorY = 65;
  }

  return (
    <div className="hidden min-[901px]:block w-full max-w-[760px] mx-auto select-none">
      <p className="sr-only">
        Interactive demo: drop a 15 MB PDF, click Compress, and reduce it to 8.56 MB in your browser.
      </p>

      <div
        aria-hidden="true"
        className="relative w-full rounded-card bg-[var(--bg-card)] border border-[var(--border)] p-4 sm:p-5 overflow-hidden transition-all duration-200"
      >
        {/* Animated Simulated Cursor */}
        <div
          className="absolute z-30 pointer-events-none transition-all duration-500 ease-out flex items-center gap-1.5"
          style={{
            transform: `translate3d(${cursorX}px, ${cursorY}px, 0)`,
          }}
        >
          {/* macOS Arrow Cursor SVG */}
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            className={`drop-shadow-md transition-transform duration-100 ${
              cursorClicking ? 'scale-90' : 'scale-100'
            }`}
          >
            <path
              d="M3 2L14 9.5L8.5 10.5L6 16L3 2Z"
              fill="#111114"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>

          {/* Floating file tag while dragging in approach step */}
          {step === 'approach' && (
            <div className="px-2 py-0.5 rounded bg-[var(--bg-window)] border border-[var(--border)] shadow-md text-xs font-mono text-[var(--text-1)] whitespace-nowrap flex items-center gap-1">
              <FileText className="w-3 h-3 text-[var(--cat-optimize)]" />
              <span>Report.pdf (15.02 MB)</span>
            </div>
          )}
        </div>

        {/* Dynamic Scene Content */}
        {step === 'result' ? (
          <div className="animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-control bg-[var(--cat-optimize-bg)] text-[var(--cat-optimize)] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 stroke-[2]" />
                </div>
                <div>
                  <div className="font-headline text-headline-sm text-[var(--text-1)]">
                    Quarterly-Report.pdf
                  </div>
                  <div className="font-caption text-caption text-[var(--text-2)]">
                    Standard Compression · WebAssembly
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-mono-sm text-[var(--text-2)] line-through tabular-nums">
                  15.02 MB
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--text-3)]" />
                <span className="font-mono text-mono-sm font-semibold text-[var(--text-1)] tabular-nums">
                  8.56 MB
                </span>
                <span className="px-2 py-0.5 rounded-chip bg-[var(--success-bg)] text-[var(--success-fg)] font-badge text-badge">
                  -43%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-caption text-[var(--text-2)]">
                <CheckCircle2 className="w-4 h-4 text-[var(--success-fg)]" />
                <span>Ready to download (zero uploads)</span>
              </div>

              <div
                className="px-3.5 py-1.5 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] font-label text-label-md"
              >
                Download PDF
              </div>
            </div>
          </div>
        ) : step === 'compressing' ? (
          <div className="py-3 flex flex-col gap-3 animate-in fade-in duration-150">
            <div className="flex items-center justify-between text-xs text-[var(--text-2)]">
              <span className="font-medium text-[var(--text-1)]">Compressing Quarterly-Report.pdf...</span>
              <span className="font-mono tabular-nums">{progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[var(--border)] overflow-hidden">
              <div
                className="h-full bg-[var(--primary)] rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-control flex items-center justify-center transition-all ${
                  step === 'drop'
                    ? 'bg-[var(--cat-optimize-bg)] text-[var(--cat-optimize)] ring-2 ring-[var(--accent-text)]'
                    : 'bg-[var(--cat-organize-bg)] text-[var(--cat-organize)]'
                }`}
              >
                <FileText className="w-5 h-5 stroke-[1.8]" />
              </div>
              <div>
                <div className="font-headline text-headline-sm text-[var(--text-1)]">
                  {step === 'drop' ? 'Quarterly-Report.pdf' : 'Drop a PDF to compress'}
                </div>
                <div className="font-caption text-caption text-[var(--text-2)]">
                  {step === 'drop' ? '15.02 MB · Ready to compress' : 'Runs client-side in WebAssembly'}
                </div>
              </div>
            </div>

            <div
              className={`px-4 py-2 rounded-control font-label text-label-md transition-all ${
                step === 'drop' || step === 'click'
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm'
                  : 'bg-[var(--bg-hover)] text-[var(--text-2)] border border-[var(--border)]'
              }`}
            >
              Compress PDF
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeroDemo;
