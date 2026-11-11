import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Unlock, Lock, Download, KeyRound } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { unlockPasswordProtectedPDF } from '../services/pdf/protect';
import { downloadFile } from '../utils/download';

export const UnlockPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (location.state) {
      const stateFile = (location.state as any).file || (location.state as any).initialFiles?.[0];
      if (stateFile) {
        setFile(stateFile);
        setPassword('');
      }
    }
  }, [location.state]);

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [unlockedBytes, setUnlockedBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
    setPassword('');
  };

  const handleUnlock = async () => {
    if (!file) return;
    if (!password) {
      setErrorMessage('Please enter the document password.');
      return;
    }

    setStatus('processing');
    setProgress(15);

    try {
      const result = await unlockPasswordProtectedPDF(file, password, (curr, tot) => {
        setProgress(Math.round((curr / tot) * 100));
      });

      if (!result.success || !result.unlockedPdfBytes) {
        throw new Error(result.error || 'Incorrect password.');
      }

      setUnlockedBytes(result.unlockedPdfBytes);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to decrypt document.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!unlockedBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(unlockedBytes, `${baseName}_unlocked.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setPassword('');
    setUnlockedBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Unlock PDF"
      description="Remove password encryption and usage restrictions from authorized documents directly in your browser."
      iconName="Unlock"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Decrypting PDF cipher streams..."
          subText="Validating password hash and reconstructing unencrypted document structures."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_unlocked.pdf`}
          outputSize={unlockedBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Decrypted PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={() => setStatus('idle')}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select an encrypted PDF to unlock"
          description="Drop your password-protected PDF here."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-4 shadow-subtle max-w-lg mx-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-main">
                <Lock className="w-5 h-5 text-accent" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-main truncate">{file.name}</h4>
                <p className="text-xs text-secondary">Authorized decryption</p>
              </div>
            </div>

            <div className="pt-3 border-t border-border">
              <label className="block text-xs font-semibold text-main mb-1.5">
                Document Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter the document password..."
                  className="w-full bg-surface border border-border rounded-btn pl-9 pr-3 py-2 text-base text-text-1 focus:outline-none focus:ring-1 focus:ring-accent"
                  onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                />
              </div>
              <span className="text-caption text-text-2 mt-1 block">
                PaperForge decrypts files locally and never transmits passwords or document contents over the internet.
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={!password}
              onClick={handleUnlock}
              leftIcon={<Unlock className="w-4 h-4" />}
            >
              Decrypt & Remove Password
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

