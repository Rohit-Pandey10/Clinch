import React, { useState } from 'react';
import { ScanText, Copy, Download, Check, RefreshCw } from 'lucide-react';
import { LOCAL_LIMITS } from '../config/limits';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingError } from '../components/processing/ProcessingError';
import { runOCROnPDF } from '../services/pdf/ocr';
import { downloadFile } from '../utils/download';

export const OCRPDF: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState('eng');

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Initializing OCR Engine...');
  const [errorMessage, setErrorMessage] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [copied, setCopied] = useState(false);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  const handleStartOCR = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(5);

    try {
      const result = await runOCROnPDF(file, language, (prog, text) => {
        setProgress(prog);
        setStatusText(text);
      });

      setExtractedText(result.fullText);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to perform OCR.');
      setStatus('error');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    downloadFile(blob, `${baseName}_ocr.txt`, 'text/plain');
  };

  const handleReset = () => {
    setFile(null);
    setExtractedText('');
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="OCR Scanned PDF"
      description="Extract searchable text from scanned PDFs and image-based documents locally in your browser."
      iconName="ScanText"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={statusText}
          subText="Recognizing text locally. The first run may take a few seconds while language data loads."
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleStartOCR}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <div className="space-y-3">
          <FileDropzone
            onFilesSelected={handleFileSelected}
            multiple={false}
            title="Select a scanned PDF"
            description="Drop a scanned or image-based PDF to extract text."
            acceptedSentence={`PDF up to ${LOCAL_LIMITS.ocrMaxLabelMB} MB · Local only`}
          />
          <p data-testid="ocr-engine-notice" className="font-mono text-xs text-[var(--text-3)] text-center tabular-nums">
            English OCR · downloads ~15 MB language data once for offline use
          </p>
        </div>
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-4 shadow-subtle">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-text-1">{file.name}</h3>
                <p className="text-caption text-text-2 mt-0.5">Ready for client-side OCR analysis</p>
              </div>

              <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                Change File
              </Button>
            </div>

            <div className="pt-3 border-t border-border space-y-2">
              <label className="block text-sm font-semibold text-text-1">
                Recognition Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-surface border border-border rounded-btn px-3 py-1.5 text-base text-text-1 focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <option value="eng">English (bundled offline)</option>
              </select>
              <p className="text-caption text-[var(--text-2)]">
                Runs locally in your browser. The first run downloads English language data once and caches it offline.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleStartOCR}
              leftIcon={<ScanText className="w-4 h-4" />}
            >
              Start OCR Extraction
            </Button>
          </div>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-main">OCR Extraction Successful</h3>
              <p className="text-xs text-secondary mt-0.5">
                Recognized text content has been structured below.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopy}
                leftIcon={copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              >
                {copied ? 'Copied' : 'Copy Text'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleDownloadTxt}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Download (.txt)
              </Button>
            </div>
          </div>

          <div className="bg-surface rounded-card border border-border p-5">
            <textarea
              readOnly
              value={extractedText}
              rows={16}
              className="w-full bg-surface-muted/50 border border-border rounded-btn p-4 font-mono text-xs text-main leading-relaxed resize-y focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-start">
            <Button variant="ghost" size="sm" onClick={handleReset} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
              Process Another Scanned Document
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

