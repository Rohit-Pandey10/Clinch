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
      className="mac-glass-window rounded-mac p-6 text-center max-w-md mx-auto shadow-2xl border border-amber-500/30 animate-in slide-in-from-top-4 duration-150 select-none"
    >
      <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-3 border border-amber-500/20">
        <Lock className="w-6 h-6 stroke-[2]" />
      </div>

      <h3 className="text-sm font-semibold text-mac-text mb-1">
        Password-Protected Document
      </h3>

      <p className="text-xs text-amber-700 dark:text-amber-300 mb-5 bg-amber-500/10 dark:bg-amber-500/20 p-3 rounded-control border border-amber-500/20 text-center font-sans font-medium leading-relaxed">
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

