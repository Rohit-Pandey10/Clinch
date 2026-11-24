import React, { useState } from 'react';
import { Stamp, Download, RefreshCw, Eye } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { addWatermarkToPDF, WatermarkOptions } from '../services/pdf/watermark';
import { renderPageThumbnail } from '../services/pdf/thumbnail';
import { parsePageRangeString } from '../services/pdf/split';
import { downloadFile } from '../utils/download';

export const WatermarkPDF: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState<number>(48);
  const [opacity, setOpacity] = useState<number>(0.25);
  const [rotationAngle, setRotationAngle] = useState<number>(45);
  const [color, setColor] = useState<string>('#E84B3C');
  const [pageSelectionMode, setPageSelectionMode] = useState<'all' | 'custom'>('all');
  const [customPagesInput, setCustomPagesInput] = useState('');

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  const handleApplyWatermark = async () => {
    if (!file) return;
    if (!text.trim()) {
      setErrorMessage('Please specify watermark text.');
      return;
    }

    setStatus('processing');
    setProgress(30);

    try {
      let pages: 'all' | number[] = 'all';
      if (pageSelectionMode === 'custom' && customPagesInput.trim()) {
        pages = parsePageRangeString(customPagesInput, 9999);
      }

      const options: WatermarkOptions = {
        text: text.trim(),
        fontSize,
        opacity,
        rotationAngle,
        color,
        pages,
      };

      const result = await addWatermarkToPDF(file, options);
      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to apply watermark.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_watermarked.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Add Watermark"
      description="Protect your documents by overlaying customizable text watermarks with opacity, angle, and color controls."
      iconName="Stamp"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Embedding vector watermarks..."
          subText="Drawing styled text objects across target PDF page streams."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_watermarked.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Watermarked PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleApplyWatermark}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to watermark"
          description="Drop any PDF document here to add customized watermarks."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          {/* File Selected Badge Strip */}
          <div className="mac-glass-window rounded-mac px-4 py-3 flex items-center justify-between border border-border text-sm">
            <span className="font-medium text-text-1 truncate max-w-sm">{file.name}</span>
            <button
              onClick={handleReset}
              className="text-text-2 hover:text-text-1 text-caption underline"
            >
              Change file
            </button>
          </div>

          {/* System Settings-Style Inset Grouped List */}
          <div className="mac-inset-group">
            {/* Row 1: Watermark Text */}
            <div className="mac-inset-row">
              <label className="text-base font-medium text-text-1">
                Watermark Text
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="e.g. DRAFT, CONFIDENTIAL"
                  className="bg-[var(--bg-inset)] border border-[var(--border)] rounded-control px-2.5 py-1 text-base text-[var(--text-1)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-text)] w-56 sm:w-64"
                />
              </div>
            </div>

            {/* Row 2: Presets */}
            <div className="mac-inset-row">
              <span className="text-base font-medium text-text-1">
                Preset Texts
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {['CONFIDENTIAL', 'DRAFT', 'SAMPLE', 'INTERNAL'].map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setText(preset)}
                    className="text-xs px-2 py-0.5 rounded-control bg-[var(--bg-inset)] hover:bg-[var(--bg-hover)] text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors border border-[var(--border)] font-medium"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 3: Opacity Slider */}
            <div className="mac-inset-row">
              <span className="text-base font-medium text-text-1">
                Opacity
              </span>
              <div className="flex items-center gap-3 w-48 sm:w-64 justify-end">
                <input
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="w-32 sm:w-40 accent-accent cursor-pointer"
                />
                <span className="text-xs text-text-2 tabular-nums w-10 text-right">
                  {Math.round(opacity * 100)}%
                </span>
              </div>
            </div>

            {/* Row 4: Rotation Angle */}
            <div className="mac-inset-row">
              <span className="text-base font-medium text-text-1">
                Rotation Angle
              </span>
              <div className="flex items-center gap-3 w-48 sm:w-64 justify-end">
                <input
                  type="range"
                  min="-90"
                  max="90"
                  step="5"
                  value={rotationAngle}
                  onChange={(e) => setRotationAngle(parseInt(e.target.value, 10))}
                  className="w-32 sm:w-40 accent-accent cursor-pointer"
                />
                <span className="text-xs text-text-2 tabular-nums w-10 text-right">
                  {rotationAngle}°
                </span>
              </div>
            </div>

            {/* Row 5: Font Size */}
            <div className="mac-inset-row">
              <span className="text-base font-medium text-text-1">
                Font Size
              </span>
              <div className="flex items-center gap-3 w-48 sm:w-64 justify-end">
                <input
                  type="range"
                  min="20"
                  max="90"
                  step="2"
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                  className="w-32 sm:w-40 accent-accent cursor-pointer"
                />
                <span className="text-xs text-text-2 tabular-nums w-10 text-right">
                  {fontSize}pt
                </span>
              </div>
            </div>

            {/* Row 6: Watermark Color */}
            <div className="mac-inset-row">
              <span className="text-base font-medium text-text-1">
                Color
              </span>
              <div className="flex items-center gap-2">
                {['#E84B3C', '#202124', '#777A80', '#007AFF', '#FF9F0A'].map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-5 h-5 rounded-full border transition-transform ${
                      color === c ? 'scale-125 border-text-1 shadow-sm' : 'border-border hover:scale-110'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-6 h-6 p-0 rounded-control cursor-pointer border border-border bg-transparent ml-1"
                />
              </div>
            </div>

            {/* Row 7: Page Scope (Segmented Control) */}
            <div className="mac-inset-row">
              <span className="text-base font-medium text-text-1">
                Target Pages
              </span>
              <div className="flex items-center gap-2">
                <div className="inline-flex p-0.5 rounded-control bg-[var(--seg-bg)] border border-[var(--seg-border)]">
                  <button
                    type="button"
                    onClick={() => setPageSelectionMode('all')}
                    className={`text-xs px-2.5 py-1 rounded-control transition-colors ${
                      pageSelectionMode === 'all'
                        ? 'bg-[var(--seg-thumb)] text-[var(--seg-label-selected)] font-semibold shadow-xs'
                        : 'text-[var(--seg-label-unselected)] hover:text-[var(--text-1)]'
                    }`}
                  >
                    All Pages
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageSelectionMode('custom')}
                    className={`text-xs px-2.5 py-1 rounded-control transition-colors ${
                      pageSelectionMode === 'custom'
                        ? 'bg-[var(--seg-thumb)] text-[var(--seg-label-selected)] font-semibold shadow-xs'
                        : 'text-[var(--seg-label-unselected)] hover:text-[var(--text-1)]'
                    }`}
                  >
                    Custom Range
                  </button>
                </div>

                {pageSelectionMode === 'custom' && (
                  <input
                    type="text"
                    value={customPagesInput}
                    onChange={(e) => setCustomPagesInput(e.target.value)}
                    placeholder="e.g. 1-3, 5"
                    className="bg-[var(--bg-inset)] border border-[var(--border)] rounded-control px-2 py-1 text-xs font-mono w-24 text-[var(--text-1)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-text)]"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Bottom Action Bar: One default blue button, right-aligned */}
          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Reset
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleApplyWatermark}
              leftIcon={<Stamp className="w-4 h-4" />}
            >
              Apply Watermark
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
