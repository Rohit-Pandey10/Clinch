import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  FileText,
  AlertTriangle,
  Info,
  ChevronDown,
  Scan,
  CheckCircle2,
  ShieldCheck,
  Columns2,
  Table2,
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { LOCAL_LIMITS } from '../config/limits';
import { validatePDFFile, SuggestedTool } from '../utils/fileValidation';
import { SuggestedToolNotice } from '../components/common/SuggestedToolNotice';
import {
  convertPDFToWord,
  buildDocxFilename,
  formatPDFToWordError,
  PDFToWordResult,
} from '../services/pdf/pdfToWord';
import { downloadFile } from '../utils/download';
import { formatFileSize } from '../utils/formatFileSize';

const LARGE_FILE_THRESHOLD = LOCAL_LIMITS.pdfWarnBytes;
const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const PDFToWord: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);
  const [sizeWarning, setSizeWarning] = useState<string | null>(null);

  // Conversion options wired straight to the worker layout engine
  const [detectTables, setDetectTables] = useState(true);
  const [detectColumns, setDetectColumns] = useState(true);
  const [isLimitationsOpen, setIsLimitationsOpen] = useState(false);

  const [result, setResult] = useState<PDFToWordResult | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const handledInitialRef = useRef<unknown>(null);

  // Always terminate any in-flight Web Worker if the user navigates away
  useEffect(() => {
    return () => {
      if (cancelRef.current) {
        cancelRef.current();
        cancelRef.current = null;
      }
    };
  }, []);

  const handleFileSelected = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setSuggestedTool(null);
    setResult(null);
    setSizeWarning(null);

    if (selected.size === 0) {
      setFile(null);
      setErrorMessage('The selected PDF file is empty (0 bytes). Choose another file and try again.');
      setStatus('error');
      return;
    }

    const validation = await validatePDFFile(selected);
    if (!validation.valid) {
      if (validation.suggestedTool) {
        setSuggestedTool(validation.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      // Keep file reference when encrypted so ProcessingError can hand it to /unlock-pdf
      setFile(validation.isEncrypted ? selected : null);
      setErrorMessage(validation.error || 'Invalid PDF file.');
      setStatus('error');
      return;
    }

    if (validation.warning) {
      setSizeWarning(validation.warning);
    }

    setFile(selected);
    setStatus('idle');
    setErrorMessage('');
  }, []);

  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles.length > 0 && handledInitialRef.current !== state.initialFiles) {
      handledInitialRef.current = state.initialFiles;
      void handleFileSelected(state.initialFiles);
    }
  }, [location.state, handleFileSelected]);

  const handleConvert = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(5);
    setStatusText('Opening PDF document...');
    setErrorMessage('');

    try {
      const conversionResult = await convertPDFToWord(file, {
        detectTables,
        detectColumns,
        onProgress: (_curr, _tot, percent, text) => {
          setProgress(percent);
          setStatusText(text);
        },
        onCancel: (cancelFn) => {
          cancelRef.current = cancelFn;
        },
      });

      setResult(conversionResult);
      setStatus('success');
    } catch (err: unknown) {
      const message = formatPDFToWordError(err);
      if (/cancelled|abort/i.test(message)) {
        setStatus('idle');
        setProgress(0);
        setStatusText('');
      } else {
        setErrorMessage(message);
        setStatus('error');
      }
    } finally {
      cancelRef.current = null;
    }
  };

  const handleCancel = () => {
    if (cancelRef.current) {
      cancelRef.current();
      cancelRef.current = null;
    }
  };

  const handleDownload = () => {
    if (!result || !file) return;
    downloadFile(result.docxBlob, buildDocxFilename(file.name), DOCX_MIME);
  };

  const handleReset = () => {
    handleCancel();
    setFile(null);
    setResult(null);
    setStatus('idle');
    setProgress(0);
    setStatusText('');
    setErrorMessage('');
    setSuggestedTool(null);
    setSizeWarning(null);
  };

  const isLargeFile = Boolean(file && file.size > LARGE_FILE_THRESHOLD);
  const outputFilename = file ? buildDocxFilename(file.name) : 'document.docx';

  return (
    <ToolLayout
      title="PDF to Word"
      description="Convert PDF text, tables, columns, and figures into an editable Microsoft Word (.docx) document locally in your browser."
      iconName="FileEdit"
    >
      {/* Suggested Tool Notice if user dropped a different office format */}
      {suggestedTool && (
        <div className="mb-6">
          <SuggestedToolNotice
            toolName={suggestedTool.name}
            toolPath={suggestedTool.path}
            message={suggestedTool.message}
            onDismiss={() => setSuggestedTool(null)}
          />
        </div>
      )}

      {/* Processing State */}
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={statusText || 'Converting PDF to Word...'}
          subText="Reconstructing paragraphs, tables, and embedded images in a background worker."
          countText={file ? file.name : undefined}
          onCancel={handleCancel}
          cancelLabel="Cancel conversion"
        />
      )}

      {/* Success State */}
      {status === 'success' && result && (
        <div className="space-y-5">
          {/* Scanned or Blank PDF Notice */}
          {result.summary.isScan && (
            <div
              role="status"
              className="rounded-card bg-[var(--warning-bg)] border border-[var(--warning-fg)]/25 p-4 sm:p-5 flex items-start gap-3 text-[var(--warning-fg)]"
            >
              <Scan className="w-5 h-5 shrink-0 mt-0.5 stroke-[1.75]" />
              <div className="space-y-2 min-w-0">
                <p className="font-headline text-body-md font-semibold text-[var(--warning-fg)]">
                  {result.summary.imageCount > 0
                    ? 'Scanned PDF detected — no text layer found'
                    : 'No extractable text or images found'}
                </p>
                <p className="text-body-sm leading-relaxed">
                  {result.summary.imageCount > 0
                    ? `This file contains ${result.summary.imageCount} embedded image${result.summary.imageCount === 1 ? '' : 's'} without selectable text. Images were placed in the Word file, but run OCR first if you need editable text.`
                    : 'This PDF appears blank or contains vector outlines instead of selectable text. Try running OCR if the pages contain rendered text.'}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/ocr-pdf', { state: { initialFiles: file ? [file] : [] } })}
                  leftIcon={<Scan className="w-3.5 h-3.5" />}
                >
                  Open in OCR PDF
                </Button>
              </div>
            </div>
          )}

          <ProcessingSuccess
            filename={outputFilename}
            outputSize={result.docxBlob.size}
            onDownload={handleDownload}
            onReset={handleReset}
            downloadLabel="Download Word (.docx)"
            resetLabel="Convert another PDF"
          />

          {/* Hairline-divided reconstruction metrics */}
          <div className="bg-[var(--bg-card)] rounded-card border border-[var(--border)] px-5 py-4 max-w-md mx-auto">
            <h3 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-3">
              Reconstruction summary
            </h3>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 font-mono text-xs">
              <div>
                <dt className="text-[var(--text-3)]">Pages</dt>
                <dd className="text-lg font-semibold text-[var(--text-1)] tabular-nums mt-0.5">
                  {result.summary.pageCount}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-3)]">Words</dt>
                <dd className="text-lg font-semibold text-[var(--text-1)] tabular-nums mt-0.5">
                  {result.summary.wordCount.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-3)]">Tables</dt>
                <dd className="text-lg font-semibold text-[var(--text-1)] tabular-nums mt-0.5">
                  {result.summary.tableCount}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-3)]">Images</dt>
                <dd className="text-lg font-semibold text-[var(--text-1)] tabular-nums mt-0.5">
                  {result.summary.imageCount}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-3)]">Paragraphs</dt>
                <dd className="text-lg font-semibold text-[var(--text-1)] tabular-nums mt-0.5">
                  {result.summary.paragraphCount}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-3)]">Duration</dt>
                <dd className="text-lg font-semibold text-[var(--text-1)] tabular-nums mt-0.5">
                  {(result.summary.durationMs / 1000).toFixed(1)}s
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          file={file}
          toolName="PDF to Word"
          onRetry={file ? handleConvert : undefined}
          onReset={handleReset}
        />
      )}

      {/* Idle Dropzone */}
      {status === 'idle' && !file && (
        <div className="space-y-6">
          <FileDropzone
            onFilesSelected={handleFileSelected}
            multiple={false}
            title="Select a PDF to convert"
            accept=".pdf,application/pdf"
            acceptedSentence={`PDF up to ${LOCAL_LIMITS.pdfWarnMB} MB · Local only`}
          />

          <div className="flex items-start gap-3 px-1 text-body-sm text-[var(--text-2)] leading-relaxed">
            <Info className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5 stroke-[1.75]" />
            <p>
              <strong className="font-semibold text-[var(--text-1)]">Editable reflowable output.</strong>{' '}
              Headings, multi-column text, lists, links, and tables are rebuilt using standard Word
              styles so you can edit smoothly in Word, Pages, Google Docs, or LibreOffice.
            </p>
          </div>

          <div className="border-t border-[var(--border)] pt-2">
            <button
              type="button"
              onClick={() => setIsLimitationsOpen((prev) => !prev)}
              aria-expanded={isLimitationsOpen}
              className="w-full py-3 flex items-center justify-between text-left text-body-sm font-medium text-[var(--text-1)] hover:text-[var(--accent-text)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--success-fg)] stroke-[1.75]" />
                Supported features and limitations
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--text-3)] transition-transform duration-150 ${
                  isLimitationsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isLimitationsOpen && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 pb-4 text-body-sm text-[var(--text-2)]">
                <div className="space-y-2">
                  <h3 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--success-fg)] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[2]" />
                    Supported
                  </h3>
                  <ul className="space-y-1.5 leading-relaxed">
                    <li>Headings (H1–H3) scaled from body typography</li>
                    <li>Two-column reading order without line interleaving</li>
                    <li>Aligned grids rebuilt as editable Word tables</li>
                    <li>Bulleted and numbered lists with clean indentation</li>
                    <li>Bold, italic, monospace, and clickable web links</li>
                    <li>Embedded PNG and JPEG figures placed on their page</li>
                    <li>Line-wrap de-hyphenation and page breaks</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--warning-fg)] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 stroke-[2]" />
                    Limitations
                  </h3>
                  <ul className="space-y-1.5 leading-relaxed">
                    <li>Scanned image PDFs need OCR first to extract text</li>
                    <li>Layered magazine graphics or overlapping cutouts</li>
                    <li>Complex mathematical equations and LaTeX symbols</li>
                    <li>Interactive fillable AcroForm fields</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* File Selected — Pre-conversion Sheet */}
      {status === 'idle' && file && (
        <div className="space-y-5">
          {(isLargeFile || sizeWarning) && (
            <div
              role="status"
              className="p-4 rounded-card bg-[var(--warning-bg)] border border-[var(--warning-fg)]/25 text-[var(--warning-fg)] text-body-sm flex items-start gap-3"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 stroke-[2]" />
              <span>
                <strong>Large file ({formatFileSize(file.size)}).</strong>{' '}
                {sizeWarning ||
                  'Conversion runs off the main thread in a Web Worker and can be cancelled at any time.'}
              </span>
            </div>
          )}

          <div className="crop-mark-sheet paper-sheet-shadow p-6 sm:p-7 space-y-6">
            <span className="crop-marks-bottom" aria-hidden="true" />

            {/* File header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-control bg-[var(--cat-convert-bg)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--cat-convert)] shrink-0">
                  <FileText className="w-5 h-5 stroke-[1.75]" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-headline text-headline-sm font-semibold text-[var(--text-1)] truncate" title={file.name}>
                    {file.name}
                  </h2>
                  <p className="font-mono text-xs text-[var(--text-3)] mt-0.5 tabular-nums">
                    {formatFileSize(file.size)} · Output: {outputFilename}
                  </p>
                </div>
              </div>

              <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                Change file
              </Button>
            </div>

            {/* Layout Reconstruction Options */}
            <fieldset className="space-y-3">
              <legend className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] mb-1">
                Layout options
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-start gap-3 p-3.5 rounded-control bg-[var(--bg-window)] border border-[var(--border)] cursor-pointer hover:bg-[var(--bg-hover)] transition-colors has-[:checked]:border-[var(--primary)] has-[:checked]:bg-[var(--accent-tint)]">
                  <input
                    type="checkbox"
                    checked={detectColumns}
                    onChange={(e) => setDetectColumns(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--border-strong)] accent-[var(--primary)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  />
                  <div className="min-w-0">
                    <span className="text-body-sm font-semibold text-[var(--text-1)] flex items-center gap-1.5">
                      <Columns2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                      Multi-column reading flow
                    </span>
                    <span className="block text-caption text-[var(--text-2)] mt-0.5 leading-snug">
                      Reads left column before right on academic and newsletter pages.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-control bg-[var(--bg-window)] border border-[var(--border)] cursor-pointer hover:bg-[var(--bg-hover)] transition-colors has-[:checked]:border-[var(--primary)] has-[:checked]:bg-[var(--accent-tint)]">
                  <input
                    type="checkbox"
                    checked={detectTables}
                    onChange={(e) => setDetectTables(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--border-strong)] accent-[var(--primary)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  />
                  <div className="min-w-0">
                    <span className="text-body-sm font-semibold text-[var(--text-1)] flex items-center gap-1.5">
                      <Table2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                      Table &amp; grid detection
                    </span>
                    <span className="block text-caption text-[var(--text-2)] mt-0.5 leading-snug">
                      Groups aligned columns into editable Word tables with header rows.
                    </span>
                  </div>
                </label>
              </div>
            </fieldset>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <Button variant="ghost" size="md" onClick={handleReset}>
                Remove
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={handleConvert}
                leftIcon={<FileText className="w-4 h-4" />}
              >
                Convert to Word (.docx)
              </Button>
            </div>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
