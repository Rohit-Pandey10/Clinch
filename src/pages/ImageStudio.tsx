import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Maximize2,
  ImageDown,
  ArrowLeftRight,
  SlidersHorizontal,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  Unlock,
  Download,
  Plus,
  Trash2,
  Archive,
  Check,
  Loader2,
  RefreshCw,
  Eye,
  Share2,
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { formatFileSize } from '../utils/formatFileSize';
import { downloadFile, shareOrDownloadFile, isShareSupported } from '../utils/download';
import { recordRecentOperation } from '../utils/recentHistory';
import {
  ImageStudioMode,
  ImageProcessOptions,
  LoadedImageMeta,
  ProcessedImageResult,
  OutputImageFormat,
  ResizeMode,
  CropPreset,
  WatermarkPosition,
  DEFAULT_PROCESS_OPTIONS,
  DEFAULT_ADJUSTMENTS,
  RESIZE_PRESETS,
  CROP_RATIOS,
  loadImageMeta,
  processImage,
  createImagesZip,
  resolveOutputMime,
  getShortFormatLabel,
  isLossyFormat,
  needsOpaqueBackground,
  supportsCanvasMimeEncoding,
} from '../services/image/imageStudio';

interface ImageStudioProps {
  initialMode?: ImageStudioMode;
}

const STUDIO_TABS: { id: ImageStudioMode; label: string; icon: React.ReactNode }[] = [
  { id: 'resize', label: 'Resize', icon: <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  { id: 'compress', label: 'Compress', icon: <ImageDown className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  { id: 'convert', label: 'Convert', icon: <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  { id: 'edit', label: 'Edit & Crop', icon: <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} /> },
];

const MODE_META: Record<ImageStudioMode, { title: string; description: string }> = {
  resize: {
    title: 'Resize Image',
    description: 'Resize JPG, JPEG, PNG, and WebP images by exact pixels, scale percentage, or presets. All local.',
  },
  compress: {
    title: 'Compress Image',
    description: 'Shrink JPG, PNG, and WebP file sizes by quality or a target KB cap. EXIF metadata is stripped automatically.',
  },
  convert: {
    title: 'Convert Image',
    description: 'Convert between JPG, PNG, WebP, AVIF, BMP, ICO, SVG, and GIF directly in your browser.',
  },
  edit: {
    title: 'Edit & Crop Image',
    description: 'Crop by ratio, auto-trim borders, rotate, flip, adjust tone, and stamp watermarks in your browser.',
  },
};

const BG_SWATCHES = [
  { label: 'White', hex: '#FFFFFF' },
  { label: 'Paper', hex: '#F5F2EB' },
  { label: 'Black', hex: '#141312' },
];

const TARGET_KB_PRESETS = [50, 100, 200, 500, 1024];

const WATERMARK_POSITIONS: { id: WatermarkPosition; label: string }[] = [
  { id: 'top-left', label: 'Top left' },
  { id: 'top-right', label: 'Top right' },
  { id: 'center', label: 'Center' },
  { id: 'bottom-left', label: 'Bottom left' },
  { id: 'bottom-right', label: 'Bottom right' },
];

const ICO_SIZE_OPTIONS = [16, 32, 48, 64, 128, 256];

const CONVERSION_SHORTCUTS: { label: string; format: OutputImageFormat; quality?: number }[] = [
  { label: 'PNG → JPG', format: 'image/jpeg', quality: 88 },
  { label: 'JPG → PNG', format: 'image/png' },
  { label: 'To WebP', format: 'image/webp', quality: 85 },
  { label: 'WebP → JPG', format: 'image/jpeg', quality: 88 },
  { label: 'WebP → PNG', format: 'image/png' },
  { label: 'To ICO favicon', format: 'image/x-icon' },
  { label: 'To BMP', format: 'image/bmp' },
];

function getInitialOptionsForMode(mode: ImageStudioMode): ImageProcessOptions {
  if (mode === 'resize') {
    return { ...DEFAULT_PROCESS_OPTIONS, resizeMode: 'percent', scalePercent: 75, adjustments: { ...DEFAULT_ADJUSTMENTS }, watermark: { ...DEFAULT_PROCESS_OPTIONS.watermark } };
  }
  if (mode === 'compress') {
    return { ...DEFAULT_PROCESS_OPTIONS, quality: 72, adjustments: { ...DEFAULT_ADJUSTMENTS }, watermark: { ...DEFAULT_PROCESS_OPTIONS.watermark } };
  }
  if (mode === 'convert') {
    return { ...DEFAULT_PROCESS_OPTIONS, outputFormat: 'image/webp', quality: 88, adjustments: { ...DEFAULT_ADJUSTMENTS }, watermark: { ...DEFAULT_PROCESS_OPTIONS.watermark } };
  }
  return { ...DEFAULT_PROCESS_OPTIONS, adjustments: { ...DEFAULT_ADJUSTMENTS }, watermark: { ...DEFAULT_PROCESS_OPTIONS.watermark } };
}

export const ImageStudio: React.FC<ImageStudioProps> = ({ initialMode = 'resize' }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const addMoreRef = useRef<HTMLInputElement>(null);
  const avifSupported = useMemo(() => supportsCanvasMimeEncoding('image/avif'), []);

  const [activeMode, setActiveMode] = useState<ImageStudioMode>(initialMode);
  const [images, setImages] = useState<LoadedImageMeta[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [options, setOptions] = useState<ImageProcessOptions>(() => getInitialOptionsForMode(initialMode));

  // Live preview state for the selected image
  const [previewResult, setPreviewResult] = useState<ProcessedImageResult | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  // Batch export state
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [batchResults, setBatchResults] = useState<ProcessedImageResult[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Track object URLs for safe cleanup
  const previewUrlRef = useRef<string | null>(null);
  const imagesRef = useRef<LoadedImageMeta[]>([]);
  const batchRef = useRef<ProcessedImageResult[] | null>(null);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    batchRef.current = batchResults;
  }, [batchResults]);

  // Sync mode when navigating between /resize-image, /compress-image, etc.
  useEffect(() => {
    setActiveMode(initialMode);
    setOptions((prev) => {
      if (imagesRef.current.length === 0) {
        return getInitialOptionsForMode(initialMode);
      }
      if (initialMode === 'resize' && prev.resizeMode === 'none') {
        return { ...prev, resizeMode: 'percent', scalePercent: 75 };
      }
      return prev;
    });
  }, [initialMode]);

  // Cleanup all object URLs on unmount
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (batchRef.current) batchRef.current.forEach((r) => URL.revokeObjectURL(r.url));
    };
  }, []);

  const selectedImage = useMemo(
    () => images.find((img) => img.id === selectedId) || images[0] || null,
    [images, selectedId]
  );

  const handleFilesSelected = useCallback(async (files: File[]) => {
    if (!files || files.length === 0) return;
    setErrorMessage(null);
    setBatchResults((prev) => {
      prev?.forEach((r) => URL.revokeObjectURL(r.url));
      return null;
    });

    const imageFiles = files.filter(
      (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif|avif|svg|ico)$/i.test(f.name)
    );
    if (imageFiles.length === 0) {
      setErrorMessage('Please choose JPG, JPEG, PNG, WebP, AVIF, SVG, BMP, ICO, or GIF image files.');
      return;
    }

    try {
      const loaded = await Promise.all(imageFiles.map((f) => loadImageMeta(f)));
      setImages((prev) => {
        const next = [...prev, ...loaded];
        return next;
      });
      setSelectedId((prev) => prev || loaded[0].id);

      // Seed target pixel width/height from first loaded image if unset
      setOptions((prev) => {
        if (prev.targetWidth || prev.targetHeight) return prev;
        return {
          ...prev,
          targetWidth: loaded[0].width,
          targetHeight: loaded[0].height,
        };
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load image.');
    }
  }, []);

  // Accept files passed from Home Quick Drop
  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles.length > 0) {
      handleFilesSelected(state.initialFiles);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, handleFilesSelected]);

  // Debounced live preview rendering for the selected image
  useEffect(() => {
    if (!selectedImage) {
      setPreviewResult(null);
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      return;
    }

    let cancelled = false;
    setIsPreviewLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const result = await processImage(selectedImage, options, activeMode);
        if (cancelled) {
          URL.revokeObjectURL(result.url);
          return;
        }
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        previewUrlRef.current = result.url;
        setPreviewResult(result);
        setErrorMessage(null);
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err instanceof Error ? err.message : 'Could not render preview.');
        }
      } finally {
        if (!cancelled) setIsPreviewLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [selectedImage, options, activeMode]);

  const handleRemoveImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((i) => i.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id || null);
      }
      return next;
    });
    setBatchResults(null);
  };

  const handleResetAll = () => {
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    batchResults?.forEach((r) => URL.revokeObjectURL(r.url));
    setImages([]);
    setSelectedId(null);
    setPreviewResult(null);
    setBatchResults(null);
    setErrorMessage(null);
    setOptions(getInitialOptionsForMode(activeMode));
  };

  const handleDownloadSingle = async () => {
    if (!selectedImage) return;
    const res = previewResult && previewResult.id === selectedImage.id
      ? previewResult
      : await processImage(selectedImage, options, activeMode);
    downloadFile(res.blob, res.outputName, res.outputFormat);
    recordRecentOperation({
      toolId: `${activeMode}-image`,
      toolName: MODE_META[activeMode].title,
      toolPath: `/${activeMode}-image`,
      materialIcon: 'image',
      tileColor: 'orange',
      fileName: res.outputName,
      fileSize: res.sourceSize,
      outputSize: res.outputSize,
      summaryText: `${res.outputWidth}×${res.outputHeight} · ${formatFileSize(res.outputSize)}`,
    });
  };

  const handleShareSingle = async () => {
    if (!selectedImage || !previewResult) return;
    await shareOrDownloadFile(previewResult.blob, previewResult.outputName, previewResult.outputFormat);
  };

  const handleProcessBatchZip = async () => {
    if (images.length === 0) return;
    setIsProcessingBatch(true);
    setErrorMessage(null);
    try {
      batchResults?.forEach((r) => URL.revokeObjectURL(r.url));
      const processed: ProcessedImageResult[] = [];
      for (const img of images) {
        processed.push(await processImage(img, options, activeMode));
      }
      setBatchResults(processed);

      const zipBlob = await createImagesZip(processed);
      downloadFile(zipBlob, `clinch-images-${activeMode}.zip`, 'application/zip');
      recordRecentOperation({
        toolId: `${activeMode}-image`,
        toolName: MODE_META[activeMode].title,
        toolPath: `/${activeMode}-image`,
        materialIcon: 'image',
        tileColor: 'orange',
        fileName: `clinch-images-${activeMode}.zip`,
        fileSize: images.reduce((sum, img) => sum + img.size, 0),
        outputSize: zipBlob.size,
        summaryText: `${images.length} images · ${formatFileSize(zipBlob.size)}`,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Batch processing failed.');
    } finally {
      setIsProcessingBatch(false);
    }
  };

  const updateOption = <K extends keyof ImageProcessOptions>(key: K, value: ImageProcessOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
    setBatchResults(null);
  };

  const updateAdjustment = <K extends keyof ImageProcessOptions['adjustments']>(
    key: K,
    value: ImageProcessOptions['adjustments'][K]
  ) => {
    setOptions((prev) => ({
      ...prev,
      adjustments: { ...prev.adjustments, [key]: value },
    }));
    setBatchResults(null);
  };

  const effectiveMime = selectedImage ? resolveOutputMime(selectedImage.type, options.outputFormat) : 'image/jpeg';
  const sizeDeltaPct =
    previewResult && selectedImage
      ? Math.round(((previewResult.outputSize - selectedImage.size) / selectedImage.size) * 100)
      : 0;

  const meta = MODE_META[activeMode];

  return (
    <ToolLayout title={meta.title} description={meta.description}>
      <div className="space-y-6">
        {/* In-Studio Mode Switcher */}
        <div
          role="tablist"
          aria-label="Image studio modes"
          className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-control bg-[var(--bg-inset)] border border-[var(--border)] w-full sm:w-fit"
        >
          {STUDIO_TABS.map((tab) => {
            const isActive = activeMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveMode(tab.id)}
                className={`min-h-[36px] px-3 rounded-control flex items-center gap-1.5 font-label text-label-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--bg-card)] text-[var(--text-1)] font-semibold border border-[var(--border)]'
                    : 'text-[var(--text-2)] hover:text-[var(--text-1)] border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-3)]'}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Hidden multi-file add input */}
        <input
          ref={addMoreRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/svg+xml,image/x-icon,.jpg,.jpeg,.png,.webp,.avif,.bmp,.gif,.svg,.ico"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFilesSelected(Array.from(e.target.files));
            e.target.value = '';
          }}
        />

        {/* Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-control bg-[var(--danger-bg)] border border-[var(--danger-fg)]/25 text-[var(--danger-fg)] text-body-sm"
          >
            {errorMessage}
          </div>
        )}

        {/* EMPTY STATE */}
        {images.length === 0 ? (
          <FileDropzone
            onFilesSelected={handleFilesSelected}
            multiple={true}
            accept=".jpg,.jpeg,.png,.webp,.avif,.bmp,.gif,.svg,.ico,image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/svg+xml,image/x-icon"
            title="Select one or more images"
            acceptedSentence="JPG, PNG, WebP, AVIF, SVG, BMP, ICO, GIF · Local only · EXIF stripped"
          />
        ) : (
          <div className="space-y-6">
            {/* Batch Thumbnail Strip */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {images.map((img) => {
                const isSelected = selectedImage?.id === img.id;
                return (
                  <div
                    key={img.id}
                    className={`relative shrink-0 w-16 h-16 rounded-control border overflow-hidden cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[var(--primary)] ring-2 ring-[var(--focus-ring)]/25'
                        : 'border-[var(--border)] opacity-80 hover:opacity-100'
                    }`}
                    onClick={() => setSelectedId(img.id)}
                  >
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${img.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage(img.id);
                      }}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-[var(--text-1)] text-[var(--bg-window)] flex items-center justify-center opacity-85 hover:opacity-100"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => addMoreRef.current?.click()}
                className="shrink-0 w-16 h-16 rounded-control border border-dashed border-[var(--border-strong)] bg-[var(--bg-inset)] hover:bg-[var(--bg-hover)] text-[var(--text-2)] flex flex-col items-center justify-center gap-0.5 text-xs transition-colors"
                aria-label="Add more images"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>

            {/* Live Preview Sheet */}
            {selectedImage && (
              <div className="crop-mark-sheet paper-sheet-shadow p-4 sm:p-5 space-y-4">
                <span className="crop-marks-bottom" aria-hidden="true" />

                {/* Preview Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                  <div className="min-w-0">
                    <div className="font-headline text-sm font-semibold text-[var(--text-1)] truncate max-w-[260px] sm:max-w-[360px]">
                      {selectedImage.name}
                    </div>
                    <div className="font-mono text-xs text-[var(--text-3)] tabular-nums mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="whitespace-nowrap">
                        {selectedImage.width} × {selectedImage.height} px · {formatFileSize(selectedImage.size)}
                      </span>
                      {previewResult && (
                        <span className="whitespace-nowrap">
                          {'→ '}
                          <span className="text-[var(--text-1)] font-semibold">
                            {previewResult.outputWidth} × {previewResult.outputHeight} px · {formatFileSize(previewResult.outputSize)}
                          </span>{' '}
                          <span
                            className={
                              sizeDeltaPct <= 0
                                ? 'text-[var(--success-fg)] font-semibold'
                                : 'text-[var(--warning-fg)] font-semibold'
                            }
                          >
                            ({sizeDeltaPct > 0 ? `+${sizeDeltaPct}%` : `${sizeDeltaPct}%`})
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowOriginal((v) => !v)}
                      className={`h-8 px-2.5 rounded-control border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        showOriginal
                          ? 'bg-[var(--text-1)] text-[var(--bg-window)] border-[var(--text-1)]'
                          : 'bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)] hover:text-[var(--text-1)]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{showOriginal ? 'Viewing original' : 'Compare original'}</span>
                    </button>
                  </div>
                </div>

                {/* Image Viewport */}
                <div className="relative bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-control min-h-[240px] max-h-[420px] flex items-center justify-center overflow-hidden p-3">
                  <img
                    src={showOriginal || !previewResult ? selectedImage.previewUrl : previewResult.url}
                    alt={showOriginal ? 'Original preview' : 'Processed preview'}
                    className="max-h-[388px] w-auto max-w-full object-contain rounded-sm"
                  />
                  {isPreviewLoading && (
                    <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-control bg-[var(--bg-card)] border border-[var(--border)] font-mono text-xs text-[var(--text-2)] inline-flex items-center gap-1.5">
                      <Loader2 className="w-3 h-3 animate-spin text-[var(--accent-text)]" />
                      Rendering
                    </span>
                  )}
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-control bg-[var(--bg-card)] border border-[var(--border)] font-mono text-xs text-[var(--text-2)]">
                    {showOriginal ? 'ORIGINAL' : `AFTER · ${getShortFormatLabel(effectiveMime)}`}
                  </span>
                </div>
              </div>
            )}

            {/* Mode Controls Panel (flat archival hairline sections) */}
            <div className="border-t border-[var(--border)] pt-6 space-y-6">
              {/* RESIZE CONTROLS */}
              {activeMode === 'resize' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'percent', label: 'Percent' },
                        { id: 'pixels', label: 'Exact pixels' },
                        { id: 'maxEdge', label: 'Max edge' },
                        { id: 'none', label: 'Original size' },
                      ] as { id: ResizeMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateOption('resizeMode', m.id)}
                        className={`h-9 px-3 rounded-control font-label text-label-md transition-colors border ${
                          options.resizeMode === m.id
                            ? 'bg-[var(--text-1)] text-[var(--bg-window)] border-[var(--text-1)] font-semibold'
                            : 'bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)] hover:text-[var(--text-1)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {options.resizeMode === 'percent' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label htmlFor="img-scale-percent" className="text-body-sm font-medium text-[var(--text-1)]">
                          Scale percentage
                        </label>
                        <span className="font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
                          {options.scalePercent}%
                        </span>
                      </div>
                      <input
                        id="img-scale-percent"
                        type="range"
                        min={10}
                        max={200}
                        step={5}
                        value={options.scalePercent}
                        onChange={(e) => updateOption('scalePercent', Number(e.target.value))}
                        className="w-full accent-[var(--primary)]"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {[25, 50, 75, 100, 150, 200].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => updateOption('scalePercent', pct)}
                            className={`h-8 px-2.5 rounded-control border font-mono text-xs tabular-nums transition-colors ${
                              options.scalePercent === pct
                                ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--accent-text)] font-semibold'
                                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text-1)]'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {options.resizeMode === 'pixels' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                        <div className="space-y-1">
                          <label htmlFor="img-target-w" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                            Width (px)
                          </label>
                          <input
                            id="img-target-w"
                            type="number"
                            min={1}
                            max={12000}
                            value={options.targetWidth ?? ''}
                            onChange={(e) => {
                              const w = e.target.value ? Number(e.target.value) : undefined;
                              setOptions((prev) => ({
                                ...prev,
                                targetWidth: w,
                                targetHeight:
                                  prev.lockAspectRatio && w && selectedImage
                                    ? Math.max(1, Math.round((w * selectedImage.height) / selectedImage.width))
                                    : prev.targetHeight,
                              }));
                            }}
                            className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 font-mono text-sm text-[var(--text-1)] tabular-nums focus:outline-none focus:border-[var(--primary)]"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => updateOption('lockAspectRatio', !options.lockAspectRatio)}
                          aria-label={options.lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                          title={options.lockAspectRatio ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                          className={`h-10 px-3 rounded-control border flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                            options.lockAspectRatio
                              ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--accent-text)]'
                              : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-2)]'
                          }`}
                        >
                          {options.lockAspectRatio ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          <span className="sm:hidden">Lock ratio</span>
                        </button>

                        <div className="space-y-1">
                          <label htmlFor="img-target-h" className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                            Height (px)
                          </label>
                          <input
                            id="img-target-h"
                            type="number"
                            min={1}
                            max={12000}
                            value={options.targetHeight ?? ''}
                            onChange={(e) => {
                              const h = e.target.value ? Number(e.target.value) : undefined;
                              setOptions((prev) => ({
                                ...prev,
                                targetHeight: h,
                                targetWidth:
                                  prev.lockAspectRatio && h && selectedImage
                                    ? Math.max(1, Math.round((h * selectedImage.width) / selectedImage.height))
                                    : prev.targetWidth,
                              }));
                            }}
                            className="w-full h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 font-mono text-sm text-[var(--text-1)] tabular-nums focus:outline-none focus:border-[var(--primary)]"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                          Quick presets
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {RESIZE_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                setOptions((prev) => ({
                                  ...prev,
                                  resizeMode: 'pixels',
                                  targetWidth: preset.width,
                                  targetHeight: preset.height,
                                  lockAspectRatio: false,
                                }))
                              }
                              className="p-2.5 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-left transition-colors"
                            >
                              <div className="font-headline text-sm font-semibold text-[var(--text-1)]">
                                {preset.label}
                              </div>
                              <div className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                                {preset.detail}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {options.resizeMode === 'maxEdge' && (
                    <div className="space-y-2">
                      <label htmlFor="img-max-edge" className="text-body-sm font-medium text-[var(--text-1)] block">
                        Longest side limit (px)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          id="img-max-edge"
                          type="number"
                          min={64}
                          max={12000}
                          value={options.maxEdge}
                          onChange={(e) => updateOption('maxEdge', Math.max(16, Number(e.target.value) || 1920))}
                          className="w-36 h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 font-mono text-sm text-[var(--text-1)] tabular-nums"
                        />
                        {[800, 1280, 1920, 2560, 3840].map((px) => (
                          <button
                            key={px}
                            type="button"
                            onClick={() => updateOption('maxEdge', px)}
                            className={`h-9 px-2.5 rounded-control border font-mono text-xs tabular-nums ${
                              options.maxEdge === px
                                ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--accent-text)] font-semibold'
                                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-2)]'
                            }`}
                          >
                            {px}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {options.resizeMode !== 'none' && options.resizeMode !== 'percent' && (
                    <label className="inline-flex items-center gap-2.5 text-body-sm text-[var(--text-2)] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={options.neverUpscale}
                        onChange={(e) => updateOption('neverUpscale', e.target.checked)}
                        className="w-4 h-4 accent-[var(--primary)] rounded"
                      />
                      <span>Do not enlarge images smaller than the target</span>
                    </label>
                  )}
                </div>
              )}

              {/* COMPRESS CONTROLS */}
              {activeMode === 'compress' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateOption('enableTargetSize', false)}
                      className={`h-9 px-3.5 rounded-control border font-label text-label-md transition-colors ${
                        !options.enableTargetSize
                          ? 'bg-[var(--text-1)] text-[var(--bg-window)] border-[var(--text-1)] font-semibold'
                          : 'bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)]'
                      }`}
                    >
                      Quality slider
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOptions((prev) => ({
                          ...prev,
                          enableTargetSize: true,
                          outputFormat: prev.outputFormat === 'image/png' ? 'image/webp' : prev.outputFormat,
                        }));
                      }}
                      className={`h-9 px-3.5 rounded-control border font-label text-label-md transition-colors ${
                        options.enableTargetSize
                          ? 'bg-[var(--text-1)] text-[var(--bg-window)] border-[var(--text-1)] font-semibold'
                          : 'bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)]'
                      }`}
                    >
                      Target file size (KB)
                    </button>
                  </div>

                  {!options.enableTargetSize ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label htmlFor="img-quality" className="text-body-sm font-medium text-[var(--text-1)]">
                          Compression quality
                        </label>
                        <span className="font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
                          {options.quality}%
                        </span>
                      </div>
                      <input
                        id="img-quality"
                        type="range"
                        min={10}
                        max={100}
                        step={1}
                        value={options.quality}
                        onChange={(e) => updateOption('quality', Number(e.target.value))}
                        className="w-full accent-[var(--primary)]"
                      />
                      <div className="flex justify-between font-mono text-xs text-[var(--text-3)]">
                        <span>Smallest file</span>
                        <span>Balanced (75–85)</span>
                        <span>Highest detail</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label htmlFor="img-target-kb" className="text-body-sm font-medium text-[var(--text-1)] block">
                        Target max size per image (KB)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          id="img-target-kb"
                          type="number"
                          min={10}
                          max={20000}
                          value={options.targetSizeKB}
                          onChange={(e) => updateOption('targetSizeKB', Math.max(10, Number(e.target.value) || 200))}
                          className="w-32 h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 font-mono text-sm text-[var(--text-1)] tabular-nums"
                        />
                        {TARGET_KB_PRESETS.map((kb) => (
                          <button
                            key={kb}
                            type="button"
                            onClick={() => updateOption('targetSizeKB', kb)}
                            className={`h-9 px-2.5 rounded-control border font-mono text-xs tabular-nums ${
                              options.targetSizeKB === kb
                                ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--accent-text)] font-semibold'
                                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-2)]'
                            }`}
                          >
                            {kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`}
                          </button>
                        ))}
                      </div>
                      {previewResult?.targetReached === false && (
                        <p className="text-caption text-[var(--warning-fg)]">
                          Couldn’t quite hit {options.targetSizeKB} KB at this format. Try switching output to WebP or reducing scale.
                        </p>
                      )}
                    </div>
                  )}

                  {effectiveMime === 'image/png' && (
                    <div className="p-3.5 rounded-control bg-[var(--warning-bg)] border border-[var(--warning-fg)]/25 text-[var(--warning-fg)] flex flex-wrap items-center justify-between gap-3 text-caption">
                      <span>PNG is lossless, so quality sliders won’t shrink photos much.</span>
                      <button
                        type="button"
                        onClick={() => updateOption('outputFormat', 'image/webp')}
                        className="px-2.5 py-1 rounded-control bg-[var(--bg-card)] text-[var(--text-1)] border border-[var(--border)] font-semibold text-xs hover:bg-[var(--bg-hover)]"
                      >
                        Switch to WebP
                      </button>
                    </div>
                  )}

                  <p className="font-mono text-xs text-[var(--text-3)]">
                    EXIF, camera model, and GPS location tags are stripped automatically during re-encoding.
                  </p>
                </div>
              )}

              {/* CONVERT CONTROLS */}
              {activeMode === 'convert' && (
                <div className="space-y-5">
                  {/* One-click popular conversion pills */}
                  <div className="space-y-2">
                    <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                      Quick conversions
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CONVERSION_SHORTCUTS.map((sc) => (
                        <button
                          key={sc.label}
                          type="button"
                          onClick={() =>
                            setOptions((prev) => ({
                              ...prev,
                              outputFormat: sc.format,
                              quality: sc.quality ?? prev.quality,
                            }))
                          }
                          className={`h-8 px-2.5 rounded-control border text-xs font-medium transition-colors ${
                            options.outputFormat === sc.format
                              ? 'border-[var(--primary)] bg-[var(--accent-tint)] text-[var(--accent-text)] font-semibold'
                              : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/jpg-to-pdf', {
                            state: { initialFiles: images.map((i) => i.file) },
                          })
                        }
                        className="h-8 px-2.5 rounded-control border border-[var(--border)] bg-[var(--bg-card)] text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        Save as PDF →
                      </button>
                    </div>
                  </div>

                  {/* Output Format Grid */}
                  <div className="space-y-2">
                    <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                      Output format
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'image/jpeg', label: 'JPG', hint: 'Smallest photos', supported: true },
                          { id: 'image/png', label: 'PNG', hint: 'Lossless + alpha', supported: true },
                          { id: 'image/webp', label: 'WebP', hint: 'Modern web size', supported: true },
                          { id: 'image/avif', label: 'AVIF', hint: avifSupported ? 'Next-gen compact' : 'Unsupported here', supported: avifSupported },
                          { id: 'image/bmp', label: 'BMP', hint: '24-bit bitmap', supported: true },
                          { id: 'image/x-icon', label: 'ICO', hint: 'Favicon bundle', supported: true },
                          { id: 'original', label: 'Keep same', hint: 'Match source', supported: true },
                        ] as { id: OutputImageFormat; label: string; hint: string; supported: boolean }[]
                      ).map((fmt) => {
                        const isActive = options.outputFormat === fmt.id;
                        return (
                          <button
                            key={fmt.id}
                            type="button"
                            disabled={!fmt.supported}
                            onClick={() => fmt.supported && updateOption('outputFormat', fmt.id)}
                            className={`p-3 rounded-control border text-left transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                              isActive
                                ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--text-1)]'
                                : 'bg-[var(--bg-card)] border-[var(--border)] hover:bg-[var(--bg-hover)]'
                            }`}
                          >
                            <div className="font-headline text-sm font-bold">{fmt.label}</div>
                            <div className="font-caption text-xs text-[var(--text-2)]">{fmt.hint}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* ICO multi-size selector */}
                  {effectiveMime === 'image/x-icon' && (
                    <div className="space-y-2">
                      <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                        Included favicon sizes (px)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {ICO_SIZE_OPTIONS.map((sz) => {
                          const checked = options.icoSizes.includes(sz);
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => {
                                const next = checked
                                  ? options.icoSizes.filter((v) => v !== sz)
                                  : [...options.icoSizes, sz].sort((a, b) => a - b);
                                if (next.length > 0) updateOption('icoSizes', next);
                              }}
                              className={`h-8 px-2.5 rounded-control border font-mono text-xs tabular-nums transition-colors ${
                                checked
                                  ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--accent-text)] font-semibold'
                                  : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-2)]'
                              }`}
                            >
                              {sz}×{sz}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-caption text-[var(--text-3)]">
                        Packages selected square PNG frames into a single Windows or browser .ico file.
                      </p>
                    </div>
                  )}

                  {/* Background fill for non-alpha outputs (JPG / BMP) */}
                  {needsOpaqueBackground(effectiveMime) && (
                    <div className="space-y-2">
                      <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                        Transparency background fill
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {BG_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() => updateOption('backgroundColor', sw.hex)}
                            className={`h-9 px-3 rounded-control border flex items-center gap-2 text-xs font-medium transition-colors ${
                              options.backgroundColor.toLowerCase() === sw.hex.toLowerCase()
                                ? 'border-[var(--primary)] bg-[var(--accent-tint)] text-[var(--text-1)] font-semibold'
                                : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-2)]'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-sm border border-[var(--border-strong)] shrink-0"
                              style={{ backgroundColor: sw.hex }}
                              aria-hidden="true"
                            />
                            <span>{sw.label}</span>
                          </button>
                        ))}
                        <label className="h-9 px-2.5 rounded-control border border-[var(--border)] bg-[var(--bg-card)] flex items-center gap-2 text-xs text-[var(--text-2)] cursor-pointer">
                          <span>Custom</span>
                          <input
                            type="color"
                            value={options.backgroundColor}
                            onChange={(e) => updateOption('backgroundColor', e.target.value)}
                            className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                            aria-label="Custom background fill color"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Quality slider for lossy formats (JPG / WebP / AVIF) */}
                  {isLossyFormat(effectiveMime) && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label htmlFor="img-conv-quality" className="text-body-sm font-medium text-[var(--text-1)]">
                          Output quality
                        </label>
                        <span className="font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
                          {options.quality}%
                        </span>
                      </div>
                      <input
                        id="img-conv-quality"
                        type="range"
                        min={20}
                        max={100}
                        value={options.quality}
                        onChange={(e) => updateOption('quality', Number(e.target.value))}
                        className="w-full accent-[var(--primary)]"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* EDIT & CROP CONTROLS */}
              {activeMode === 'edit' && (
                <div className="space-y-6">
                  {/* Rotate & Flip */}
                  <div className="space-y-2">
                    <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                      Rotate &amp; flip
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          updateOption('rotation', (((options.rotation + 270) % 360) as 0 | 90 | 180 | 270))
                        }
                        leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                      >
                        -90°
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          updateOption('rotation', (((options.rotation + 90) % 360) as 0 | 90 | 180 | 270))
                        }
                        leftIcon={<RotateCw className="w-3.5 h-3.5" />}
                      >
                        +90°
                      </Button>
                      <Button
                        variant={options.flipHorizontal ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => updateOption('flipHorizontal', !options.flipHorizontal)}
                        leftIcon={<FlipHorizontal2 className="w-3.5 h-3.5" />}
                      >
                        Flip H
                      </Button>
                      <Button
                        variant={options.flipVertical ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => updateOption('flipVertical', !options.flipVertical)}
                        leftIcon={<FlipVertical2 className="w-3.5 h-3.5" />}
                      >
                        Flip V
                      </Button>
                    </div>
                  </div>

                  {/* Crop Ratio & Edge Trim */}
                  <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
                    <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                      Crop ratio
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CROP_RATIOS.map((ratio) => (
                        <button
                          key={ratio.id}
                          type="button"
                          onClick={() => updateOption('cropPreset', ratio.id as CropPreset)}
                          className={`h-8 px-3 rounded-control border font-mono text-xs transition-colors ${
                            options.cropPreset === ratio.id
                              ? 'bg-[var(--text-1)] text-[var(--bg-window)] border-[var(--text-1)] font-semibold'
                              : 'bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)] hover:text-[var(--text-1)]'
                          }`}
                        >
                          {ratio.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-caption">
                        <label htmlFor="img-crop-inset" className="text-[var(--text-2)]">
                          Trim outer edges
                        </label>
                        <span className="font-mono text-xs text-[var(--text-1)] tabular-nums">
                          {options.cropInsetPercent}%
                        </span>
                      </div>
                      <input
                        id="img-crop-inset"
                        type="range"
                        min={0}
                        max={30}
                        value={options.cropInsetPercent}
                        onChange={(e) => updateOption('cropInsetPercent', Number(e.target.value))}
                        className="w-full accent-[var(--primary)]"
                      />
                    </div>
                  </div>

                  {/* Color & Tone Adjustments */}
                  <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)]">
                        Tone &amp; filters
                      </span>
                      <button
                        type="button"
                        onClick={() => updateOption('adjustments', { ...DEFAULT_ADJUSTMENTS })}
                        className="text-xs font-medium text-[var(--accent-text)] hover:underline"
                      >
                        Reset
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                      <div className="space-y-1">
                        <div className="flex justify-between text-caption">
                          <label htmlFor="adj-brightness" className="text-[var(--text-2)]">Brightness</label>
                          <span className="font-mono text-xs tabular-nums text-[var(--text-1)]">{options.adjustments.brightness}%</span>
                        </div>
                        <input
                          id="adj-brightness"
                          type="range"
                          min={50}
                          max={150}
                          value={options.adjustments.brightness}
                          onChange={(e) => updateAdjustment('brightness', Number(e.target.value))}
                          className="w-full accent-[var(--primary)]"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-caption">
                          <label htmlFor="adj-contrast" className="text-[var(--text-2)]">Contrast</label>
                          <span className="font-mono text-xs tabular-nums text-[var(--text-1)]">{options.adjustments.contrast}%</span>
                        </div>
                        <input
                          id="adj-contrast"
                          type="range"
                          min={50}
                          max={150}
                          value={options.adjustments.contrast}
                          onChange={(e) => updateAdjustment('contrast', Number(e.target.value))}
                          className="w-full accent-[var(--primary)]"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-caption">
                          <label htmlFor="adj-saturation" className="text-[var(--text-2)]">Saturation</label>
                          <span className="font-mono text-xs tabular-nums text-[var(--text-1)]">{options.adjustments.saturation}%</span>
                        </div>
                        <input
                          id="adj-saturation"
                          type="range"
                          min={0}
                          max={200}
                          value={options.adjustments.saturation}
                          onChange={(e) => updateAdjustment('saturation', Number(e.target.value))}
                          className="w-full accent-[var(--primary)]"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-caption">
                          <label htmlFor="adj-blur" className="text-[var(--text-2)]">Blur</label>
                          <span className="font-mono text-xs tabular-nums text-[var(--text-1)]">{options.adjustments.blur} px</span>
                        </div>
                        <input
                          id="adj-blur"
                          type="range"
                          min={0}
                          max={10}
                          step={0.5}
                          value={options.adjustments.blur}
                          onChange={(e) => updateAdjustment('blur', Number(e.target.value))}
                          className="w-full accent-[var(--primary)]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {(
                        [
                          { key: 'grayscale', label: 'Grayscale' },
                          { key: 'sepia', label: 'Sepia' },
                          { key: 'invert', label: 'Invert' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => updateAdjustment(f.key, !options.adjustments[f.key])}
                          className={`h-8 px-3 rounded-control border text-xs font-medium transition-colors ${
                            options.adjustments[f.key]
                              ? 'bg-[var(--accent-tint)] border-[var(--primary)] text-[var(--accent-text)] font-semibold'
                              : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-2)]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Text Watermark */}
                  <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
                    <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-3)] block">
                      Text watermark (optional)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2.5">
                      <input
                        type="text"
                        placeholder="e.g. © Studio, DRAFT, Sample"
                        value={options.watermark.text}
                        onChange={(e) =>
                          updateOption('watermark', { ...options.watermark, text: e.target.value })
                        }
                        className="h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 text-body-sm text-[var(--text-1)] placeholder:text-[var(--text-3)] focus:outline-none focus:border-[var(--primary)]"
                      />
                      <select
                        value={options.watermark.position}
                        onChange={(e) =>
                          updateOption('watermark', {
                            ...options.watermark,
                            position: e.target.value as WatermarkPosition,
                          })
                        }
                        aria-label="Watermark position"
                        className="h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 text-caption text-[var(--text-1)]"
                      >
                        {WATERMARK_POSITIONS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <label className="h-10 px-3 rounded-control bg-[var(--bg-card)] border border-[var(--border-strong)]/60 flex items-center gap-2 text-xs text-[var(--text-2)] cursor-pointer">
                        <span>Ink</span>
                        <input
                          type="color"
                          value={options.watermark.color}
                          onChange={(e) =>
                            updateOption('watermark', { ...options.watermark, color: e.target.value })
                          }
                          aria-label="Watermark color"
                          className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Primary Export Bar */}
            <div className="pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
              <Button variant="ghost" size="md" onClick={handleResetAll} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
                Start over
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                {images.length === 1 && isShareSupported() && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleShareSingle}
                    disabled={!previewResult}
                    leftIcon={<Share2 className="w-4 h-4" />}
                  >
                    Share
                  </Button>
                )}

                {images.length === 1 ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleDownloadSingle}
                    disabled={!previewResult || isPreviewLoading}
                    leftIcon={<Download className="w-4 h-4" />}
                  >
                    Download {getShortFormatLabel(effectiveMime)}
                    {previewResult ? ` (${formatFileSize(previewResult.outputSize)})` : ''}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    isLoading={isProcessingBatch}
                    onClick={handleProcessBatchZip}
                    leftIcon={<Archive className="w-4 h-4" />}
                  >
                    Process &amp; download ZIP ({images.length})
                  </Button>
                )}
              </div>
            </div>

            {/* Batch Output Summary */}
            {batchResults && batchResults.length > 0 && (
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center gap-2 text-caption font-medium text-[var(--success-fg)]">
                  <Check className="w-4 h-4" />
                  <span>{batchResults.length} images processed and packaged into ZIP.</span>
                </div>
                <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border)]">
                  {batchResults.map((res) => (
                    <div key={res.id} className="py-2.5 flex items-center justify-between gap-3 text-caption">
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--text-1)] truncate">{res.outputName}</div>
                        <div className="font-mono text-xs text-[var(--text-3)] tabular-nums">
                          {res.sourceWidth}×{res.sourceHeight} → {res.outputWidth}×{res.outputHeight} · {formatFileSize(res.sourceSize)} → {formatFileSize(res.outputSize)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadFile(res.blob, res.outputName, res.outputFormat)}
                        className="h-8 px-2.5 rounded-control border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-1)] shrink-0 inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
