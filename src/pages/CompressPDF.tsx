import React, { useState } from 'react';
import { Minimize2, Download, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { compressPDF, CompressionLevel, CompressionResult } from '../services/pdf/compress';
import { formatFileSize } from '../utils/formatFileSize';
import { downloadFile } from '../utils/download';

export const CompressPDF: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<CompressionLevel>('recommended');

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<CompressionResult | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  const handleCompress = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(15);

    try {
      const compressionResult = await compressPDF(file, level, (curr, tot) => {
        setProgress(Math.round((curr / tot) * 100));
      });

      setResult(compressionResult);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to compress PDF.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!result || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(result.pdfBytes, `${baseName}_compressed.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Compress PDF"
      description="Reduce PDF file size for sharing or uploading while maintaining sharp readability. 100% private, client-side optimization."
      iconName="Minimize2"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Optimizing PDF content & images..."
          subText="Analyzing stream tables and recompressing image data in memory."
        />
      )}

      {status === 'success' && result && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_compressed.pdf`}
          outputSize={result.newSize}
          reductionPercentage={result.reductionRatio}
          reductionNotes={result.notes}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Optimized PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleCompress}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to compress"
          description="Drop any document to reduce file size with real-time analytics."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          {/* File Overview Card */}
          <div className="bg-surface rounded-card border border-border p-5 flex items-center justify-between shadow-subtle">
            <div>
              <div className="text-sm font-semibold text-primary truncate max-w-md">
                {file.name}
              </div>
              <div className="text-xs text-secondary mt-0.5">
                Current Size: <span className="font-semibold text-primary">{formatFileSize(file.size)}</span>
              </div>
            </div>

            <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
              Change File
            </Button>
          </div>

          {/* Compression Level Selector */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Select Compression Profile
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Profile 1: Lossless */}
              <div
                onClick={() => setLevel('lossless')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  level === 'lossless'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-primary">Lossless Clean</span>
                  <span className="text-[10px] bg-surface border border-border px-1.5 py-0.5 rounded text-secondary font-mono">
                    100% Quality
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  Repacks object streams and strips unreferenced metadata. Zero image quality alteration.
                </p>
              </div>

              {/* Profile 2: Recommended */}
              <div
                onClick={() => setLevel('recommended')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  level === 'recommended'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-primary">Recommended</span>
                  <span className="text-[10px] bg-accent text-white px-1.5 py-0.5 rounded font-semibold">
                    Balanced
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  Re-encodes image streams with balanced quality. Ideal for scanned documents and email attachments.
                </p>
              </div>

              {/* Profile 3: Extreme */}
              <div
                onClick={() => setLevel('extreme')}
                className={`p-4 rounded-card border cursor-pointer transition-all ${
                  level === 'extreme'
                    ? 'border-accent bg-accent-subtle/30 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-primary">Strong Compression</span>
                  <span className="text-[10px] bg-surface border border-border px-1.5 py-0.5 rounded text-secondary font-mono">
                    Max Size Cut
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  Aggressive downscaling for large, photo-heavy PDFs where compact file size is top priority.
                </p>
              </div>
            </div>
          </div>

          {/* Technical Note on Client-Side Optimization */}
          <div className="flex items-start gap-2.5 p-3.5 bg-surface-muted rounded-btn border border-border text-xs text-secondary">
            <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Transparent Compression Guarantee:</strong> Pure text/vector documents cannot be compressed further without rasterization. PaperForge will accurately report true byte savings and never generate corrupted or bloated output.
            </p>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-border flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleCompress}
              leftIcon={<Minimize2 className="w-4 h-4" />}
            >
              Compress PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

