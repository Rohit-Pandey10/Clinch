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
import { getToolByPath, TOOLS } from '../../data/tools';
import { Button } from '../common/Button';
import { SEO_DATA } from '../../data/seoData';
import { useWindowContext } from '../../context/WindowContext';
import { LOCAL_LIMITS } from '../../config/limits';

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
      'Processed locally in your browser.',
      `Supports standard PDF documents up to ${LOCAL_LIMITS.pdfWarnMB} MB.`,
      'Original formatting, vectors, and fonts are preserved.'
    ];
  }
  const sentences = paragraph.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
  if (sentences.length >= 3) {
    return [sentences[0], sentences[1], sentences.slice(2).join(' ')];
  } else if (sentences.length === 2) {
    return [
      sentences[0],
      sentences[1],
      'Processed locally in your browser.'
    ];
  } else {
    return [
      paragraph,
      `Supports standard documents up to ${LOCAL_LIMITS.pdfWarnMB} MB.`,
      'Processed locally in your browser.'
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

  const relatedTools = currentTool
    ? TOOLS.filter(tool => tool.category === currentTool.category && tool.path !== currentTool.path)
    : [];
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
      {/* Sliding Error Banner */}
      {error && (
        <div
          role="alert"
          className="sticky top-0 left-0 right-0 z-30 flex justify-center px-4"
        >
          <div className="w-full max-w-lg bg-[var(--bg-card)] rounded-b-card p-5 border-x border-b border-[var(--danger-fg)]/35 shadow-elevated flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--danger-bg)] text-[var(--danger-fg)] flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="space-y-1">
              <h2 className="font-headline text-lg font-semibold text-[var(--text-1)] leading-snug">
                Operation could not complete
              </h2>
              <p className="text-body-sm text-[var(--text-2)] max-w-md leading-relaxed">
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
              <details className="w-full text-left mt-1 pt-2 border-t border-[var(--border)]">
                <summary className="text-caption font-medium text-[var(--text-3)] cursor-pointer hover:text-[var(--text-1)] select-none">
                  Details
                </summary>
                <pre className="text-caption font-mono p-2.5 mt-1.5 rounded-control bg-[var(--bg-inset)] border border-[var(--border)] overflow-x-auto whitespace-pre-wrap text-[var(--text-1)] max-h-40 leading-tight">
                  {error.details}
                </pre>
              </details>
            )}
          </div>
        </div>
      )}

      {/* Centered Content Column */}
      <div className="w-full max-w-[760px] mx-auto px-5 sm:px-8 pt-7 pb-20 sm:pb-16 flex-1 flex flex-col justify-start">
        <Link
          to="/"
          aria-label="Back to all tools"
          className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-3)] hover:text-[var(--accent-text)] mb-5 transition-colors w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Workbench</span>
        </Link>

        <h1 className="font-display text-4xl font-bold text-[var(--text-1)] leading-[1.08] tracking-[-0.025em] mb-2.5 break-words">
          {canonicalName}
        </h1>

        <p className="font-body text-body-lg text-[var(--text-2)] leading-[1.5] max-w-[60ch] mb-7">
          {description || currentTool?.description}
        </p>

        <div className="w-full">
          {children}
        </div>

        {/* Good to know — hairline top rule, clean list */}
        <div
          data-testid="tool-guidance-limits"
          className="mt-10 pt-7 border-t border-[var(--border)]"
        >
          <h2 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-4">
            Good to know
          </h2>
          <ul className="space-y-3 text-body-sm text-[var(--text-2)] max-w-[68ch]">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5 stroke-[1.75]" />
              <span className="leading-[1.55]">{bullets[0]}</span>
            </li>
            <li className="flex items-start gap-3">
              <Info className="w-4 h-4 text-[var(--text-3)] shrink-0 mt-0.5 stroke-[1.75]" />
              <span className="leading-[1.55]">{bullets[1]}</span>
            </li>
            <li className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[var(--success-fg)] shrink-0 mt-0.5 stroke-[1.75]" />
              <span className="leading-[1.55]">{bullets[2]}</span>
            </li>
          </ul>
        </div>

        {/* FAQ — hairline-divided list (no heavy stacked boxes) */}
        {seoInfo?.faqs && seoInfo.faqs.length > 0 && (
          <section aria-label="Frequently asked questions" className="mt-10 pt-7 border-t border-[var(--border)]">
            <h2 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-3">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
              {seoInfo.faqs.map((faq, idx) => (
                <details key={idx} className="group py-4">
                  <summary className="cursor-pointer font-headline font-semibold text-base text-[var(--text-1)] flex items-center justify-between gap-4 outline-none select-none list-none">
                    <span>{faq.question}</span>
                    <ChevronDown className="w-4 h-4 text-[var(--text-3)] transition-transform duration-150 group-open:rotate-180 shrink-0" />
                  </summary>
                  <p className="mt-2.5 text-body-sm text-[var(--text-2)] leading-[1.6] max-w-[66ch]">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
        {relatedTools.length > 0 && (
          <nav aria-label="Related tools" className="mt-10 pt-7 border-t border-[var(--border)]">
            <h2 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-3">
              Related tools
            </h2>
            <ul className="flex flex-wrap gap-x-5 gap-y-3">
              {relatedTools.map(tool => (
                <li key={tool.id}>
                  <Link to={tool.path} className="text-body-sm text-[var(--accent-text)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]">
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </div>
  );
};
