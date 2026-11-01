import React, { useState } from 'react';
import { Lock, Download, KeyRound, ShieldCheck, Check } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { protectPDF } from '../services/pdf/protect';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';

export const ProtectPDF: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [lockedBytes, setLockedBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    const validation = await validatePDFFile(selected);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Invalid PDF file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setPassword('');
    setConfirmPassword('');
    setStatus('idle');
  };

  const handleProtect = async () => {
    if (!file) return;
    if (!password) {
      setErrorMessage('Please enter a password to protect the document.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter to confirm.');
      return;
    }

    setStatus('processing');
    setProgress(15);

    try {
      const result = await protectPDF(file, password, undefined, (curr, tot) => {
        setProgress(Math.round((curr / tot) * 100));
      });

      setLockedBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to encrypt document.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!lockedBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(lockedBytes, `${baseName}_protected.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setPassword('');
    setConfirmPassword('');
    setLockedBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Protect PDF"
      description="Encrypt your PDF documents with genuine ISO-standard AES-256 passwords entirely offline in your browser."
      iconName="Lock"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Encrypting document with AES-256..."
          subText="Generating cryptographic security handlers and stream cipher tables via WebAssembly."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_protected.pdf`}
          outputSize={lockedBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Protected PDF"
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
          title="Select a PDF to password protect"
          description="Drop any document here to apply standard AES-256 encryption."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-4 shadow-subtle max-w-lg mx-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-primary">
                <Lock className="w-5 h-5 text-accent" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-primary truncate">{file.name}</h4>
                <p className="text-xs text-secondary">AES-256 Standard Protection</p>
              </div>
            </div>

            <div className="pt-3 border-t border-border space-y-3">
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Set Document Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password..."
                    className="w-full bg-surface border border-border rounded-btn pl-9 pr-3 py-2 text-xs text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password to confirm..."
                    className="w-full bg-surface border border-border rounded-btn pl-9 pr-3 py-2 text-xs text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                    onKeyDown={(e) => e.key === 'Enter' && handleProtect()}
                  />
                </div>
              </div>

              <div className="bg-surface-muted p-3 rounded-card border border-border text-[11px] text-secondary space-y-1">
                <div className="flex items-center gap-1.5 font-medium text-primary">
                  <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                  Genuine AES-256 Cryptography
                </div>
                <p>
                  Enforces standard user encryption compatible with Apple Preview, Adobe Acrobat, Google Chrome, and mobile PDF readers.
                </p>
                <p className="italic text-[10px]">
                  Files never leave your machine — encryption happens 100% in-browser via WebAssembly.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={!password || !confirmPassword || password !== confirmPassword}
              onClick={handleProtect}
              leftIcon={<Lock className="w-4 h-4" />}
            >
              Protect PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
