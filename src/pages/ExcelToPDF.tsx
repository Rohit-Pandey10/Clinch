import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { LOCAL_LIMITS } from '../config/limits';
import {
  FileSpreadsheet,
  Layers,
  Settings2,
  Table,
  CheckSquare,
  Square,
  AlertCircle,
  Info,
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { validateSpreadsheetFile, SuggestedTool } from '../utils/fileValidation';
import { SuggestedToolNotice } from '../components/common/SuggestedToolNotice';
import {
  parseSpreadsheetSheets,
  convertExcelToPDF,
  sanitizePdfFilename,
  SheetMetadata,
  ExcelToPDFOptions,
  ExcelConversionSummary,
} from '../services/pdf/excel';
import { downloadFile } from '../utils/download';

export const ExcelToPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<SheetMetadata[]>([]);
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);

  // Options
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [paperSize, setPaperSize] = useState<'A4' | 'Letter'>('A4');
  const [layoutMode, setLayoutMode] = useState<'fit' | 'split'>('fit');
  const [repeatHeader, setRepeatHeader] = useState(true);
  const [showGridLines, setShowGridLines] = useState(true);
  const [includePageNumbers, setIncludePageNumbers] = useState(true);

  // Status
  const [status, setStatus] = useState<'idle' | 'parsing' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [subText, setSubText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [conversionSummary, setConversionSummary] = useState<ExcelConversionSummary | null>(null);

  // Cancellation and stale-parse guards
  const cancelRef = useRef<(() => void) | null>(null);
  const parseRequestIdRef = useRef(0);
  const handledInitialRef = useRef<unknown>(null);

  const handleCancel = useCallback(() => {
    if (cancelRef.current) {
      cancelRef.current();
      cancelRef.current = null;
    }
  }, []);

  // Ensure any running worker is terminated on unmount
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
    setErrorMessage('');

    const validation = await validateSpreadsheetFile(selected);
    if (!validation.valid) {
      if (validation.suggestedTool) {
        setSuggestedTool(validation.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      setFile(selected);
      setErrorMessage(validation.error || 'Invalid spreadsheet file.');
      setStatus('error');
      return;
    }

    const requestId = ++parseRequestIdRef.current;
    setFile(selected);
    setStatus('parsing');
    setStatusText('Inspecting spreadsheet sheets...');

    try {
      const parsedSheets = await parseSpreadsheetSheets(selected);
      if (requestId !== parseRequestIdRef.current) return;

      if (parsedSheets.length === 0) {
        throw new Error('No sheets found in this spreadsheet.');
      }
      setSheets(parsedSheets);
      // Select all non-empty sheets by default (or all sheets if every sheet is empty)
      const defaultSelected = parsedSheets.some((s) => !s.isEmpty)
        ? parsedSheets.filter((s) => !s.isEmpty).map((s) => s.name)
        : parsedSheets.map((s) => s.name);
      setSelectedSheets(defaultSelected);
      setStatus('idle');
    } catch (err: any) {
      if (requestId !== parseRequestIdRef.current) return;
      setErrorMessage(err?.message || 'Failed to parse spreadsheet.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles !== handledInitialRef.current) {
      handledInitialRef.current = state.initialFiles;
      handleFileSelected(state.initialFiles);
    }
  }, [location.state, handleFileSelected]);

  const toggleSheet = (sheetName: string) => {
    setSelectedSheets((prev) =>
      prev.includes(sheetName)
        ? prev.filter((name) => name !== sheetName)
        : [...prev, sheetName]
    );
  };

  const toggleSelectAll = () => {
    if (selectedSheets.length === sheets.length) {
      setSelectedSheets([]);
    } else {
      setSelectedSheets(sheets.map((s) => s.name));
    }
  };

  const handleConvert = async () => {
    if (!file || selectedSheets.length === 0) return;

    setStatus('processing');
    setProgress(5);
    setStatusText(`Converting ${selectedSheets.length} sheet${selectedSheets.length === 1 ? '' : 's'}...`);
    setSubText('Formatting cells, scaling columns, and paginating tables in a background worker.');

    const options: ExcelToPDFOptions = {
      selectedSheets,
      orientation,
      paperSize,
      layoutMode,
      repeatHeader,
      showGridLines,
      includePageNumbers,
    };

    try {
      const result = await convertExcelToPDF(
        file,
        options,
        (current, total, sheetName, percent) => {
          setProgress(Math.max(5, percent));
          setStatusText(`Converting sheet ${current} of ${total}: "${sheetName}"`);
          setSubText('Typesetting table grid, headers, and Unicode text locally.');
        },
        (cancelFn) => {
          cancelRef.current = cancelFn;
        }
      );

      setPdfBytes(result.pdfBytes);
      setConversionSummary(result.summary);
      setStatus('success');
    } catch (err: any) {
      if (err?.message?.toLowerCase().includes('cancelled')) {
        setStatus('idle');
        setProgress(0);
      } else {
        setErrorMessage(err?.message || 'Failed to convert spreadsheet to PDF.');
        setStatus('error');
      }
    } finally {
      cancelRef.current = null;
    }
  };

  const handleDownload = () => {
    if (!pdfBytes || !file) return;
    downloadFile(pdfBytes, sanitizePdfFilename(file.name));
  };

  const handleReset = () => {
    parseRequestIdRef.current++;
    handleCancel();
    setFile(null);
    setSheets([]);
    setSelectedSheets([]);
    setPdfBytes(null);
    setConversionSummary(null);
    setStatus('idle');
    setProgress(0);
    setErrorMessage('');
    setSuggestedTool(null);
  };

  const selectedSheetObjects = sheets.filter((s) => selectedSheets.includes(s.name));
  const totalSelectedRows = selectedSheetObjects.reduce((sum, s) => sum + s.rowCount, 0);
  const maxSelectedCols = selectedSheetObjects.reduce((max, s) => Math.max(max, s.colCount), 0);
  const isHighRowCount = totalSelectedRows > 1000;
  const autoPicksLandscape = selectedSheetObjects.some((s) => s.suggestedOrientation === 'landscape');
  const outputFilename = file ? sanitizePdfFilename(file.name) : 'spreadsheet.pdf';

  return (
    <ToolLayout
      title="Excel to PDF"
      description="Convert Excel spreadsheets (.xlsx, .xls) and CSV files into paginated PDF tables directly in your browser."
      iconName="FileSpreadsheet"
    >
      {/* Parsing state */}
      {status === 'parsing' && (
        <ProcessingIndicator
          statusText="Reading spreadsheet structure..."
          subText="Inspecting sheets, row counts, and column widths."
          onCancel={handleReset}
          cancelLabel="Cancel"
        />
      )}

      {/* Processing state */}
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={statusText}
          subText={subText}
          onCancel={handleCancel}
          cancelLabel="Cancel conversion"
        />
      )}

      {/* Success state */}
      {status === 'success' && (
        <div className="space-y-4">
          <ProcessingSuccess
            filename={outputFilename}
            outputSize={pdfBytes?.byteLength}
            onDownload={handleDownload}
            onReset={handleReset}
            downloadLabel="Download PDF"
            resetLabel="Convert another spreadsheet"
          />
          {conversionSummary && (
            <p className="text-center font-mono text-xs text-[var(--text-3)] tabular-nums">
              {conversionSummary.sheetCount} sheet{conversionSummary.sheetCount === 1 ? '' : 's'} ·{' '}
              {conversionSummary.pageCount} page{conversionSummary.pageCount === 1 ? '' : 's'} generated
            </p>
          )}
        </div>
      )}

      {/* Error state */}
      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          file={file}
          toolName="Excel to PDF"
          onRetry={file && sheets.length > 0 ? () => setStatus('idle') : undefined}
          onReset={handleReset}
        />
      )}

      {/* File Dropzone */}
      {status === 'idle' && !file && (
        <div className="space-y-5">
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
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
            multiple={false}
            title="Drop a spreadsheet (.xlsx, .xls, .csv) here"
            acceptedChips={['.xlsx', '.xls', '.csv']}
            acceptedSentence={`XLSX, XLS, CSV up to ${LOCAL_LIMITS.sheetMaxMB} MB · Local only`}
          />
        </div>
      )}

      {/* Configuration View */}
      {status === 'idle' && file && (
        <div className="space-y-5">
          {/* High Row Count Warning */}
          {isHighRowCount && (
            <div
              role="status"
              className="bg-[var(--warning-bg)] border border-[var(--warning-fg)]/25 rounded-card p-3.5 text-body-sm text-[var(--warning-fg)] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5 min-w-0">
                <p className="font-semibold">
                  Large selection ({totalSelectedRows.toLocaleString()} rows)
                </p>
                <p className="text-caption opacity-90 leading-relaxed">
                  Generating a multi-page PDF with repeated headers runs in the background and may take a few seconds. You can cancel anytime.
                </p>
              </div>
            </div>
          )}

          {/* Main Workbench Sheet Card */}
          <div className="crop-mark-sheet paper-sheet-shadow p-5 sm:p-6 space-y-5">
            <span className="crop-marks-bottom" aria-hidden="true" />

            {/* File Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-control bg-[var(--accent-tint)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5 text-[var(--accent-text)] stroke-[1.75]" />
                </div>
                <div className="min-w-0">
                  <h2
                    className="font-headline text-headline-sm font-semibold text-[var(--text-1)] truncate"
                    title={file.name}
                  >
                    {file.name}
                  </h2>
                  <p className="font-mono text-xs text-[var(--text-3)] tabular-nums mt-0.5">
                    {sheets.length} sheet{sheets.length === 1 ? '' : 's'} ·{' '}
                    {totalSelectedRows.toLocaleString()} rows · up to {maxSelectedCols} cols
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleSelectAll}
                className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)] hover:underline font-medium shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded px-1.5 py-1"
              >
                {selectedSheets.length === sheets.length ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Deselect all</span>
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>Select all</span>
                  </>
                )}
              </button>
            </div>

            {/* Sheet Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Sheets to include</span>
                </span>
                <span className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                  {selectedSheets.length} of {sheets.length}
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto divide-y divide-[var(--border-subtle)] border border-[var(--border)] rounded-control bg-[var(--bg-window)]">
                {sheets.map((sheet) => {
                  const isChecked = selectedSheets.includes(sheet.name);
                  return (
                    <label
                      key={sheet.name}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors min-h-[44px] ${
                        isChecked
                          ? 'bg-[var(--accent-tint)]/55 text-[var(--text-1)]'
                          : 'bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-2)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSheet(sheet.name)}
                          className="rounded border-[var(--border-strong)] accent-[var(--primary)] w-4 h-4 shrink-0 focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                        />
                        <span className="text-body-sm font-medium truncate" title={sheet.name}>
                          {sheet.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {sheet.isEmpty ? (
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--bg-inset)] text-[var(--text-3)]">
                            Empty
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                            {sheet.rowCount.toLocaleString()} × {sheet.colCount}
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Layout Options */}
            <div className="pt-4 border-t border-[var(--border)] space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                  <Settings2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Page &amp; layout</span>
                </span>
                {orientation === 'auto' && selectedSheets.length > 0 && (
                  <span className="font-mono text-xs text-[var(--text-3)]">
                    Auto → {autoPicksLandscape ? 'Landscape' : 'Portrait'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="excel-orientation"
                    className="block text-xs font-medium text-[var(--text-2)]"
                  >
                    Orientation
                  </label>
                  <select
                    id="excel-orientation"
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')}
                    className="w-full h-10 bg-[var(--bg-window)] border border-[var(--border)] rounded-control px-3 text-body-sm text-[var(--text-1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    <option value="auto">Auto (recommended)</option>
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="excel-layout-mode"
                    className="block text-xs font-medium text-[var(--text-2)]"
                  >
                    Wide tables
                  </label>
                  <select
                    id="excel-layout-mode"
                    value={layoutMode}
                    onChange={(e) => setLayoutMode(e.target.value as 'fit' | 'split')}
                    className="w-full h-10 bg-[var(--bg-window)] border border-[var(--border)] rounded-control px-3 text-body-sm text-[var(--text-1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    <option value="fit">Fit to page width</option>
                    <option value="split">Split across pages</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="excel-paper-size"
                    className="block text-xs font-medium text-[var(--text-2)]"
                  >
                    Paper size
                  </label>
                  <select
                    id="excel-paper-size"
                    value={paperSize}
                    onChange={(e) => setPaperSize(e.target.value as 'A4' | 'Letter')}
                    className="w-full h-10 bg-[var(--bg-window)] border border-[var(--border)] rounded-control px-3 text-body-sm text-[var(--text-1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="Letter">US Letter (8.5 × 11 in)</option>
                  </select>
                </div>
              </div>

              {/* Clean toggle row */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-1">
                <label className="inline-flex items-center gap-2 text-body-sm text-[var(--text-2)] cursor-pointer select-none min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={repeatHeader}
                    onChange={(e) => setRepeatHeader(e.target.checked)}
                    className="rounded border-[var(--border-strong)] accent-[var(--primary)] w-4 h-4 shrink-0"
                  />
                  <span>Repeat header row</span>
                </label>

                <label className="inline-flex items-center gap-2 text-body-sm text-[var(--text-2)] cursor-pointer select-none min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={showGridLines}
                    onChange={(e) => setShowGridLines(e.target.checked)}
                    className="rounded border-[var(--border-strong)] accent-[var(--primary)] w-4 h-4 shrink-0"
                  />
                  <span>Gridlines</span>
                </label>

                <label className="inline-flex items-center gap-2 text-body-sm text-[var(--text-2)] cursor-pointer select-none min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={includePageNumbers}
                    onChange={(e) => setIncludePageNumbers(e.target.checked)}
                    className="rounded border-[var(--border-strong)] accent-[var(--primary)] w-4 h-4 shrink-0"
                  />
                  <span>Page numbers</span>
                </label>
              </div>
            </div>

            {/* Quiet rendering note */}
            <p className="flex items-start gap-2 text-caption text-[var(--text-3)] pt-3 border-t border-[var(--border-subtle)] leading-relaxed">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Renders cell values, cached formula results, dates, borders, fills, and merged cells. Charts and macros are skipped.
              </span>
            </p>
          </div>

          {/* Action Buttons */}
          <div className="pt-1 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <Button variant="ghost" size="md" onClick={handleReset}>
              Choose another file
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={selectedSheets.length === 0}
              onClick={handleConvert}
              leftIcon={<Table className="w-4 h-4" />}
              className="w-full sm:w-auto"
            >
              Convert to PDF ({selectedSheets.length} sheet{selectedSheets.length === 1 ? '' : 's'})
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
