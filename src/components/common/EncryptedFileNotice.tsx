import React from 'react';
import { Lock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './Button';

interface EncryptedFileNoticeProps {
  file: File;
  onReset?: () => void;
}

export const EncryptedFileNotice: React.FC<EncryptedFileNoticeProps> = ({ file, onReset }) => {
  const navigate = useNavigate();

  const handleGoToUnlock = () => {
    navigate('/unlock-pdf', { state: { file, initialFiles: [file] } });
  };

  return (
    <div
      role="alert"
      className="bg-[var(--bg-card)] rounded-card p-6 text-center max-w-md mx-auto shadow-elevated border border-[var(--warning-fg)] animate-in slide-in-from-top-4 duration-150 select-none"
    >
      <div className="w-12 h-12 rounded-full bg-[var(--warning-bg)] text-[var(--warning-fg)] flex items-center justify-center mx-auto mb-3 border border-[var(--warning-fg)]">
        <Lock className="w-6 h-6 stroke-[2]" />
      </div>

      <h3 className="text-sm font-semibold text-[var(--text-1)] mb-1">
        Password-Protected Document
      </h3>

      <p className="text-xs text-[var(--warning-fg)] mb-5 bg-[var(--warning-bg)] p-3 rounded-control border border-[var(--warning-fg)] text-center font-sans font-medium leading-relaxed">
        This PDF is password-protected. Unlock it first
      </p>

      <div className="flex items-center justify-center gap-2">
        <Button
          onClick={handleGoToUnlock}
          variant="primary"
          size="md"
          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
        >
          Go to Unlock PDF
        </Button>
        {onReset && (
          <Button onClick={onReset} variant="secondary" size="md">
            Select Another File
          </Button>
        )}
      </div>
    </div>
  );
};

