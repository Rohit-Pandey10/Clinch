import React, { useState } from 'react';
import { Eye, EyeOff, AlertCircle, ShieldCheck } from 'lucide-react';
import { MobileToolShell, MobileToolStatus } from '../../../components/mobile/MobileToolShell';
import { protectPDF } from '../../../services/pdf/protect';
import { getPageCount, renderPageThumbnail } from '../../../services/pdf/thumbnail';
import { downloadFile, shareOrDownloadFile } from '../../../utils/download';
import { recordRecentOperation } from '../../../utils/recentHistory';
import { formatFileSize } from '../../../utils/formatFileSize';

export const MobileProtect: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(1);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<MobileToolStatus>('empty');

  // Password fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Result & Progress
  const [progress, setProgress] = useState<number>(0);
  const [protectedBytes, setProtectedBytes] = useState<Uint8Array | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleFilesSelected = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    const selected = selectedFiles[0];
    setFile(selected);
    setStatus('selected');
    setPassword('');
    setConfirmPassword('');
    setValidationError(null);
    setErrorMessage('');
    setProtectedBytes(null);

    try {
      const buffer = await selected.arrayBuffer();
      const freshBuffer = new Uint8Array(buffer.slice(0));
      const count = await getPageCount(freshBuffer);
      setPageCount(count);

      const thumbBuffer = new Uint8Array(buffer.slice(0));
      const thumb = await renderPageThumbnail(thumbBuffer, 1, 140);
      setThumbnailUrl(thumb);
    } catch (err) {
      console.warn('Could not render thumbnail:', err);
      setPageCount(1);
    }
  };

  const handleStartProtect = async () => {
    if (!file) return;

    if (!password) {
      setValidationError('Please enter a password');
      return;
    }
    if (password.length < 4) {
      setValidationError('Password must be at least 4 characters');
      return;
    }
    if (password !== confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }

    setValidationError(null);
    setStatus('processing');
    setProgress(20);
    setErrorMessage('');

    try {
      const fileBytes = await file.arrayBuffer();
      const safeBuffer = new Uint8Array(fileBytes.slice(0));

      const encrypted = await protectPDF(
        safeBuffer,
        password,
        {
          allowPrinting: true,
          allowCopying: true,
          allowModifying: false,
        },
        (current, total) => {
          setProgress(Math.round((current / total) * 100));
        }
      );

      setProtectedBytes(encrypted);
      setStatus('success');

      // Record in recent history
      recordRecentOperation({
        toolId: 'protect-pdf',
        toolName: 'Protect',
        toolPath: '/protect-pdf',
        materialIcon: 'lock',
        tileColor: 'orange',
        fileName: file.name,
        fileSize: encrypted.byteLength,
        pageCount,
        summaryText: 'Protected · AES-256',
      });
    } catch (err: any) {
      console.error('Protection error:', err);
      setErrorMessage(
        err?.message || 'Could not encrypt this document. The file might already be encrypted.'
      );
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!protectedBytes || !file) return;
    const downloadName = file.name.replace(/\.pdf$/i, '_protected.pdf');
    downloadFile(protectedBytes, downloadName, 'application/pdf');
  };

  const handleShare = async () => {
    if (!protectedBytes || !file) return;
    const downloadName = file.name.replace(/\.pdf$/i, '_protected.pdf');
    await shareOrDownloadFile(protectedBytes, downloadName, 'application/pdf');
  };

  const handleReset = () => {
    setFile(null);
    setPassword('');
    setConfirmPassword('');
    setProtectedBytes(null);
    setStatus('empty');
  };

  const isFormValid = password.length > 0 && confirmPassword.length > 0;

  return (
    <MobileToolShell
      toolName="Protect"
      toolActionTitle="Protect PDF"
      toolIconName="protect-pdf"
      status={status}
      files={file ? [file] : []}
      onFilesSelected={handleFilesSelected}
      onFileRemoved={handleReset}
      filePages={[pageCount]}
      fileThumbnails={thumbnailUrl ? [thumbnailUrl] : []}
      progress={progress}
      processingMessage="Encrypting on your device…"
      processingDetails={file ? `${file.name} · Applying AES-256 lock` : undefined}
      successTitle="PDF protected!"
      successDetails={`Document secured with AES-256 encryption (${formatFileSize(protectedBytes?.byteLength || 0)})`}
      onDownload={handleDownload}
      onShare={handleShare}
      onReset={handleReset}
      errorMessage={errorMessage}
      onRetry={handleStartProtect}
      primaryActionDisabled={!isFormValid}
      onPrimaryAction={handleStartProtect}
      optionsSlot={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleStartProtect();
          }}
          className="rounded-xl bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-xl border border-light-outline dark:border-dark-outline p-gutter-lg flex flex-col gap-gutter-lg shadow-sm"
        >
          {/* Set Password Field */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="mobile-pdf-password"
              className="font-label text-label-md font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Set password
            </label>
            <div className="min-h-12 rounded-lg bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md flex items-center gap-gutter-sm focus-within:border-light-primary dark:focus-within:border-dark-primary">
              <input
                id="mobile-pdf-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setValidationError(null);
                }}
                placeholder="Enter password (min 4 characters)"
                className="w-full bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:ring-0 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant active:scale-95"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password Field */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="mobile-pdf-password-confirm"
              className="font-label text-label-md font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Confirm password
            </label>
            <div className="min-h-12 rounded-lg bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline px-gutter-md flex items-center gap-gutter-sm focus-within:border-light-primary dark:focus-within:border-dark-primary">
              <input
                id="mobile-pdf-password-confirm"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setValidationError(null);
                }}
                placeholder="Re-enter password"
                className="w-full bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:ring-0 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant active:scale-95"
              >
                {showConfirm ? (
                  <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Inline Validation Warning if any */}
          {validationError && (
            <p className="font-body text-body-sm text-light-danger dark:text-dark-danger flex items-center gap-gutter-xs">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{validationError}</span>
            </p>
          )}

          {/* Security Guarantee */}
          <p className="font-body text-body-sm text-light-success dark:text-dark-success flex items-center gap-gutter-xs">
            <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Encrypted with AES-256 on your device</span>
          </p>
        </form>
      }
    />
  );
};
