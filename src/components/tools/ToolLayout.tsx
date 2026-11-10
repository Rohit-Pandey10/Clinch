import React, { useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  AlertCircle, 
  RefreshCw, 
  Info, 
  ChevronDown 
} from 'lucide-react';
import { getToolByPath } from '../../data/tools';
import { Button } from '../common/Button';
import { SEO_DATA } from '../../data/seoData';
import { useWindowContext } from '../../context/WindowContext';

export interface ToolLayoutProps {
  title: string;
  description: string;
  iconName: string;
  badge?: string;
  children: React.ReactNode;
  toolbarActions?: React.ReactNode;
  error?: {
    message: string;
    onRetry?: () => void;
    onReset: () => void;
  } | null;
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

  // Register title and contextual toolbar actions with window titlebar
  useEffect(() => {
    setCustomTitle(title || null);
    return () => setCustomTitle(null);
  }, [title, setCustomTitle]);

  useEffect(() => {
    setToolbarActions(toolbarActions || null);
    return () => setToolbarActions(null);
  }, [toolbarActions, setToolbarActions]);

  const currentTool = useMemo(() => {
    return getToolByPath(location.pathname);
  }, [location.pathname]);

  return (
    <div className="w-full flex-1 flex flex-col relative">
      {/* Sliding Error Sheet from toolbar */}
      {error && (
        <div 
          role="alert"
          className="sticky top-0 left-0 right-0 z-30 flex justify-center px-4 animate-in slide-in-from-top-3 duration-200"
        >
          <div className="w-full max-w-lg bg-white/95 dark:bg-[#252528]/95 backdrop-blur-md rounded-b-[12px] p-4 border-x border-b border-danger/30 shadow-2xl flex flex-col items-center text-center gap-2.5">
            <div className="flex items-center gap-2 text-danger font-semibold text-xs sm:text-[13px]">
              <AlertCircle className="w-4 h-4 shrink-0 stroke-[2]" />
              <span>Operation Could Not Complete</span>
            </div>
            <p className="text-xs text-mac-secondary max-w-md leading-relaxed">
              {error.message}
            </p>
            <div className="flex items-center gap-2 pt-1">
              {error.onRetry && (
                <Button variant="secondary" size="sm" onClick={error.onRetry}>
                  Try Again
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={error.onReset} leftIcon={<RefreshCw className="w-3 h-3" />}>
                Select Another File
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Single column, max-width 680px, centered */}
      <div className="w-full max-w-[680px] mx-auto px-4 sm:px-6 pt-5 pb-24 sm:pb-12 flex-1 flex flex-col justify-start">
        {/* One-line description at 13px secondary under the toolbar */}
        <p className="text-[13px] text-mac-secondary mb-5 leading-normal">
          {description}
        </p>

        {/* Tool interactive content */}
        <div className="w-full">
          {children}
        </div>

        {/* Tool Guidance & Limits plain paragraph */}
        {currentTool?.guidanceParagraph && (
          <div 
            data-testid="tool-guidance-limits"
            className="mt-8 p-3.5 rounded-[10px] bg-black/[0.02] dark:bg-white/[0.02] border border-mac-separator/60 text-xs text-mac-secondary leading-relaxed"
          >
            <div className="flex items-center gap-1.5 font-semibold text-mac-text mb-1 text-[11px] uppercase tracking-wider text-mac-tertiary">
              <Info className="w-3.5 h-3.5 text-mac-accent stroke-[2]" />
              <span>Tool Guidance &amp; Limits</span>
            </div>
            <p className="text-mac-secondary">
              {currentTool.guidanceParagraph}
            </p>
          </div>
        )}

        {/* On-Page SEO: Accessible Information & FAQs for Crawlers & Users */}
        {seoInfo && (seoInfo.howToSteps || seoInfo.faqs) && (
          <section aria-label="About this tool and FAQs" className="mt-14 pt-6 border-t border-mac-separator/40">
            <details className="group rounded-[10px] border border-mac-separator/50 bg-black/[0.015] dark:bg-white/[0.015] p-3.5 text-xs text-mac-secondary transition-all">
              <summary className="cursor-pointer font-medium text-mac-text flex items-center justify-between outline-none select-none">
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-mac-accent"></span>
                  About {title} &amp; Frequently Asked Questions
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-mac-tertiary transition-transform group-open:rotate-180" />
              </summary>

              <div className="pt-4 space-y-4 text-xs leading-relaxed border-t border-mac-separator/30 mt-3">
                {seoInfo.howToSteps && (
                  <div>
                    <h2 className="text-[13px] font-semibold text-mac-text mb-2">
                      {seoInfo.howToTitle || `How to use ${title}`}
                    </h2>
                    <ol className="list-decimal list-inside space-y-1.5 text-mac-secondary">
                      {seoInfo.howToSteps.map((step, idx) => (
                        <li key={idx}>
                          <strong className="text-mac-text font-medium">{step.name}:</strong> {step.text}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {seoInfo.faqs && (
                  <div>
                    <h2 className="text-[13px] font-semibold text-mac-text mb-2">Frequently Asked Questions</h2>
                    <dl className="space-y-2.5">
                      {seoInfo.faqs.map((faq, idx) => (
                        <div key={idx}>
                          <dt className="font-semibold text-mac-text">{faq.question}</dt>
                          <dd className="text-mac-secondary mt-0.5">{faq.answer}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                <div className="pt-2 text-[11px] text-mac-tertiary flex items-center gap-1.5 border-t border-mac-separator/20">
                  <span>🔒</span>
                  <span>Zero server uploads — 100% in-browser client-side RAM execution.</span>
                </div>
              </div>
            </details>
          </section>
        )}
      </div>
    </div>
  );
};
