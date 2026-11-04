import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FileSpreadsheet,
  AlertTriangle,
  Layers,
  Settings2,
  Table,
  CheckSquare,
  Square,
  AlertCircle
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
  SheetMetadata,
  ExcelToPDFOptions,
} from '../services/pdf/excel';
import { downloadFile } from '../utils/download';

export const ExcelToPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<SheetMetadata[]>([]);
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);

  // Options
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [layoutMode, setLayoutMode] = useState<'fit' | 'split'>('fit');

  // Status
  const [status, setStatus] = useState<'idle' | 'parsing' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [subText, setSubText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [conversionSummary, setConversionSummary] = useState<{ sheetCount: number; pageCount: number; chartsSkipped?: number } | null>(null);

  // Cancellation callback ref
  const cancelRef = useRef<(() => void) | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setSuggestedTool(null);
    const validation = await validateSpreadsheetFile(selected);
    if (!validation.valid) {
      if (validation.suggestedTool) {
        setSuggestedTool(validation.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      setErrorMessage(validation.error || 'Invalid spreadsheet file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setStatus('parsing');
    setStatusText('Inspecting spreadsheet sheets...');

    try {
      const parsedSheets = await parseSpreadsheetSheets(selected);
      if (parsedSheets.length === 0) {
        throw new Error('No sheets found in this spreadsheet.');
      }
      setSheets(parsedSheets);
      // Select all non-empty sheets by default (or all sheets if all are empty)
      const defaultSelected = parsedSheets.some(s => !s.isEmpty)
        ? parsedSheets.filter(s => !s.isEmpty).map(s => s.name)
        : parsedSheets.map(s => s.name);
      setSelectedSheets(defaultSelected);
      setStatus('idle');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to parse spreadsheet.');
      setStatus('error');
    }
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

  const toggleSheet = (sheetName: string) => {
    setSelectedSheets(prev =>
      prev.includes(sheetName)
        ? prev.filter(name => name !== sheetName)
        : [...prev, sheetName]
    );
  };

  const toggleSelectAll = () => {
    if (selectedSheets.length === sheets.length) {
      setSelectedSheets([]);
    } else {
      setSelectedSheets(sheets.map(s => s.name));
    }
  };

  const handleConvert = async () => {
    if (!file || selectedSheets.length === 0) return;

    setStatus('processing');
    setProgress(5);
    setStatusText(`Converting ${selectedSheets.length} sheet(s)...`);
    setSubText('Typesetting tabular cells, repeating headers, and paginating tables via Web Worker.');

    const options: ExcelToPDFOptions = {
      selectedSheets,
      orientation,
      layoutMode,
      repeatHeader: true,
    };

    try {
      const result = await convertExcelToPDF(
        file,
        options,
        (current, total, sheetName, percent) => {
          setProgress(percent);
          setStatusText(`Converting sheet ${current} of ${total}: "${sheetName}"...`);
          setSubText(`Formatting table grid and embedding Unicode text.`);
        },
        (cancelFn) => {
          cancelRef.current = cancelFn;
        }
      );

      setPdfBytes(result.pdfBytes);
      setConversionSummary(result.summary);
      setStatus('success');
    } catch (err: any) {
      if (err.message?.includes('cancelled')) {
        setStatus('idle');
      } else {
        setErrorMessage(err.message || 'Failed to convert spreadsheet to PDF.');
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
    if (!pdfBytes || !file) return;
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    downloadFile(pdfBytes, `${baseName}.pdf`);
  };

  const handleReset = () => {
    handleCancel();
    setFile(null);
    setSheets([]);
    setSelectedSheets([]);
    setPdfBytes(null);
    setStatus('idle');
    setProgress(0);
    setErrorMessage('');
    setSuggestedTool(null);
  };

  // High row count warning calculation
  const totalSelectedRows = sheets
    .filter(s => selectedSheets.includes(s.name))
    .reduce((sum, s) => sum + s.rowCount, 0);

  const isHighRowCount = totalSelectedRows > 1000;

  return (
    <ToolLayout
      title="Excel to PDF"
      description="Convert Excel spreadsheets (.xlsx, .xls) and CSV files into paginated PDF tables in your browser."
      iconName="FileSpreadsheet"
      badge="Experimental"
    >
      {/* Parsing state */}
      {status === 'parsing' && (
        <ProcessingIndicator
          statusText="Reading spreadsheet structure..."
          subText="Inspecting sheets, row counts, and column definitions."
        />
      )}

      {/* Processing state */}
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={statusText}
          subText={subText}
          onCancel={handleCancel}
          cancelLabel="Cancel Conversion"
        />
      )}

      {/* Success state */}
      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.[^/.]+$/, '')}.pdf`}
          outputSize={pdfBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Generated PDF"
        />
      )}

      {/* Error state */}
      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={() => setStatus('idle')}
          onReset={handleReset}
        />
      )}

      {/* File Dropzone */}
      {status === 'idle' && !file && (
        <div className="space-y-6 max-w-2xl mx-auto">
          {suggestedTool && (
            <SuggestedToolNotice
              toolName={suggestedTool.name}
              toolPath={suggestedTool.path}
              message={suggestedTool.message}
              onDismiss={() => setSuggestedTool(null)}
            />
          )}

          {/* Experimental Notice Banner */}
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-card p-4 text-xs text-amber-600 dark:text-amber-400 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span>Experimental Tool Notice</span>
            </div>
            <p className="leading-relaxed">
              Spreadsheet cell values, calculated formula values, numbers, and dates are rendered into formatted tabular PDF pages.
              Visual charts, embedded floating images, conditional formatting colors, and proprietary macros are not rendered; cell values only.
            </p>
          </div>

          <FileDropzone
            onFilesSelected={handleFileSelected}
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
            multiple={false}
            title="Drop a spreadsheet (.xlsx, .xls, .csv) here"
            description="or choose a file from your device • 100% locally converted in your browser"
          />
        </div>
      )}

      {/* Configuration View */}
      {status === 'idle' && file && (
        <div className="space-y-6 max-w-2xl mx-auto">
          {/* Experimental Notice Banner */}
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-card p-4 text-xs text-amber-600 dark:text-amber-400 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span>Values-Only Rendering Notice</span>
            </div>
            <p className="leading-relaxed">
              Cell values, dates, and numbers are rendered as paginated tables with repeated headers and thin gridlines.
              Charts, embedded images, and conditional formatting styles are excluded.
            </p>
          </div>

          {/* High Row Count Warning */}
          {isHighRowCount && (
            <div className="bg-orange-500/10 border border-orange-500/20 rounded-card p-4 text-xs text-orange-600 dark:text-orange-400 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                <span>Large Spreadsheet Detected ({totalSelectedRows.toLocaleString()} Rows)</span>
              </div>
              <p className="leading-relaxed">
                Converting thousands of rows into a paginated PDF document with repeated headers may take a few moments in your browser.
              </p>
            </div>
          )}

          {/* Spreadsheet Overview Card */}
          <div className="bg-surface rounded-card border border-border p-5 shadow-subtle space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-main">
                  <FileSpreadsheet className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-main">{file.name}</h4>
                  <p className="text-xs text-secondary">
                    {sheets.length} sheet(s) • {totalSelectedRows.toLocaleString()} selected rows
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-xs text-accent hover:underline flex items-center gap-1 font-medium"
              >
                {selectedSheets.length === sheets.length ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5" /> Deselect All
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5" /> Select All
                  </>
                )}
              </button>
            </div>

            {/* Sheet Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-main">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-secondary" />
                  Select Sheets to Include
                </span>
                <span className="text-[11px] text-secondary font-normal">
                  {selectedSheets.length} of {sheets.length} selected
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1.5 p-1 border border-border rounded-lg bg-surface-muted/30">
                {sheets.map((sheet) => {
                  const isChecked = selectedSheets.includes(sheet.name);
                  return (
                    <label
                      key={sheet.name}
                      className={`flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-accent/40 bg-accent-subtle/30 text-main'
                          : 'border-border/60 bg-surface hover:bg-surface-muted text-secondary'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSheet(sheet.name)}
                          className="rounded border-border text-accent focus:ring-accent w-4 h-4"
                        />
                        <span className="font-medium truncate">{sheet.name}</span>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {sheet.isEmpty ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-muted text-secondary font-mono">
                            Empty
                          </span>
                        ) : (
                          <span className="text-[10px] text-secondary font-mono">
                            {sheet.rowCount.toLocaleString()} rows • {sheet.colCount} cols
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Layout Options */}
            <div className="pt-3 border-t border-border space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-main">
                <Settings2 className="w-4 h-4 text-secondary" />
                Page & Layout Settings
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Orientation */}
                <div className="space-y-1.5">
                  <label className="block text-secondary font-medium">Page Orientation</label>
                  <select
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as any)}
                    className="w-full bg-surface border border-border rounded-btn px-3 py-2 text-main focus:outline-none focus:ring-1 focus:ring-accent"
                  >
                    <option value="auto">Auto-Fit (Picks landscape for wide tables)</option>
                    <option value="portrait">Portrait (A4 standard)</option>
                    <option value="landscape">Landscape (A4 wide)</option>
                  </select>
                </div>

                {/* Width Handling */}
                <div className="space-y-1.5">
                  <label className="block text-secondary font-medium">Table Width Handling</label>
                  <select
                    value={layoutMode}
                    onChange={(e) => setLayoutMode(e.target.value as any)}
                    className="w-full bg-surface border border-border rounded-btn px-3 py-2 text-main focus:outline-none focus:ring-1 focus:ring-accent"
                  >
                    <option value="fit">Scale to Fit Page Width</option>
                    <option value="split">Split Wide Tables Across Pages</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={selectedSheets.length === 0}
              onClick={handleConvert}
              leftIcon={<Table className="w-4 h-4" />}
            >
              Convert to PDF ({selectedSheets.length} Sheet{selectedSheets.length === 1 ? '' : 's'})
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

