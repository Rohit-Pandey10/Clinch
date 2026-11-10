import React from 'react';
import { AlertCircle, RefreshCw, Unlock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../common/Button';

interface ProcessingErrorProps {
  message: string;
  onRetry?: () => void;
  onReset: () => void;
  file?: File | null;
}

export const ProcessingError: React.FC<ProcessingErrorProps> = ({
  message,
  onRetry,
  onReset,
  file,
}) => {
  const navigate = useNavigate();
  const isEncrypted =
    message.toLowerCase().includes('password-protected') ||
    message.toLowerCase().includes('password protected') ||
    message.toLowerCase().includes('encrypted');

  const handleGoToUnlock = () => {
    navigate('/unlock-pdf', { state: { file, initialFiles: file ? [file] : [] } });
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="mac-glass-window rounded-mac p-6 text-center max-w-md mx-auto shadow-2xl border border-danger/30 animate-in slide-in-from-top-4 duration-150"
    >
      <div className="w-10 h-10 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto mb-3">
        <AlertCircle className="w-6 h-6 stroke-[2]" />
      </div>

      <h3 className="text-sm font-semibold text-mac-text mb-1">
        Operation Could Not Complete
      </h3>
      <p className="text-xs text-red-700 dark:text-red-300 mb-5 bg-danger/10 dark:bg-danger/20 p-3 rounded-control border border-danger/20 text-left font-sans font-normal break-words leading-relaxed">
        {message}
      </p>

      <div className="flex items-center justify-center gap-2">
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
    </div>
  );
};
