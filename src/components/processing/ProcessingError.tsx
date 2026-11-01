import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../common/Button';

interface ProcessingErrorProps {
  message: string;
  onRetry?: () => void;
  onReset: () => void;
}

export const ProcessingError: React.FC<ProcessingErrorProps> = ({
  message,
  onRetry,
  onReset,
}) => {
  return (
    <div className="bg-surface rounded-card border border-red-200 p-8 text-center max-w-md mx-auto shadow-card">
      <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="w-6 h-6" />
      </div>

      <h3 className="text-base font-semibold text-primary mb-1">
        Operation Could Not Complete
      </h3>
      <p className="text-xs text-red-600 mb-6 bg-red-50/50 p-3 rounded border border-red-100 text-left font-mono">
        {message}
      </p>

      <div className="flex items-center justify-center gap-3">
        {onRetry && (
          <Button onClick={onRetry} variant="secondary" size="md">
            Try Again
          </Button>
        )}
        <Button
          onClick={onReset}
          variant="primary"
          size="md"
          leftIcon={<RefreshCw className="w-4 h-4" />}
        >
          Select Another File
        </Button>
      </div>
    </div>
  );
};

