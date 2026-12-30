import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Download,
  Archive,
  RefreshCw,
  Plus,
  Trash2,
  FileText,
  Image as ImageIcon,
  Check,
  AlertCircle,
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { formatFileSize } from '../utils/formatFileSize';
import { downloadFile } from '../utils/download';
import {
  MacOutputFormat,
  MacConversionResult,
  convertMacFile,
  createMacResultsZip,
  inspectMacFile,
} from '../services/mac/macConverter';
import { isIWorkKind, MacFileKind } from '../services/mac/macFormats';

interface QueuedMacFile {
  id: string;
  file: File;
  kind: MacFileKind;
  label: string;
}

const FORMAT_OPTIONS: { id: MacOutputFormat; label: string; hint: string }[] = [
  { id: 'image/jpeg', label: 'JPG', hint: 'Universal photo' },
  { id: 'image/png', label: 'PNG', hint: 'Lossless + alpha' },
  { id: 'image/webp', label: 'WebP', hint: 'Compact web' },
  { id: 'application/pdf', label: 'PDF', hint: 'Document / print' },
  { id: 'image/x-icon', label: 'ICO', hint: 'Windows favicon' },
];

export const MacConverter: React.FC = () => {
  const location = useLocation();
  const addMoreRef = useRef<HTMLInputElement>(null);

  const [queue, setQueue] = useState<QueuedMacFile[]>([]);
  const [outputFormat, setOutputFormat] = useState<MacOutputFormat>('image/jpeg');
  const [quality, setQuality] = useState(88);
  const [status, setStatus] = useState<'idle' | 'processing' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<MacConversionResult[]>([]);
  const [errors, setErrors] = useState<{ name: string; message: string }[]>([]);

  const resultsRef = useRef<MacConversionResult[]>([]);
  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      resultsRef.current.forEach((r) => URL.revokeObjectURL(r.url));
    };
  }, []);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    if (!files || files.length === 0) return;

    const inspected = await Promise.all(
      files.map(async (file) => {
        const { kind, label } = await inspectMacFile(file);
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          kind,
          label,
        };
      })
    );

    setQueue((prev) => {
      const next = [...prev, ...inspected];
      // Smart default: if all files are iWork docs, default to PDF; if ICNS, PNG
      if (prev.length === 0 && inspected.length > 0) {
        if (inspected.every((f) => isIWorkKind(f.kind))) {
          setOutputFormat('application/pdf');
        } else if (inspected.every((f) => f.kind === 'icns')) {
          setOutputFormat('image/png');
        } else {
          setOutputFormat('image/jpeg');
        }
      }
      return next;
    });
    setStatus('idle');
    setResults((prev) => {
      prev.forEach((r) => URL.revokeObjectURL(r.url));
      return [];
    });
    setErrors([]);
  }, []);

  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles.length > 0) {
      handleFilesSelected(state.initialFiles);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, handleFilesSelected]);

  const handleRemove = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleReset = () => {
    results.forEach((r) => URL.revokeObjectURL(r.url));
    setQueue([]);
    setResults([]);
    setErrors([]);
    setProgress(0);
    setStatus('idle');
  };

  const handleConvertAll = async () => {
    if (queue.length === 0) return;
    setStatus('processing');
    setProgress(5);
    setErrors([]);
    results.forEach((r) => URL.revokeObjectURL(r.url));
    setResults([]);

    const converted: MacConversionResult[] = [];
    const failed: { name: string; message: string }[] = [];

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        const res = await convertMacFile(item.file, {
          outputFormat,
          quality,
          backgroundColor: '#FFFFFF',
        });
        converted.push(res);
      } catch (err) {
        failed.push({
          name: item.file.name,
          message: err instanceof Error ? err.message : 'Conversion failed.',
        });
      }
      setProgress(Math.round(((i + 1) / queue.length) * 100));
    }

    setResults(converted);
    setErrors(failed);
    setStatus('done');
  };

  const handleDownloadZip = async () => {
    if (results.length === 0) return;
    const zipBlob = await createMacResultsZip(results);
    downloadFile(zipBlob, 'clinch-converted-mac-files.zip', 'application/zip');
  };

  const hasIWorkOnly = queue.length > 0 && queue.every((q) => isIWorkKind(q.kind));
  const hasAnyExtraFiles = results.some((r) => r.extraFiles && r.extraFiles.length > 0);

  return (
    <ToolLayout
      title="Mac Files"
      description="Convert HEIC, HEIF, TIFF, Pages, Numbers, Keynote, and ICNS files into standard JPG, PNG, WebP, PDF, or ICO formats."
    >
      <input
        ref={addMoreRef}
        type="file"
        multiple
        accept=".heic,.heif,.tiff,.tif,.pages,.numbers,.key,.icns,image/heic,image/heif,image/tiff"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFilesSelected(Array.from(e.target.files));
          e.target.value = '';
        }}
      />

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Converting files…"
          subText="Decoding locally in your browser. HEIC decoding loads once on first use."
        />
      )}

      {status === 'idle' && queue.length === 0 && (
        <FileDropzone
          onFilesSelected={handleFilesSelected}
          multiple={true}
          accept=".heic,.heif,.tiff,.tif,.pages,.numbers,.key,.icns,image/heic,image/heif,image/tiff"
          title="Select Mac or iPhone files"
          acceptedSentence="HEIC, HEIF, TIFF, Pages, Numbers, Keynote, ICNS"
        />
      )}

      {status === 'idle' && queue.length > 0 && (
        <div className="space-y-6">
          {/* File Queue */}
          <div className="border-y border-[var(--border)] divide-y divide-[var(--border-subtle)]">
            {queue.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {isIWorkKind(item.kind) ? (
                    <FileText className="w-4 h-4 text-[var(--text-3)] shrink-0" strokeWidth={1.75} />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[var(--text-3)] shrink-0" strokeWidth={1.75} />
                  )}
                  <div className="min-w-0">
                    <div className="text-body-sm font-medium text-[var(--text-1)] truncate">
                      {item.file.name}
                    </div>
                    <div className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                      {item.label} · {formatFileSize(item.file.size)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  className="w-8 h-8 rounded-control flex items-center justify-center text-[var(--text-3)] hover:text-[var(--danger-fg)] hover:bg-[var(--bg-hover)] transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-start">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => addMoreRef.current?.click()}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add more files
            </Button>
          </div>

          {/* Output Format */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
              Convert to
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {FORMAT_OPTIONS.map((fmt) => {
                const isActive = outputFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setOutputFormat(fmt.id)}
                    className={`p-3 rounded-control border text-left transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--text-1)]'
                        : 'bg-[var(--bg-card)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="font-headline text-sm font-bold">{fmt.label}</div>
                    <div className="text-xs text-[var(--text-2)]">{fmt.hint}</div>
                  </button>
                );
              })}
            </div>

            {hasIWorkOnly && (
              <p className="text-caption text-[var(--text-3)] pt-1">
                Pages, Numbers, and Keynote files export their embedded QuickLook PDF preview when present.
              </p>
            )}
          </div>

          {/* Quality Slider (for lossy image / PDF outputs) */}
          {(outputFormat === 'image/jpeg' || outputFormat === 'image/webp' || outputFormat === 'application/pdf') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="mac-quality" className="text-body-sm font-medium text-[var(--text-1)]">
                  Output quality
                </label>
                <span className="font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
                  {quality}%
                </span>
              </div>
              <input
                id="mac-quality"
                type="range"
                min={30}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-[var(--primary)]"
              />
            </div>
          )}

          {/* Action Bar */}
          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
            <Button variant="ghost" size="md" onClick={handleReset}>
              Clear
            </Button>
            <Button variant="primary" size="lg" onClick={handleConvertAll}>
              Convert {queue.length === 1 ? 'file' : `${queue.length} files`}
            </Button>
          </div>
        </div>
      )}

      {status === 'done' && (
        <div className="space-y-6">
          {results.length > 0 && (
            <div className="crop-mark-sheet paper-sheet-shadow p-5 sm:p-6 space-y-4">
              <span className="crop-marks-bottom" aria-hidden="true" />
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2 text-[var(--success-fg)] font-headline font-semibold text-base">
                  <Check className="w-4 h-4 stroke-[2.25]" />
                  <span>
                    Converted {results.length} {results.length === 1 ? 'file' : 'files'}
                  </span>
                </div>

                {(results.length > 1 || hasAnyExtraFiles) && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleDownloadZip}
                    leftIcon={<Archive className="w-3.5 h-3.5" />}
                  >
                    Download all as ZIP
                  </Button>
                )}
              </div>

              <div className="divide-y divide-[var(--border-subtle)]">
                {results.map((res) => (
                  <div key={res.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-body-sm font-semibold text-[var(--text-1)] truncate">
                        {res.outputName}
                      </div>
                      <div className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                        {res.sourceKindLabel} · {formatFileSize(res.sourceSize)} → {formatFileSize(res.outputSize)}
                      </div>
                      {res.note && (
                        <div className="text-xs text-[var(--text-2)] mt-0.5">{res.note}</div>
                      )}
                    </div>

                    <Button
                      variant={results.length === 1 ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => downloadFile(res.blob, res.outputName, res.outputMime)}
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                    >
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {errors.length > 0 && (
            <div className="space-y-2">
              {errors.map((err, idx) => (
                <div
                  key={`${err.name}-${idx}`}
                  role="alert"
                  className="p-3.5 rounded-control bg-[var(--danger-bg)] border border-[var(--danger-fg)]/25 text-[var(--danger-fg)] text-caption flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{err.name}</div>
                    <div>{err.message}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleReset}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Convert more files
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
