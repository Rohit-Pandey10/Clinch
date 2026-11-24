import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  FileText,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronRight,
  Scan,
  CheckCircle2,
  Table,
  Columns,
  Image,
  ArrowRight,
  ShieldCheck,
  FileCheck,
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { SqueezeProgress } from '../components/processing/SqueezeProgress';
import { validatePDFFile, SuggestedTool } from '../utils/fileValidation';
import { SuggestedToolNotice } from '../components/common/SuggestedToolNotice';
import { convertPDFToWord, PDFToWordResult } from '../services/pdf/pdfToWord';
import { downloadFile } from '../utils/download';
import { formatFileSize } from '../utils/formatFileSize';

export const PDFToWord: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);

  // Conversion options
  const [detectTables, setDetectTables] = useState(true);
  const [detectColumns, setDetectColumns] = useState(true);
  const [isLimitationsOpen, setIsLimitationsOpen] = useState(false);

  // Result
  const [result, setResult] = useState<PDFToWordResult | null>(null);

  // Cancel handle
  const cancelRef = useRef<(() => void) | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setSuggestedTool(null);
    setResult(null);

    const validation = await validatePDFFile(selected);
    if (!validation.valid) {
      if (validation.suggestedTool) {
        setSuggestedTool(validation.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      setErrorMessage(validation.error || 'Invalid PDF file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setStatus('idle');
    setErrorMessage('');
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

  const handleConvert = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(5);
    setStatusText('Initializing PDF text engine...');

    try {
      const conversionResult = await convertPDFToWord(file, {
        detectTables,
        detectColumns,
        onProgress: (_curr, _tot, percent, status) => {
          setProgress(percent);
          setStatusText(status);
        },
        onCancel: (cancelFn) => {
          cancelRef.current = cancelFn;
        },
      });

      setResult(conversionResult);
      setStatus('success');
    } catch (err: any) {
      if (err.message?.includes('cancelled')) {
        setStatus('idle');
      } else {
        setErrorMessage(err.message || 'Failed to extract text and build DOCX document.');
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
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(
      result.docxBlob,
      `${baseName}.docx`,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setStatus('idle');
    setErrorMessage('');
    setSuggestedTool(null);
  };

  const is50MBPlus = file && file.size > 50 * 1024 * 1024;

  return (
    <ToolLayout
      title="PDF to Word"
      description="Convert PDF text, tables, columns, and figures into an editable Microsoft Word (.docx) document 100% in your browser."
      iconName="FileEdit"
    >
      {/* Suggested Tool Notice if user picked wrong format */}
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
        <div className="space-y-4">
          <SqueezeProgress
            progress={progress}
            fileName={file?.name}
            originalSize={file?.size}
            statusText={statusText}
            onCancel={handleCancel}
          />
        </div>
      )}

      {/* Success State */}
      {status === 'success' && result && (
        <div className="space-y-6">
          {/* Scan Notice if PDF had zero text layer */}
          {result.summary.isScan && (
            <div className="p-4 rounded-mac bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm flex items-start gap-3 shadow-sm">
              <Scan className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p className="font-semibold text-amber-200">
                  Scanned Document Detected (No Text Layer)
                </p>
                <p className="text-xs text-amber-300/90 leading-relaxed">
                  This PDF contains scanned images or photos with no extractable computer text. While
                  embedded images have been placed in the Word document, characters cannot be edited
                  directly. Would you like to run optical character recognition (OCR) first?
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/ocr-pdf', { state: { initialFiles: file ? [file] : [] } })}
                  leftIcon={<Scan className="w-3.5 h-3.5" />}
                  className="mt-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-500/40"
                >
                  Open in OCR Tool
                </Button>
              </div>
            </div>
          )}

          <ProcessingSuccess
            filename={`${file?.name.replace(/\.pdf$/i, '')}.docx`}
            outputSize={result.docxBlob.size}
            onDownload={handleDownload}
            onReset={handleReset}
            downloadLabel="Download Word (.docx) Document"
          />

          {/* Conversion Metrics Summary */}
          <div className="bg-[var(--bg-card)] rounded-card p-5 border border-[var(--border)] space-y-3">
            <h4 className="text-xs font-semibold text-text-3 capitalize tracking-normal">
              Document Reconstruction Summary
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-[var(--bg-inset)] rounded-lg p-3 border border-[var(--border)]">
                <p className="text-xl font-bold text-text-1 tabular-nums">{result.summary.pageCount}</p>
                <p className="text-caption text-text-2 mt-0.5">Pages Processed</p>
              </div>
              <div className="bg-[var(--bg-inset)] rounded-lg p-3 border border-[var(--border)]">
                <p className="text-xl font-bold text-text-1 tabular-nums">{result.summary.wordCount.toLocaleString()}</p>
                <p className="text-caption text-text-2 mt-0.5">Words Extracted</p>
              </div>
              <div className="bg-[var(--bg-inset)] rounded-lg p-3 border border-[var(--border)]">
                <p className="text-xl font-bold text-text-1 tabular-nums">{result.summary.tableCount}</p>
                <p className="text-caption text-text-2 mt-0.5">Tables Formatted</p>
              </div>
              <div className="bg-[var(--bg-inset)] rounded-lg p-3 border border-[var(--border)]">
                <p className="text-xl font-bold text-text-1 tabular-nums">
                  {(result.summary.durationMs / 1000).toFixed(1)}s
                </p>
                <p className="text-caption text-text-2 mt-0.5">Processing Time</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleConvert}
          onReset={handleReset}
        />
      )}

      {/* Idle Dropzone */}
      {status === 'idle' && !file && (
        <div className="space-y-6">
          <FileDropzone
            onFilesSelected={handleFileSelected}
            multiple={false}
            title="Drop PDF file here to convert"
            description="or choose a PDF from your computer"
            accept=".pdf"
          />

          {/* Plain Statement of Flowing Document */}
          <div className="bg-[var(--bg-card)] rounded-card p-4 border border-[var(--border)] flex items-start gap-3 text-xs text-[var(--text-2)] leading-relaxed">
            <Info className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[var(--text-1)] block mb-0.5">
                Flowing, Editable Document Notice:
              </strong>
              Clinch reconstructs clean, flowing Microsoft Word (.docx) documents with headings,
              multi-column reading flow, and editable tables. The output is optimized for editing in Word,
              Pages, or Google Docs, rather than creating an uneditable pixel-exact drawing.
            </div>
          </div>

          {/* Collapsible Supported & Not Supported */}
          <div className="bg-[var(--bg-card)] rounded-card border border-[var(--border)] overflow-hidden">
            <button
              type="button"
              onClick={() => setIsLimitationsOpen(!isLimitationsOpen)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left text-xs font-semibold text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--success-fg)]" />
                Supported features & limitations
              </span>
              {isLimitationsOpen ? (
                <ChevronDown className="w-4 h-4 text-[var(--text-2)]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[var(--text-2)]" />
              )}
            </button>

            {isLimitationsOpen && (
              <div className="px-5 pb-5 pt-1 text-xs text-[var(--text-2)] space-y-4 border-t border-[var(--border)] animate-in fade-in duration-150">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-2">
                    <h5 className="font-semibold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Supported Features
                    </h5>
                    <ul className="list-disc list-inside space-y-1 text-mac-secondary pl-1">
                      <li>Headings (H1, H2, H3) based on relative font scale</li>
                      <li>Two-column & multi-column reading flow (no line interleaving)</li>
                      <li>Grid-aligned tables converted to editable Word tables</li>
                      <li>Bulleted lists and numbered procedural steps</li>
                      <li>Bold, italic, and monospace font formatting</li>
                      <li>Embedded raster images and figures (PNG/JPEG)</li>
                      <li>Clickable hyperlinks (web URLs)</li>
                      <li>Clean page breaks preserving continuous document flow</li>
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h5 className="font-semibold text-amber-400 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> Current Limitations
                    </h5>
                    <ul className="list-disc list-inside space-y-1 text-mac-secondary pl-1">
                      <li>Pure scanned documents require OCR first to extract text</li>
                      <li>Complex magazine layered artwork with overlapping cutouts</li>
                      <li>Mathematical equations in LaTeX formulas</li>
                      <li>Fillable interactive AcroForm widgets</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Selected File Pre-conversion Settings */}
      {status === 'idle' && file && (
        <div className="space-y-6">
          {/* 50MB Size Warning */}
          {is50MBPlus && (
            <div className="p-4 rounded-mac bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Large File Notice ({formatFileSize(file.size)}):</strong> Documents over
                50MB require more browser memory. Conversion will process off the main thread in a
                Web Worker and can be cancelled at any time.
              </span>
            </div>
          )}

          {/* File Card */}
          <div className="bg-[var(--bg-card)] rounded-card p-6 border border-[var(--border)] space-y-5 shadow-elevated">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--cat-convert-bg)] border border-[var(--border)] flex items-center justify-center text-[var(--cat-convert)]">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-1)]">{file.name}</h3>
                  <p className="text-xs text-[var(--text-2)] mt-0.5">
                    {formatFileSize(file.size)} • Ready for client-side Word compilation
                  </p>
                </div>
              </div>

              <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                Change File
              </Button>
            </div>

            {/* Layout Options */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-[var(--text-3)] uppercase tracking-wider">
                Reconstruction Options
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center gap-3 p-3 rounded-card bg-[var(--bg-inset)] border border-[var(--border)] cursor-pointer hover:bg-[var(--bg-hover)] transition-colors">
                  <input
                    type="checkbox"
                    checked={detectColumns}
                    onChange={(e) => setDetectColumns(e.target.checked)}
                    className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--accent-text)]"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-[var(--text-1)] block">Multi-Column Detection</span>
                    <span className="text-[var(--text-2)]">Preserve left-to-right academic column flow</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-card bg-[var(--bg-inset)] border border-[var(--border)] cursor-pointer hover:bg-[var(--bg-hover)] transition-colors">
                  <input
                    type="checkbox"
                    checked={detectTables}
                    onChange={(e) => setDetectTables(e.target.checked)}
                    className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--accent-text)]"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-[var(--text-1)] block">Table & Grid Detection</span>
                    <span className="text-[var(--text-2)]">Convert aligned columns into Word tables</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Flowing Document Notice */}
            <div className="p-4 rounded-card bg-[var(--bg-inset)] border border-[var(--border)] flex items-start gap-3 text-xs text-[var(--text-2)] leading-relaxed">
              <Info className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[var(--text-1)] block mb-0.5">Reflowable Document Notice:</strong>
                Output is generated as an editable, reflowable Word (.docx) document with standard Word
                styles. Text flows smoothly for editing in Microsoft Word, Apple Pages, and LibreOffice.
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-2 flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Cancel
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
      )}
    </ToolLayout>
  );
};
