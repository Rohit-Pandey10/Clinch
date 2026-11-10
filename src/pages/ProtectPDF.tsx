import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Lock, KeyRound, ShieldCheck, Check, Eye, EyeOff, Printer, Copy, FileEdit } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { protectPDF } from '../services/pdf/protect';
import { validatePDFFile } from '../utils/fileValidation';
import { readFileBytes, getIsolatedPdfBytes } from '../utils/readFile';
import { pdfjsLib } from '../services/pdf/pdfjsConfig';
import { downloadFile } from '../utils/download';

function getPasswordStrength(pw: string): {
  score: 0 | 1 | 2 | 3;
  label: string;
  colorClass: string;
  hint: string;
} {
  if (!pw) {
    return { score: 0, label: '', colorClass: '', hint: '' };
  }

  const hasLength = pw.length >= 8;
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasSpecial = /[^A-Za-z0-9]/.test(pw);

  const varietyCount = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;

  if (pw.length < 6) {
    return {
      score: 1,
      label: 'Weak',
      colorClass: 'bg-red-500 text-red-500',
      hint: 'Too short (minimum 6 characters recommended).'
    };
  }

  if (hasLength && varietyCount >= 3) {
    return {
      score: 3,
      label: 'Strong',
      colorClass: 'bg-green-600 text-green-600',
      hint: 'Strong password.'
    };
  }

  if (pw.length >= 6 && varietyCount >= 2) {
    return {
      score: 2,
      label: 'Medium',
      colorClass: 'bg-amber-500 text-amber-500',
      hint: 'Add numbers or special characters to strengthen.'
    };
  }

  return {
    score: 1,
    label: 'Weak',
    colorClass: 'bg-red-500 text-red-500',
    hint: 'Combine letters, numbers, and symbols.'
  };
}

export const ProtectPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Permission controls (ISO 32000 /P bitmask flags)
  const [blockPrinting, setBlockPrinting] = useState(false);
  const [blockCopying, setBlockCopying] = useState(false);
  const [blockModifying, setBlockModifying] = useState(false);

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [lockedBytes, setLockedBytes] = useState<Uint8Array | null>(null);

  const strength = getPasswordStrength(password);
  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    const validation = await validatePDFFile(selected);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Invalid PDF file.');
      setStatus('error');
      return;
    }

    // Probe if document is already password protected
    try {
      const testBytes = await readFileBytes(selected);
      const probeBytes = await getIsolatedPdfBytes(testBytes);
      const doc = await pdfjsLib.getDocument({ data: probeBytes }).promise;
      await doc.destroy();
    } catch (err: any) {
      if (err?.name === 'PasswordException' || err?.message?.toLowerCase().includes('password')) {
        setErrorMessage('This document is already password protected. Unlock it first before applying new encryption.');
        setStatus('error');
        return;
      }
    }

    setFile(selected);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setBlockPrinting(false);
    setBlockCopying(false);
    setBlockModifying(false);
    setStatus('idle');
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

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

    const currentPassword = password;
    setStatus('processing');
    setProgress(15);

    try {
      const result = await protectPDF(
        file,
        currentPassword,
        {
          allowPrinting: !blockPrinting,
          allowCopying: !blockCopying,
          allowModifying: !blockModifying,
        },
        (curr, tot) => {
          setProgress(Math.round((curr / tot) * 100));
        }
      );

      // Wipe password memory state immediately after processing
      setPassword('');
      setConfirmPassword('');
      setLockedBytes(result);
      setStatus('success');
    } catch (err: any) {
      // Wipe password memory state immediately on error
      setPassword('');
      setConfirmPassword('');
      setErrorMessage(err.message || 'Failed to encrypt document.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!lockedBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(lockedBytes, `${baseName}-protected.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setBlockPrinting(false);
    setBlockCopying(false);
    setBlockModifying(false);
    setLockedBytes(null);
    setStatus('idle');
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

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
          subText="Generating cryptographic security handlers and stream cipher tables in a background thread."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}-protected.pdf`}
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
        <div className="space-y-4">
          <div data-testid="qpdf-engine-notice" className="p-3 rounded-[8px] bg-mac-accent/5 border border-mac-accent/20 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-mac-secondary">
            <div className="flex items-center gap-2 font-medium text-mac-text">
              <span>🔒 QPDF WebAssembly Engine</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">~1.8 MB WASM</span>
            </div>
            <span className="text-[11px] text-mac-tertiary">Cryptographic operations execute in local WebAssembly memory</span>
          </div>

          <FileDropzone
            onFilesSelected={handleFileSelected}
            multiple={false}
            title="Select a PDF to password protect"
            description="Drop any document here to apply standard AES-256 encryption."
          />
        </div>
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-5 shadow-subtle max-w-lg mx-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-main">
                <Lock className="w-5 h-5 text-accent" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-main truncate">{file.name}</h4>
                <p className="text-xs text-secondary">AES-256 Standard Protection</p>
              </div>
            </div>

            <div className="pt-3 border-t border-border space-y-4">
              {/* Password Field */}
              <div>
                <label className="block text-xs font-semibold text-main mb-1.5">
                  Set Document Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password..."
                    className="w-full bg-surface border border-border rounded-btn pl-9 pr-10 py-2 text-xs text-main focus:outline-none focus:ring-1 focus:ring-accent"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-main transition-colors focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {password.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-secondary font-normal">Password Strength:</span>
                      <span className={`font-medium ${strength.colorClass.split(' ')[1]}`}>
                        {strength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 h-1.5 w-full bg-surface-muted rounded-full overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          strength.score >= 1 ? strength.colorClass.split(' ')[0] : 'bg-transparent'
                        }`}
                      />
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          strength.score >= 2 ? strength.colorClass.split(' ')[0] : 'bg-transparent'
                        }`}
                      />
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          strength.score >= 3 ? strength.colorClass.split(' ')[0] : 'bg-transparent'
                        }`}
                      />
                    </div>
                    <p className="text-[10px] text-secondary">{strength.hint}</p>
                  </div>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <label className="block text-xs font-semibold text-main mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password to confirm..."
                    className="w-full bg-surface border border-border rounded-btn pl-9 pr-10 py-2 text-xs text-main focus:outline-none focus:ring-1 focus:ring-accent"
                    onKeyDown={(e) => e.key === 'Enter' && handleProtect()}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-main transition-colors focus:outline-none"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {passwordsMatch && (
                  <p className="mt-1.5 text-[11px] text-green-600 dark:text-green-400 flex items-center gap-1 font-medium">
                    <Check className="w-3.5 h-3.5" /> Passwords match
                  </p>
                )}
                {passwordsMismatch && (
                  <p className="mt-1.5 text-[11px] text-red-500 font-medium">
                    Passwords do not match
                  </p>
                )}
              </div>

              {/* Optional Permissions Checkboxes */}
              <div className="pt-3 border-t border-border space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-main">Document Permissions</span>
                  <span className="text-[10px] text-secondary">Optional restrictions</span>
                </div>
                <p className="text-[11px] text-secondary">
                  Optionally restrict user actions enforced directly via standard PDF encryption flags (/P bitmask).
                </p>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-main">
                    <input
                      type="checkbox"
                      checked={blockPrinting}
                      onChange={(e) => setBlockPrinting(e.target.checked)}
                      className="rounded border-border text-accent focus:ring-accent w-4 h-4"
                    />
                    <Printer className="w-3.5 h-3.5 text-secondary" />
                    <span>Block Printing</span>
                    <span className="text-[10px] text-secondary">(prevents printing document)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-main">
                    <input
                      type="checkbox"
                      checked={blockCopying}
                      onChange={(e) => setBlockCopying(e.target.checked)}
                      className="rounded border-border text-accent focus:ring-accent w-4 h-4"
                    />
                    <Copy className="w-3.5 h-3.5 text-secondary" />
                    <span>Block Copying</span>
                    <span className="text-[10px] text-secondary">(prevents text/image extraction)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-main">
                    <input
                      type="checkbox"
                      checked={blockModifying}
                      onChange={(e) => setBlockModifying(e.target.checked)}
                      className="rounded border-border text-accent focus:ring-accent w-4 h-4"
                    />
                    <FileEdit className="w-3.5 h-3.5 text-secondary" />
                    <span>Block Editing</span>
                    <span className="text-[10px] text-secondary">(prevents modifying page contents)</span>
                  </label>
                </div>
              </div>

              {/* Privacy and Security Notice */}
              <div className="bg-surface-muted p-3 rounded-card border border-border text-[11px] text-secondary space-y-1">
                <div className="flex items-center gap-1.5 font-medium text-main">
                  <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                  Genuine AES-256 ISO 32000 Cryptography
                </div>
                <p>
                  Standard password protection compatible with Adobe Acrobat, Apple Preview, Google Chrome, and mobile PDF readers.
                </p>
                <p className="italic text-[10px]">
                  Processed 100% locally in your browser. Passwords are never sent across the network and are cleared from memory immediately.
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
