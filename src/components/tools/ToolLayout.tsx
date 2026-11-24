import React, { useEffect, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { 
  AlertCircle, 
  RefreshCw, 
  Info, 
  ChevronDown,
  ChevronLeft,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { getToolByPath } from '../../data/tools';
import { Button } from '../common/Button';
import { SEO_DATA } from '../../data/seoData';
import { useWindowContext } from '../../context/WindowContext';

export interface ToolLayoutProps {
  title: string;
  description: string;
  iconName?: string;
  badge?: string;
  children: React.ReactNode;
  toolbarActions?: React.ReactNode;
  error?: {
    message: string;
    details?: string;
    onRetry?: () => void;
    onReset: () => void;
  } | null;
}

function getGoodToKnowBullets(paragraph?: string): [string, string, string] {
  if (!paragraph) {
    return [
      'Executes locally inside your browser memory with zero cloud uploads.',
      'Supports standard PDF documents up to 150 MB.',
      'All original document formatting, vector paths, and fonts are preserved.'
    ];
  }
  const sentences = paragraph.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
  if (sentences.length >= 3) {
    return [sentences[0], sentences[1], sentences.slice(2).join(' ')];
  } else if (sentences.length === 2) {
    return [
      sentences[0],
      sentences[1],
      'Processed client-side in browser RAM — zero server uploads.'
    ];
  } else {
    return [
      paragraph,
      'Supports standard documents up to 150 MB directly in your browser.',
      'Processed client-side in browser RAM — zero server uploads.'
    ];
  }
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({
  title,
  description,
  children,
  toolbarActions,
  error,
}) => {
  const location = useLocation();
  const { setToolbarActions, setCustomTitle } = useWindowContext();
  const seoInfo = SEO_DATA[location.pathname];

  const currentTool = useMemo(() => {
    return getToolByPath(location.pathname);
  }, [location.pathname]);

  // The in-content h1 and window title bar must match the sidebar name exactly
  const canonicalName = currentTool?.name || title;

  useEffect(() => {
    setCustomTitle(canonicalName || null);
    return () => setCustomTitle(null);
  }, [canonicalName, setCustomTitle]);

  useEffect(() => {
    setToolbarActions(toolbarActions || null);
    return () => setToolbarActions(null);
  }, [toolbarActions, setToolbarActions]);

  const bullets = useMemo(() => {
    return getGoodToKnowBullets(currentTool?.guidanceParagraph);
  }, [currentTool?.guidanceParagraph]);

  return (
    <div className="w-full flex-1 flex flex-col relative">
      {/* Sliding Error Sheet from toolbar (Section 4.E) */}
      {error && (
        <div 
          role="alert"
          className="sticky top-0 left-0 right-0 z-30 flex justify-center px-4 animate-in slide-in-from-top-3 duration-200"
        >
          <div className="w-full max-w-lg bg-bg-card/95 backdrop-blur-md rounded-b-mac p-5 border-x border-b border-danger/30 shadow-2xl flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 rounded-full bg-danger/10 text-danger flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="space-y-1">
              <h2 className="text-[1.0625rem] font-semibold text-text-1 leading-snug">
                Operation could not complete
              </h2>
              <p className="text-base text-text-2 max-w-md leading-relaxed">
                {error.message}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              {error.onRetry && (
                <Button variant="secondary" size="md" onClick={error.onRetry}>
                  Try again
                </Button>
              )}
              <Button variant="primary" size="md" onClick={error.onReset} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
                Choose another file
              </Button>
            </div>
            {error.details && (
              <details className="w-full text-left mt-1 pt-2 border-t border-border">
                <summary className="text-caption font-medium text-text-3 cursor-pointer hover:text-text-1 select-none">
                  Details
                </summary>
                <pre className="text-caption font-mono p-2.5 mt-1.5 rounded-[6px] bg-inset border border-border overflow-x-auto whitespace-pre-wrap text-text-1 max-h-40 leading-tight">
                  {error.details}
                </pre>
              </details>
            )}
          </div>
        </div>
      )}

      {/* Content Column: max 720px centred */}
      <div className="w-full max-w-[720px] mx-auto px-4 sm:px-6 pt-6 pb-20 sm:pb-14 flex-1 flex flex-col justify-start">
        {/* Navigation: Back link */}
        <Link 
          to="/" 
          aria-label="Back to all tools"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-3)] hover:text-[var(--text-1)] mb-4 transition-colors w-fit focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] rounded"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to all tools</span>
        </Link>

        {/* Order: 1. h1 (tool name, identical to sidebar name) */}
        <h1 className="text-[1.5rem] sm:text-[1.75rem] font-bold text-[var(--text-1)] leading-[1.15] tracking-[-0.02em] mb-2 break-words">
          {canonicalName}
        </h1>

        {/* Order: 2. Lead / description sentence */}
        <p className="text-sm sm:text-base text-[var(--text-2)] leading-[1.5] max-w-[62ch] mb-6 font-normal">
          {description || currentTool?.description}
        </p>

        {/* Order: 3. Tool interactive content (Dropzone in empty state, or options/processing/result) */}
        <div className="w-full">
          {children}
        </div>

        {/* Order: 4. Good to know (3 short bullets, sentence case heading, no paragraph) */}
        <div 
          data-testid="tool-guidance-limits"
          className="mt-8 pt-6 border-t border-[var(--border-subtle)]"
        >
          <h2 className="text-base font-semibold text-[var(--text-1)] mb-3">
            Good to know
          </h2>
          <ul className="space-y-2.5 text-sm text-[var(--text-2)]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5 stroke-[2]" />
              <span className="leading-[1.55]">{bullets[0]}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5 stroke-[2]" />
              <span className="leading-[1.55]">{bullets[1]}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--success-fg)] shrink-0 mt-0.5 stroke-[2]" />
              <span className="leading-[1.55]">{bullets[2]}</span>
            </li>
          </ul>
        </div>

        {/* Order: 5. FAQ (native <details>) */}
        {seoInfo?.faqs && seoInfo.faqs.length > 0 && (
          <section aria-label="Frequently asked questions" className="mt-8 pt-6 border-t border-[var(--border-subtle)]">
            <h2 className="text-base font-semibold text-[var(--text-1)] mb-3">
              Frequently asked questions
            </h2>
            <div className="space-y-2.5">
              {seoInfo.faqs.map((faq, idx) => (
                <details 
                  key={idx} 
                  className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-all"
                >
                  <summary className="cursor-pointer font-medium text-sm text-[var(--text-1)] flex items-center justify-between outline-none select-none">
                    <span className="pr-4">{faq.question}</span>
                    <ChevronDown className="w-4 h-4 text-[var(--text-3)] transition-transform duration-150 group-open:rotate-180 shrink-0" />
                  </summary>
                  <p className="mt-2.5 text-sm text-[var(--text-2)] leading-[1.55] max-w-[68ch]">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
