import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Image as ImageIcon, 
  ArrowUp, 
  ArrowDown, 
  Trash2, 
  RotateCw, 
  Crop, 
  Camera, 
  GripVertical,
  Plus
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { convertImagesToPDF, ImageToPDFOptions } from '../services/pdf/images';
import { validateImageFile } from '../utils/fileValidation';
import { downloadFile, shareOrDownloadFile } from '../utils/download';
import { useObjectUrls } from '../hooks/useObjectUrls';
import { rotateImageFile, autoCropEdges } from '../utils/imageProcessing';
import { strings } from '../i18n/strings';

interface ImageItem {
  id: string;
  file: File;
  previewUrl: string;
}

export const JPGToPDF: React.FC = () => {
  const location = useLocation();
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState<number>(20);

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [pointerDragIndex, setPointerDragIndex] = useState<number | null>(null);
  const { createUrl, revokeUrl, revokeAll } = useObjectUrls();
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleImagesSelected = (newFiles: File[]) => {
    const valid: ImageItem[] = [];
    for (const f of newFiles) {
      const val = validateImageFile(f);
      if (val.valid) {
        valid.push({
          id: `${f.name}-${Date.now()}-${Math.random()}`,
          file: f,
          previewUrl: createUrl(f),
        });
      }
    }
    setImages(prev => [...prev, ...valid]);
  };

  const handleCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleImagesSelected(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleImagesSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

  const handleRemoveImage = (id: string) => {
    setImages(prev => {
      const item = prev.find(i => i.id === id);
      if (item) revokeUrl(item.previewUrl);
      return prev.filter(i => i.id !== id);
    });
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    setImages(prev => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const handleMoveDown = (index: number) => {
    if (index === images.length - 1) return;
    setImages(prev => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const handlePointerDown = (e: React.PointerEvent, index: number) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setPointerDragIndex(index);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointerDragIndex === null) return;
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const tileEl = elements.find((el) => el.getAttribute('data-image-index') !== null);
    if (tileEl) {
      const targetIdx = parseInt(tileEl.getAttribute('data-image-index') || '-1', 10);
      if (targetIdx >= 0 && targetIdx !== pointerDragIndex && targetIdx < images.length) {
        setImages(prev => {
          const updated = [...prev];
          const [moved] = updated.splice(pointerDragIndex, 1);
          updated.splice(targetIdx, 0, moved);
          return updated;
        });
        setPointerDragIndex(targetIdx);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setPointerDragIndex(null);
  };

  const handleRotateImage = async (index: number) => {
    const item = images[index];
    try {
      const rotated = await rotateImageFile(item.file, 90);
      revokeUrl(item.previewUrl);
      const newUrl = createUrl(rotated);
      setImages(prev => prev.map((img, i) => i === index ? { ...img, file: rotated, previewUrl: newUrl } : img));
    } catch {
      // Keep original on failure
    }
  };

  const handleCropEdges = async (index: number) => {
    const item = images[index];
    try {
      const cropped = await autoCropEdges(item.file);
      revokeUrl(item.previewUrl);
      const newUrl = createUrl(cropped);
      setImages(prev => prev.map((img, i) => i === index ? { ...img, file: cropped, previewUrl: newUrl } : img));
    } catch {
      // Keep original on failure
    }
  };

  const handleConvert = async () => {
    if (images.length === 0) {
      setErrorMessage('Please add at least one image.');
      return;
    }

    setStatus('processing');
    setProgress(10);

    try {
      const options: ImageToPDFOptions = {
        pageSize,
        orientation,
        margin,
      };

      const result = await convertImagesToPDF(
        images.map(i => i.file),
        options,
        (curr, tot) => setProgress(Math.round((curr / tot) * 100))
      );

      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to convert images to PDF.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes) return;
    downloadFile(outputBytes, 'converted_images.pdf');
  };

  const handleShare = async () => {
    if (!outputBytes) return;
    await shareOrDownloadFile(outputBytes, 'converted_images.pdf', 'application/pdf');
  };

  const handleReset = () => {
    revokeAll();
    setImages([]);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="JPG to PDF"
      description="Convert JPG, PNG, and WebP photos or camera scans into a print-ready PDF document."
      iconName="Image"
    >
      {/* Hidden camera input supporting mobile environment camera capture */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleCameraCapture}
        aria-label="Capture document photo with camera"
      />

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Embedding images into PDF..."
          subText="Calculating dimension ratios and embedding binary streams in memory."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename="converted_images.pdf"
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onShare={handleShare}
          onReset={handleReset}
          downloadLabel="Download Converted PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleConvert}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && images.length === 0 && (
        <div className="space-y-4">
          <FileDropzone
            onFilesSelected={handleImagesSelected}
            accept="image/jpeg,image/png,image/webp,image/*"
            multiple={true}
            title="Select images to convert"
            description="Drop JPG, PNG, or WebP images here to assemble into a PDF."
          />

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              data-testid="scan-with-camera-button"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-mac-accent text-white font-medium text-xs shadow-md hover:opacity-90 active:scale-98 transition-all flex items-center gap-2"
            >
              <Camera className="w-4 h-4 stroke-[2]" />
              <span>{strings.jpgToPdf.scanWithCamera}</span>
            </button>
          </div>
        </div>
      )}

      {status === 'idle' && images.length > 0 && (
        <div className="space-y-6">
          {/* Controls Config Box */}
          <div className="bg-surface rounded-card border border-border p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 shadow-subtle">
            {/* Page Size */}
            <div>
              <label className="block text-xs font-semibold text-main mb-1.5">
                Page Size
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                {(['a4', 'letter', 'fit'] as const).map(size => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPageSize(size)}
                    className={`min-h-[38px] flex-1 text-xs py-1 rounded font-medium capitalize transition-colors ${
                      pageSize === size ? 'bg-surface text-main shadow-subtle' : 'text-secondary hover:text-main'
                    }`}
                  >
                    {size === 'fit' ? 'Fit Image' : size.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Orientation */}
            <div>
              <label className="block text-xs font-semibold text-main mb-1.5">
                Orientation
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                <button
                  type="button"
                  disabled={pageSize === 'fit'}
                  onClick={() => setOrientation('portrait')}
                  className={`min-h-[38px] flex-1 text-xs py-1 rounded font-medium transition-colors ${
                    orientation === 'portrait' ? 'bg-surface text-main shadow-subtle' : 'text-secondary hover:text-main'
                  } disabled:opacity-30`}
                >
                  Portrait
                </button>
                <button
                  type="button"
                  disabled={pageSize === 'fit'}
                  onClick={() => setOrientation('landscape')}
                  className={`min-h-[38px] flex-1 text-xs py-1 rounded font-medium transition-colors ${
                    orientation === 'landscape' ? 'bg-surface text-main shadow-subtle' : 'text-secondary hover:text-main'
                  } disabled:opacity-30`}
                >
                  Landscape
                </button>
              </div>
            </div>

            {/* Margins */}
            <div>
              <label className="block text-xs font-semibold text-main mb-1.5">
                Margins
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                {[
                  { label: 'None', val: 0 },
                  { label: 'Small', val: 20 },
                  { label: 'Normal', val: 40 },
                ].map(m => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => setMargin(m.val)}
                    className={`min-h-[38px] flex-1 text-xs py-1 rounded font-medium transition-colors ${
                      margin === m.val ? 'bg-surface text-main shadow-subtle' : 'text-secondary hover:text-main'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Image Order Grid / List with Camera Multi-Capture */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {images.length} Image{images.length === 1 ? '' : 's'} Selected
              </h4>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  data-testid="camera-add-more-button"
                  className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-mac-accent/10 hover:bg-mac-accent/20 text-mac-accent text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Camera className="w-3.5 h-3.5 stroke-[2]" />
                  <span>Scan another page</span>
                </button>

                <FileDropzone
                  onFilesSelected={handleImagesSelected}
                  accept="image/jpeg,image/png,image/webp,image/*"
                  multiple={true}
                  title="Add More"
                  description=""
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  data-image-index={idx}
                  className={`group relative bg-surface rounded-card border border-border overflow-hidden shadow-subtle flex flex-col justify-between transition-all ${
                    pointerDragIndex === idx ? 'ring-2 ring-mac-accent shadow-lg scale-[1.02]' : ''
                  }`}
                >
                  {/* Top Bar with Number & Touch Drag Handle */}
                  <div className="absolute top-1.5 left-1.5 right-1.5 z-10 flex items-center justify-between">
                    <div className="text-xs font-semibold tabular-nums bg-surface/90 text-text-1 px-1.5 py-0.5 rounded border border-border shadow-xs">
                      #{idx + 1}
                    </div>

                    <div
                      onPointerDown={(e) => handlePointerDown(e, idx)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center bg-surface/90 rounded border border-border text-muted hover:text-main cursor-grab active:cursor-grabbing touch-none shadow-xs"
                      title="Drag to reorder"
                      aria-label={`Drag image ${idx + 1} to reorder`}
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Thumbnail */}
                  <div className="aspect-square p-2 flex items-center justify-center bg-surface-muted/60 mt-6 sm:mt-5">
                    <img src={img.previewUrl} alt={img.file.name} className="max-h-full max-w-full object-contain" />
                  </div>

                  {/* Per-Image Action Toolbar with >= 44px Touch Targets */}
                  <div className="p-1 bg-surface border-t border-border flex items-center justify-around text-secondary">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveUp(idx)}
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1 hover:text-main disabled:opacity-20 rounded hover:bg-surface-muted transition-colors"
                      title="Move Earlier"
                      aria-label={`Move image ${idx + 1} earlier`}
                    >
                      <ArrowUp className="w-4 h-4 stroke-[2]" />
                    </button>

                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => handleMoveDown(idx)}
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1 hover:text-main disabled:opacity-20 rounded hover:bg-surface-muted transition-colors"
                      title="Move Later"
                      aria-label={`Move image ${idx + 1} later`}
                    >
                      <ArrowDown className="w-4 h-4 stroke-[2]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRotateImage(idx)}
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1 hover:text-mac-accent rounded hover:bg-surface-muted transition-colors"
                      title="Rotate 90°"
                      aria-label={`Rotate image ${idx + 1} 90 degrees`}
                    >
                      <RotateCw className="w-4 h-4 stroke-[2]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCropEdges(idx)}
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1 hover:text-mac-accent rounded hover:bg-surface-muted transition-colors"
                      title="Auto crop edges"
                      aria-label={`Auto crop edges on image ${idx + 1}`}
                    >
                      <Crop className="w-4 h-4 stroke-[2]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveImage(img.id)}
                      className="min-h-[44px] min-w-[36px] flex items-center justify-center p-1 hover:text-danger rounded hover:bg-danger/10 transition-colors"
                      title="Remove"
                      aria-label={`Remove image ${idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4 stroke-[1.8]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sticky Bottom Action Bar on Mobile */}
          <div className="max-[700px]:fixed max-[700px]:bottom-0 max-[700px]:left-0 max-[700px]:right-0 max-[700px]:p-3 max-[700px]:bg-white/95 max-[700px]:dark:bg-[#1E1E1E]/95 max-[700px]:backdrop-blur-md max-[700px]:border-t max-[700px]:border-mac-separator max-[700px]:z-30 max-[700px]:shadow-lg sm:static sm:bg-transparent sm:border-t sm:border-border sm:py-4 flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Clear All
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleConvert}
              data-testid="generate-pdf-button"
              className="min-h-[44px]"
              leftIcon={<ImageIcon className="w-4 h-4" />}
            >
              Generate PDF ({images.length} Images)
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
