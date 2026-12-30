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
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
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
      className="crop-mark-sheet paper-sheet-shadow p-6 sm:p-7 text-center max-w-lg mx-auto space-y-4"
    >
      <span className="crop-marks-bottom" aria-hidden="true" />

      <div className="w-11 h-11 rounded-control bg-[var(--danger-bg)] text-[var(--danger-fg)] flex items-center justify-center mx-auto">
        <AlertCircle className="w-5 h-5 stroke-[2]" />
      </div>

      <div>
        <div className="flex items-center justify-center gap-2 mb-2">
          <span
            data-testid="error-code-badge"
            className="px-2 py-0.5 rounded bg-[var(--danger-bg)] text-[var(--danger-fg)] font-mono text-xs border border-[var(--danger-fg)]/25"
          >
            {displayCode}
          </span>
        </div>
        <h2 className="font-headline text-headline-md font-semibold text-[var(--text-1)]">
          {errorInfo.title}
        </h2>
      </div>

      <p className="text-body-sm text-[var(--text-2)] max-w-md mx-auto leading-relaxed">
        <span className="sr-only">What happened: </span>
        {errorInfo.whatHappened || message}
      </p>

      {errorInfo.whatToDoNext && (
        <div className="text-body-sm text-left bg-[var(--bg-window)] border border-[var(--border)] rounded-control p-3.5 space-y-1">
          <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
            What to do next
          </span>
          <p className="text-[var(--text-2)] leading-relaxed">
            {errorInfo.whatToDoNext}
          </p>
        </div>
      )}

      <details className="text-left w-full pt-2 border-t border-[var(--border-subtle)]">
        <summary className="font-mono text-xs text-[var(--text-3)] cursor-pointer hover:text-[var(--text-1)] py-1 select-none">
          Details
        </summary>
        <pre className="text-caption font-mono bg-[var(--bg-inset)] p-3 rounded-control border border-[var(--border)] overflow-x-auto whitespace-pre-wrap text-[var(--text-1)] max-h-48 leading-tight select-text mt-2">
          {diagnosticText}
        </pre>
      </details>

      <div className="flex items-center justify-center gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={handleCopyDetails}
          data-testid="copy-details-button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control border border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors font-medium text-xs"
          title="Copies sanitized diagnostic info (no file names or contents)"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--success-fg)]" />
              <span className="text-[var(--success-fg)] font-semibold">Copied</span>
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control border border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors font-medium text-xs"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Report a problem</span>
        </button>
      </div>

      <div className="flex items-center justify-center gap-2 pt-3 border-t border-[var(--border-subtle)]">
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

      {showReportModal && (
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setShowReportModal(false)}
        >
          <div
            className="crop-mark-sheet paper-sheet-shadow p-6 max-w-md w-full text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
          >
            <span className="crop-marks-bottom" aria-hidden="true" />

            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border)]">
              <h3 id="report-modal-title" className="font-headline text-base font-semibold text-[var(--text-1)]">
                Report a problem
              </h3>
              <button
                onClick={() => setShowReportModal(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-control flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-caption text-[var(--text-2)] leading-relaxed">
              We never collect your files or personal data. Below is the exact diagnostic information that will be prefilled:
            </p>

            <pre className="text-caption font-mono bg-[var(--bg-inset)] p-3 rounded-control border border-[var(--border)] overflow-x-auto whitespace-pre-wrap text-[var(--text-1)] max-h-48 leading-tight select-text">
              {diagnosticText}
            </pre>

            <div className="flex items-center justify-end gap-2 pt-1">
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
                className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-control bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-xs hover:bg-[var(--primary-hover)] transition-colors"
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
