import React, { useState } from 'react';
import { Crop, Download } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { cropPDFPages, CropMargins } from '../services/pdf/crop';
import { downloadFile } from '../utils/download';

export const CropPDF: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [top, setTop] = useState<number>(30);
  const [bottom, setBottom] = useState<number>(30);
  const [left, setLeft] = useState<number>(30);
  const [right, setRight] = useState<number>(30);

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  const handleCrop = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(30);

    try {
      const margins: CropMargins = {
        top,
        bottom,
        left,
        right,
        pages: 'all',
      };

      const result = await cropPDFPages(file, margins);
      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to crop PDF.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_cropped.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Crop PDF"
      description="Trim outer margins and boundary viewports to focus on active content and eliminate white borders."
      iconName="Crop"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Recalibrating page crop boundaries..."
          subText="Updating CropBox and MediaBox geometries on target page dictionaries."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_cropped.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Cropped PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleCrop}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to crop"
          description="Drop any document here to adjust its crop margins."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 shadow-subtle">
            <h3 className="text-sm font-semibold text-primary mb-1">
              Crop Margin Settings (in points)
            </h3>
            <p className="text-xs text-secondary mb-6">
              Specify how much padding to trim away from each outer edge. (72 points = 1 inch).
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Top Margin ({top} pt)
                </label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={top}
                  onChange={(e) => setTop(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Bottom Margin ({bottom} pt)
                </label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={bottom}
                  onChange={(e) => setBottom(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Left Margin ({left} pt)
                </label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={left}
                  onChange={(e) => setLeft(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Right Margin ({right} pt)
                </label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={right}
                  onChange={(e) => setRight(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary font-mono focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleCrop}
              leftIcon={<Crop className="w-4 h-4" />}
            >
              Apply Crop to PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

