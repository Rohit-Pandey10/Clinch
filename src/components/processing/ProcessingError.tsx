import React, { useState } from 'react';
import { 
  AlertCircle, 
  RefreshCw, 
  Unlock, 
  ArrowRight, 
  Copy, 
  Check, 
  ExternalLink,
  X,
  HelpCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../common/Button';
import { 
  categorizeError, 
  formatDiagnosticDetails, 
  generateGitHubIssueUrl 
} from '../../utils/friendlyErrors';

interface ProcessingErrorProps {
  message: string;
  onRetry?: () => void;
  onReset: () => void;
  file?: File | null;
  toolName?: string;
  errorCode?: string;
}

export const ProcessingError: React.FC<ProcessingErrorProps> = ({
  message,
  onRetry,
  onReset,
  file,
  toolName = 'PDF Tool',
  errorCode,
}) => {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const errorInfo = categorizeError(message, toolName, file?.size);
  const displayCode = errorCode || errorInfo.code;
  const isEncrypted = displayCode === 'ERR_PASSWORD_PROTECTED';

  const diagnosticText = formatDiagnosticDetails(
    { ...errorInfo, code: displayCode },
    toolName
  );

  const handleCopyDetails = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(diagnosticText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = diagnosticText;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleGoToUnlock = () => {
    navigate('/unlock-pdf', { state: { file, initialFiles: file ? [file] : [] } });
  };

  const gitHubUrl = generateGitHubIssueUrl(
    { ...errorInfo, code: displayCode },
    toolName
  );

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-card bg-[var(--bg-card)] p-6 text-center max-w-lg mx-auto shadow-sm border border-[var(--border)] animate-in slide-in-from-top-4 duration-150 space-y-4"
    >
      <div className="w-14 h-14 rounded-full bg-[var(--danger-bg)] text-[var(--danger-fg)] flex items-center justify-center mx-auto mb-2">
        <AlertCircle className="w-7 h-7 stroke-[2]" />
      </div>

      <div>
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <span 
            data-testid="error-code-badge" 
            className="px-2.5 py-0.5 rounded-chip bg-[var(--danger-bg)] text-[var(--danger-fg)] font-mono text-mono-sm border border-[var(--danger-fg)]/30"
          >
            {displayCode}
          </span>
        </div>
        {/* Title: 17px / 600 (Section 4.E) */}
        <h2 className="text-[1.0625rem] font-semibold text-text-1">
          {errorInfo.title}
        </h2>
      </div>

      {/* One sentence description / What happened (Section 4.E) */}
      <p className="text-base font-sans text-text-2 max-w-md mx-auto leading-relaxed">
        <span className="sr-only">What happened: </span>
        {errorInfo.whatHappened || message}
      </p>

      {/* What to do next paragraph */}
      {errorInfo.whatToDoNext && (
        <div className="text-sm text-left bg-bg-inset border border-border rounded-control p-3.5 space-y-1">
          <span className="font-semibold text-text-1 block text-xs text-text-2 mb-0.5">
            What to do next:
          </span>
          <p className="text-text-2 leading-relaxed">
            {errorInfo.whatToDoNext}
          </p>
        </div>
      )}

      {/* Details Disclosure (Section 4.E: content may use mono 13px) */}
      <details className="text-left w-full pt-1 border-t border-border">
        <summary className="text-caption font-medium text-text-3 cursor-pointer hover:text-text-1 py-1 select-none">
          Details
        </summary>
        <pre className="text-caption font-mono bg-bg-inset p-3 rounded-control border border-border overflow-x-auto whitespace-pre-wrap text-text-1 max-h-48 leading-tight select-text mt-1.5">
          {diagnosticText}
        </pre>
      </details>

      {/* Utility Actions: Copy Details & Report Problem */}
      <div className="flex items-center justify-center gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={handleCopyDetails}
          data-testid="copy-details-button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-border text-text-2 hover:text-text-1 hover:bg-bg-inset transition-colors font-medium text-xs"
          title="Copies sanitized diagnostic info (no file names or contents)"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-success" />
              <span className="text-success font-semibold">Copied details!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy details</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowReportModal(true)}
          data-testid="report-problem-button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-border text-text-2 hover:text-text-1 hover:bg-bg-inset transition-colors font-medium text-xs"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Report a problem</span>
        </button>
      </div>

      {/* Main Resolution Actions (Section 4.E: "Try again" / "Choose another file") */}
      <div className="flex items-center justify-center gap-2 pt-2 border-t border-border">
        {isEncrypted ? (
          <Button
            onClick={handleGoToUnlock}
            variant="primary"
            size="md"
            leftIcon={<Unlock className="w-3.5 h-3.5" />}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Unlock PDF
          </Button>
        ) : onRetry ? (
          <Button onClick={onRetry} variant="secondary" size="md">
            Try again
          </Button>
        ) : null}

        <Button
          onClick={onReset}
          variant={isEncrypted ? 'secondary' : 'primary'}
          size="md"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Choose another file
        </Button>
      </div>

      {/* Sanitized Report Preview Modal */}
      {showReportModal && (
        <div 
          className="fixed inset-0 z-50 bg-[var(--bg-canvas)]/80 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowReportModal(false)}
        >
          <div 
            className="rounded-card bg-[var(--bg-card)] p-5 max-w-md w-full shadow-elevated border border-[var(--border)] text-left space-y-3.5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
          >
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 id="report-modal-title" className="text-sm font-semibold text-text-1">
                Report a Problem
              </h3>
              <button 
                onClick={() => setShowReportModal(false)}
                className="w-6 h-6 rounded flex items-center justify-center text-text-2 hover:text-text-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-caption text-text-2 leading-relaxed">
              We never collect your files or personal data. Below is the exact diagnostic information that will be prefilled:
            </p>

            <pre className="text-caption font-mono bg-bg-inset p-2.5 rounded-[6px] border border-border overflow-x-auto whitespace-pre-wrap text-text-1 max-h-48 leading-tight select-text">
              {diagnosticText}
            </pre>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={() => setShowReportModal(false)}
              >
                Cancel
              </Button>
              <a
                href={gitHubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShowReportModal(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-accent text-white font-medium text-xs hover:brightness-105 transition-all shadow-xs"
              >
                <span>Open GitHub Issue</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
