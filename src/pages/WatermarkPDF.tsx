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
          {/* Controls Box */}
          <div className="bg-surface rounded-card border border-border p-6 space-y-5 shadow-subtle">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Watermark Text
                </label>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="e.g. DRAFT, CONFIDENTIAL, DO NOT COPY"
                  className="w-full bg-surface border border-border rounded-btn px-3 py-2 text-sm text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Preset Text
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['CONFIDENTIAL', 'DRAFT', 'SAMPLE', 'INTERNAL ONLY'].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setText(preset)}
                      className="text-xs px-2.5 py-1 rounded bg-surface-muted hover:bg-surface border border-border text-secondary hover:text-primary transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-border">
              {/* Opacity */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-primary mb-1.5">
                  <span>Opacity</span>
                  <span className="font-mono text-secondary">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="w-full accent-accent cursor-pointer"
                />
              </div>

              {/* Rotation Angle */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-primary mb-1.5">
                  <span>Rotation</span>
                  <span className="font-mono text-secondary">{rotationAngle}°</span>
                </div>
                <input
                  type="range"
                  min="-90"
                  max="90"
                  step="5"
                  value={rotationAngle}
                  onChange={(e) => setRotationAngle(parseInt(e.target.value, 10))}
                  className="w-full accent-accent cursor-pointer"
                />
              </div>

              {/* Font Size */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-primary mb-1.5">
                  <span>Font Size</span>
                  <span className="font-mono text-secondary">{fontSize} pt</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="90"
                  step="2"
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                  className="w-full accent-accent cursor-pointer"
                />
              </div>
            </div>

            {/* Color & Target Pages */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-border">
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Watermark Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-9 h-9 p-0.5 rounded cursor-pointer border border-border bg-surface"
                  />
                  <div className="flex items-center gap-1.5">
                    {['#E84B3C', '#202124', '#777A80', '#2563EB', '#D97706'].map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        className="w-6 h-6 rounded-full border border-border/80 shadow-xs transition-transform hover:scale-110"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Apply to Pages
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPageSelectionMode('all')}
                    className={`text-xs px-3 py-1.5 rounded-btn font-medium border transition-colors ${
                      pageSelectionMode === 'all'
                        ? 'bg-primary text-white border-primary'
                        : 'bg-surface text-secondary border-border hover:text-primary'
                    }`}
                  >
                    All Pages
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageSelectionMode('custom')}
                    className={`text-xs px-3 py-1.5 rounded-btn font-medium border transition-colors ${
                      pageSelectionMode === 'custom'
                        ? 'bg-primary text-white border-primary'
                        : 'bg-surface text-secondary border-border hover:text-primary'
                    }`}
                  >
                    Custom Range
                  </button>

                  {pageSelectionMode === 'custom' && (
                    <input
                      type="text"
                      value={customPagesInput}
                      onChange={(e) => setCustomPagesInput(e.target.value)}
                      placeholder="e.g. 1-3, 5"
                      className="bg-surface border border-border rounded-btn px-2.5 py-1 text-xs font-mono w-28 text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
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

