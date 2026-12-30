import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { LOCAL_LIMITS } from '../config/limits';
import { FileType2, FileText, AlertTriangle, Info } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { LegacyOfficeNotice } from '../components/common/LegacyOfficeNotice';
import { SuggestedToolNotice } from '../components/common/SuggestedToolNotice';
import {
  convertWordToPDF,
  isDocmFilename,
  WordConversionSummary,
  WordMarginPreset,
  WordPaperSize,
  WordValidationError,
} from '../services/pdf/word';
import { validateDocxFile, SuggestedTool } from '../utils/fileValidation';
import { downloadFile, shareOrDownloadFile, isShareSupported } from '../utils/download';
import { formatFileSize } from '../utils/formatFileSize';

type Status = 'idle' | 'processing' | 'success' | 'error' | 'legacy';

const NON_RETRYABLE_CODES = new Set([
  'LEGACY_DOC',
  'MACRO_ENABLED',
  'ENCRYPTED_DOCX',
  'EMPTY_FILE',
  'INVALID_ZIP',
  'WRONG_OFFICE_FORMAT',
  'MISSING_XML',
  'EMPTY_DOCUMENT',
]);

const PAPER_SIZE_OPTIONS: { value: WordPaperSize; label: string }[] = [
  { value: 'auto', label: 'Original' },
  { value: 'A4', label: 'A4' },
  { value: 'Letter', label: 'Letter' },
];

const MARGIN_OPTIONS: { value: WordMarginPreset; label: string }[] = [
  { value: 'auto', label: 'Original' },
  { value: 'normal', label: 'Normal' },
  { value: 'narrow', label: 'Narrow' },
  { value: 'wide', label: 'Wide' },
];

export const WordToPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Parsing DOCX and formatting pages…');
  const [errorMessage, setErrorMessage] = useState('');
  const [errorRetryable, setErrorRetryable] = useState(true);
  const [legacyFileName, setLegacyFileName] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [summary, setSummary] = useState<WordConversionSummary | null>(null);
  const [paperSize, setPaperSize] = useState<WordPaperSize>('auto');
  const [margins, setMargins] = useState<WordMarginPreset>('auto');

  const cancelFnRef = useRef<(() => void) | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      cancelFnRef.current?.();
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleFileSelected = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setSuggestedTool(null);
    setPdfBytes(null);
    setSummary(null);
    setErrorMessage('');
    setErrorRetryable(true);

    // Explicit guidance for macro-enabled .docm files
    if (isDocmFilename(selected.name)) {
      setFile(null);
      setErrorRetryable(false);
      setErrorMessage(
        'Macro-enabled Word files (.docm) are not supported. Open the document in Word, choose Save As, select Word Document (.docx) without macros, then add it here.'
      );
      setStatus('error');
      return;
    }

    const val = await validateDocxFile(selected);
    if (!isMountedRef.current) return;

    if (!val.valid) {
      if (val.isLegacy) {
        setLegacyFileName(selected.name);
        setStatus('legacy');
        setFile(null);
        return;
      }
      if (val.suggestedTool) {
        setSuggestedTool(val.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      setFile(null);
      setErrorRetryable(false);
      setErrorMessage(val.error || 'Please select a valid .docx file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setStatus('idle');
    setLegacyFileName('');
  }, []);

  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles.length > 0) {
      void handleFileSelected(state.initialFiles);
    }
  }, [location.state, handleFileSelected]);

  const handleCancel = useCallback(() => {
    cancelFnRef.current?.();
    abortControllerRef.current?.abort();
    cancelFnRef.current = null;
    abortControllerRef.current = null;
    setProgress(0);
    setStatusText('Parsing DOCX and formatting pages…');
    setStatus('idle');
  }, []);

  const handleConvert = async () => {
    if (!file) return;

    cancelFnRef.current?.();
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setStatus('processing');
    setProgress(5);
    setStatusText('Validating Word document format…');
    setErrorMessage('');
    setErrorRetryable(true);
    setSummary(null);
    setPdfBytes(null);

    try {
      const result = await convertWordToPDF(file, {
        paperSize,
        margins,
        signal: controller.signal,
        onCancel: (cancelFn) => {
          cancelFnRef.current = cancelFn;
        },
        onProgress: (percent, text) => {
          if (!isMountedRef.current || controller.signal.aborted) return;
          setProgress(percent);
          if (text) setStatusText(text);
        },
      });

      if (!isMountedRef.current || controller.signal.aborted) return;
      setPdfBytes(result.pdfBytes);
      setSummary(result.summary);
      setStatus('success');
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      if (err instanceof WordValidationError && err.code === 'CANCELLED') {
        setStatus('idle');
        setProgress(0);
        return;
      }
      if (controller.signal.aborted) {
        setStatus('idle');
        setProgress(0);
        return;
      }
      if (err instanceof WordValidationError && err.code === 'LEGACY_DOC') {
        setLegacyFileName(file.name);
        setFile(null);
        setStatus('legacy');
        return;
      }
      const isNonRetryable = err instanceof WordValidationError && NON_RETRYABLE_CODES.has(err.code);
      setErrorRetryable(!isNonRetryable);
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to convert Word document to PDF.'
      );
      setStatus('error');
    } finally {
      cancelFnRef.current = null;
      abortControllerRef.current = null;
    }
  };

  const outputFilename = file
    ? `${file.name.replace(/\.(docx|docm)$/i, '')}.pdf`
    : 'document.pdf';

  const handleDownload = () => {
    if (!pdfBytes) return;
    downloadFile(pdfBytes, outputFilename);
  };

  const handleShare = () => {
    if (!pdfBytes) return;
    void shareOrDownloadFile(pdfBytes, outputFilename);
  };

  const handleReset = () => {
    cancelFnRef.current?.();
    abortControllerRef.current?.abort();
    cancelFnRef.current = null;
    abortControllerRef.current = null;
    setFile(null);
    setPdfBytes(null);
    setSummary(null);
    setStatus('idle');
    setProgress(0);
    setStatusText('Parsing DOCX and formatting pages…');
    setErrorMessage('');
    setErrorRetryable(true);
    setLegacyFileName('');
    setSuggestedTool(null);
  };

  const warningNotes =
    summary && summary.warnings.length > 0 ? summary.warnings.join(' ') : undefined;

  return (
    <ToolLayout
      title="Word to PDF"
      description="Convert Microsoft Word (.docx) documents into paginated, print-ready PDF files directly in your browser."
      iconName="FileType2"
    >
      {/* Legacy .doc Detected Notice */}
      {status === 'legacy' && (
        <LegacyOfficeNotice
          fileName={legacyFileName}
          format="doc"
          onReset={handleReset}
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={statusText}
          subText="Unpacking XML layout, embedding fonts, and typesetting vector PDF pages locally."
          onCancel={handleCancel}
        />
      )}

      {status === 'success' && (
        <div className="space-y-4">
          <ProcessingSuccess
            filename={outputFilename}
            outputSize={pdfBytes?.byteLength}
            reductionNotes={warningNotes}
            onDownload={handleDownload}
            onShare={isShareSupported() ? handleShare : undefined}
            onReset={handleReset}
            downloadLabel="Download Converted PDF"
          />

          {summary && (
            <div className="max-w-md mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-xs text-[var(--text-3)] tabular-nums">
              <span>{summary.pageCount} {summary.pageCount === 1 ? 'page' : 'pages'}</span>
              <span>{summary.wordCount.toLocaleString()} {summary.wordCount === 1 ? 'word' : 'words'}</span>
              {summary.tableCount > 0 && (
                <span>{summary.tableCount} {summary.tableCount === 1 ? 'table' : 'tables'}</span>
              )}
              {summary.imageCount > 0 && (
                <span>{summary.imageCount} {summary.imageCount === 1 ? 'image' : 'images'}</span>
              )}
            </div>
          )}
        </div>
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          file={file}
          toolName="Word to PDF"
          onRetry={file && errorRetryable ? handleConvert : undefined}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <div className="space-y-4">
          {/* Data-light engine size notice */}
          <div
            data-testid="office-engine-notice"
            className="px-3.5 py-2.5 rounded-card bg-[var(--accent-tint)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-[var(--text-2)]"
          >
            <div className="flex items-center gap-2 font-medium text-[var(--text-1)]">
              <FileText className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0 stroke-[1.8]" />
              <span>Local Office Engine</span>
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] tabular-nums">
                ~1.5 MB
              </span>
            </div>
            <span className="text-xs text-[var(--text-3)]">
              Typesets documents locally in browser memory with zero uploads
            </span>
          </div>

          {suggestedTool && (
            <SuggestedToolNotice
              toolName={suggestedTool.name}
              toolPath={suggestedTool.path}
              message={suggestedTool.message}
              onDismiss={() => setSuggestedTool(null)}
            />
          )}

          <FileDropzone
            onFilesSelected={handleFileSelected}
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple={false}
            title="Drop a .docx file here"
            description="Drop a .docx file to convert locally in your browser."
          />
        </div>
      )}

      {status === 'idle' && file && (
        <div className="space-y-5">
          <div className="crop-mark-sheet paper-sheet-shadow p-5 sm:p-6 space-y-5">
            <span className="crop-marks-bottom" aria-hidden="true" />

            {/* Selected file summary */}
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-control bg-[var(--bg-inset)] border border-[var(--border)] flex items-center justify-center text-[var(--accent-text)] shrink-0">
                  <FileText className="w-4 h-4 stroke-[1.8]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--text-1)] truncate" title={file.name}>
                    {file.name}
                  </h3>
                  <p className="font-mono text-xs text-[var(--text-3)] tabular-nums mt-0.5">
                    {formatFileSize(file.size)} · Ready to typeset
                  </p>
                </div>
              </div>

              <Button variant="ghost" size="sm" onClick={handleReset} className="shrink-0">
                Change file
              </Button>
            </div>

            {/* Layout options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <fieldset className="space-y-2 min-w-0">
                <legend className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                  Page size
                </legend>
                <div className="mac-segmented-container p-1 grid grid-cols-3 gap-1">
                  {PAPER_SIZE_OPTIONS.map((opt) => {
                    const active = paperSize === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPaperSize(opt.value)}
                        aria-pressed={active}
                        className={`h-8 rounded-[5px] text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                          active ? 'mac-segmented-tab-active' : 'mac-segmented-tab-inactive'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="space-y-2 min-w-0">
                <legend className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                  Margins
                </legend>
                <div className="mac-segmented-container p-1 grid grid-cols-4 gap-1">
                  {MARGIN_OPTIONS.map((opt) => {
                    const active = margins === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setMargins(opt.value)}
                        aria-pressed={active}
                        className={`h-8 rounded-[5px] text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                          active ? 'mac-segmented-tab-active' : 'mac-segmented-tab-inactive'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {file.size > LOCAL_LIMITS.docxWarnBytes && (
              <div className="p-3 rounded-control bg-[var(--warning-bg)] border border-[var(--warning-fg)]/25 flex items-start gap-2.5 text-xs text-[var(--warning-fg)] leading-relaxed">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Large document detected. Conversion may take extra time and browser memory while embedded images are processed.</span>
              </div>
            )}

            <div className="p-3.5 bg-[var(--bg-inset)] rounded-control border border-[var(--border-subtle)] flex items-start gap-2.5 text-xs text-[var(--text-2)] leading-relaxed">
              <Info className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[var(--text-1)] font-medium">Local vector typesetting:</strong>{' '}
                Preserves headings, paragraphs, tables, lists, images, headers, and footers with embedded metric-compatible fonts. Proprietary WordArt, VBA macros, and complex floating shapes are omitted.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleConvert}
              leftIcon={<FileType2 className="w-4 h-4" />}
            >
              Generate PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
