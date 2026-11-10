import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Image as ImageIcon, ArrowUp, ArrowDown, Trash2, FilePlus, Download } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { convertImagesToPDF, ImageToPDFOptions } from '../services/pdf/images';
import { validateImageFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';
import { useObjectUrls } from '../hooks/useObjectUrls';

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
  const { createUrl, revokeUrl, revokeAll } = useObjectUrls();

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

  const handleReset = () => {
    revokeAll();
    setImages([]);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="JPG to PDF"
      description="Convert JPG, PNG, and WebP images into a cleanly formatted, print-ready PDF document."
      iconName="Image"
    >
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
        <FileDropzone
          onFilesSelected={handleImagesSelected}
          accept="image/jpeg,image/png,image/webp,image/*"
          multiple={true}
          title="Select images to convert"
          description="Drop JPG, PNG, or WebP images here to assemble into a PDF."
        />
      )}

      {status === 'idle' && images.length > 0 && (
        <div className="space-y-6">
          {/* Controls Config Box */}
          <div className="bg-surface rounded-card border border-border p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-subtle">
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
                    className={`flex-1 text-xs py-1 rounded font-medium capitalize transition-colors ${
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
                  className={`flex-1 text-xs py-1 rounded font-medium transition-colors ${
                    orientation === 'portrait' ? 'bg-surface text-main shadow-subtle' : 'text-secondary hover:text-main'
                  } disabled:opacity-30`}
                >
                  Portrait
                </button>
                <button
                  type="button"
                  disabled={pageSize === 'fit'}
                  onClick={() => setOrientation('landscape')}
                  className={`flex-1 text-xs py-1 rounded font-medium transition-colors ${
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
                    className={`flex-1 text-xs py-1 rounded font-medium transition-colors ${
                      margin === m.val ? 'bg-surface text-main shadow-subtle' : 'text-secondary hover:text-main'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Image Order Grid / List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {images.length} Image{images.length === 1 ? '' : 's'} Selected
              </h4>

              <FileDropzone
                onFilesSelected={handleImagesSelected}
                accept="image/jpeg,image/png,image/webp,image/*"
                multiple={true}
                title="Add More"
                description=""
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  className="group relative bg-surface rounded-card border border-border overflow-hidden shadow-subtle flex flex-col justify-between"
                >
                  <div className="absolute top-1.5 left-1.5 z-10 text-[10px] font-bold bg-surface/90 text-main px-1.5 py-0.5 rounded border border-border">
                    #{idx + 1}
                  </div>

                  <div className="aspect-square p-2 flex items-center justify-center bg-surface-muted">
                    <img src={img.previewUrl} alt={img.file.name} className="max-h-full max-w-full object-contain" />
                  </div>

                  <div className="p-1 bg-surface border-t border-border flex items-center justify-between text-secondary">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveUp(idx)}
                        className="p-1 hover:text-main disabled:opacity-20 rounded hover:bg-surface-muted"
                        title="Move Earlier"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleMoveDown(idx)}
                        className="p-1 hover:text-main disabled:opacity-20 rounded hover:bg-surface-muted"
                        title="Move Later"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveImage(img.id)}
                      className="p-1 hover:text-red-600 rounded hover:bg-red-50"
                      title="Remove"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Footer */}
          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Clear All
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleConvert}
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

