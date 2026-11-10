import React, { useState, useEffect } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';
import { checkBrowserCapabilities, BrowserCapabilityReport } from '../../utils/browserCapabilities';

export const UnsupportedBrowserBanner: React.FC = () => {
  const [report, setReport] = useState<BrowserCapabilityReport | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const rep = checkBrowserCapabilities();
    // Only display banner if there is a missing feature or warning message
    if (rep.noticeMessage) {
      setReport(rep);
    }
  }, []);

  if (!report || !report.noticeMessage || dismissed) {
    return null;
  }

  const isFatal = !report.hasWebAssembly || !report.hasWebWorkers;

  return (
    <div
      role="alert"
      data-testid="browser-capability-banner"
      className={`w-full px-4 py-2 text-xs flex items-center justify-between transition-colors border-b select-none z-50 ${
        isFatal
          ? 'bg-danger/15 border-danger/30 text-danger'
          : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
      }`}
    >
      <div className="max-w-[1040px] mx-auto flex items-center gap-2.5 flex-1 pr-2">
        {isFatal ? (
          <AlertTriangle className="w-4 h-4 shrink-0 stroke-[2]" />
        ) : (
          <Info className="w-4 h-4 shrink-0 stroke-[2]" />
        )}
        <div className="leading-tight">
          <strong className="font-semibold mr-1.5">
            {isFatal ? 'Unsupported Browser Environment:' : 'Compatibility Fallback Active:'}
          </strong>
          <span>{report.noticeMessage}</span>
        </div>
      </div>

      {!isFatal && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-mac-secondary hover:text-mac-text transition-colors"
          title="Dismiss notification"
          aria-label="Dismiss notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

