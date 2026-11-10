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
        // Fallback for non-secure contexts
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
      // Fallback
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
      className="mac-glass-window rounded-mac p-6 text-center max-w-lg mx-auto shadow-2xl border border-danger/30 animate-in slide-in-from-top-4 duration-150 space-y-4"
    >
      <div className="w-10 h-10 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto mb-2">
        <AlertCircle className="w-6 h-6 stroke-[2]" />
      </div>

      <div>
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <span 
            data-testid="error-code-badge" 
            className="px-2 py-0.5 rounded-full bg-danger/15 text-danger font-mono font-semibold text-[11px] tracking-tight border border-danger/20"
          >
            {displayCode}
          </span>
        </div>
        <h3 className="text-sm font-semibold text-mac-text">
          {errorInfo.title}
        </h3>
      </div>

      {/* What happened & What to do next */}
      <div className="text-xs text-left bg-black/[0.03] dark:bg-white/[0.03] border border-mac-separator/60 rounded-control p-3.5 space-y-2 font-sans">
        <div>
          <span className="font-semibold text-mac-text block text-[11px] uppercase tracking-wider text-mac-secondary mb-0.5">
            What happened:
          </span>
          <p className="font-sans text-mac-text leading-relaxed">
            {errorInfo.whatHappened}
          </p>
        </div>

        <div className="pt-1.5 border-t border-mac-separator/40">
          <span className="font-semibold text-mac-text block text-[11px] uppercase tracking-wider text-mac-secondary mb-0.5">
            What to do next:
          </span>
          <p className="text-mac-secondary leading-relaxed">
            {errorInfo.whatToDoNext}
          </p>
        </div>
      </div>

      {/* Utility Actions: Copy Details & Report Problem */}
      <div className="flex items-center justify-center gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={handleCopyDetails}
          data-testid="copy-details-button"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-mac-separator/60 text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[11px]"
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
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-mac-separator/60 text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[11px]"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Report a problem</span>
        </button>
      </div>

      {/* Main Resolution Actions */}
      <div className="flex items-center justify-center gap-2 pt-2 border-t border-mac-separator/40">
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
            Try Again
          </Button>
        ) : null}

        <Button
          onClick={onReset}
          variant={isEncrypted ? 'secondary' : 'primary'}
          size="md"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Select Another File
        </Button>
      </div>

      {/* Sanitized Report Preview Modal */}
      {showReportModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowReportModal(false)}
        >
          <div 
            className="mac-glass-window rounded-mac p-5 max-w-md w-full shadow-2xl border border-white/20 text-left space-y-3.5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
          >
            <div className="flex items-center justify-between pb-2 border-b border-mac-separator/60">
              <h4 id="report-modal-title" className="text-xs font-semibold text-mac-text">
                Report a Problem
              </h4>
              <button 
                onClick={() => setShowReportModal(false)}
                className="w-6 h-6 rounded flex items-center justify-center text-mac-secondary hover:text-mac-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-mac-secondary leading-relaxed">
              We never collect your files or personal data. Below is the exact diagnostic information that will be prefilled:
            </p>

            <pre className="text-[11px] font-mono bg-black/5 dark:bg-black/30 p-2.5 rounded-[6px] border border-mac-separator/60 overflow-x-auto whitespace-pre-wrap text-mac-text max-h-48 leading-tight select-text">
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-mac-accent text-white font-medium text-xs hover:brightness-105 transition-all shadow-xs"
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
