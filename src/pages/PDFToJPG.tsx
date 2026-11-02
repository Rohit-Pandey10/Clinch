import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FileImage, Download, Archive, RefreshCw } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingError } from '../components/processing/ProcessingError';
import { convertPDFToImages, packageImagesAsZip, RenderedPageImage } from '../services/pdf/images';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';
import { formatFileSize } from '../utils/formatFileSize';

export const PDFToJPG: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.9);
  const [scale, setScale] = useState<number>(1.5);

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [renderedImages, setRenderedImages] = useState<RenderedPageImage[]>([]);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

  const handleConvert = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(5);

    try {
      const results = await convertPDFToImages(
        file,
        format,
        quality,
        scale,
        (curr, tot) => setProgress(Math.round((curr / tot) * 100))
      );

      setRenderedImages(results);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to render PDF pages into images.');
      setStatus('error');
    }
  };

  const handleDownloadSingle = (image: RenderedPageImage) => {
    if (!file) return;
    const ext = format === 'image/jpeg' ? 'jpg' : 'png';
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(image.blob, `${baseName}_page_${image.pageNumber}.${ext}`, format);
  };

  const handleDownloadZip = async () => {
    if (!file || renderedImages.length === 0) return;
    const ext = format === 'image/jpeg' ? 'jpg' : 'png';
    const baseName = file.name.replace(/\.pdf$/i, '');
    const zipBlob = await packageImagesAsZip(renderedImages, baseName, ext);
    downloadFile(zipBlob, `${baseName}_all_images.zip`, 'application/zip');
  };

  const handleReset = () => {
    setFile(null);
    setRenderedImages([]);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="PDF to JPG / PNG"
      description="Convert each page of your PDF document into crisp, high-resolution raster images with configurable scale and format."
      iconName="FileImage"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Rendering PDF pages to images..."
          subText="Rasterizing pages via PDF.js HTML5 canvas rendering."
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleConvert}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to convert to images"
          description="Drop any PDF document here to export all pages as JPG or PNG images."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          {/* Options */}
          <div className="bg-surface rounded-card border border-border p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-subtle">
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Output Format
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                <button
                  type="button"
                  onClick={() => setFormat('image/jpeg')}
                  className={`flex-1 text-xs py-1 rounded font-medium transition-colors ${
                    format === 'image/jpeg' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                  }`}
                >
                  JPG (Compact)
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('image/png')}
                  className={`flex-1 text-xs py-1 rounded font-medium transition-colors ${
                    format === 'image/png' ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                  }`}
                >
                  PNG (Lossless)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Resolution Quality
              </label>
              <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-btn border border-border">
                {[
                  { label: 'Standard (1x)', scaleVal: 1.0 },
                  { label: 'HD (1.5x)', scaleVal: 1.5 },
                  { label: 'Ultra (2x)', scaleVal: 2.0 },
                ].map(item => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setScale(item.scaleVal)}
                    className={`flex-1 text-xs py-1 rounded font-medium transition-colors ${
                      scale === item.scaleVal ? 'bg-surface text-primary shadow-subtle' : 'text-secondary hover:text-primary'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-end">
              <div className="text-xs text-secondary bg-surface-muted p-2 rounded border border-border">
                <div className="font-semibold text-primary truncate">{file.name}</div>
                <div>{formatFileSize(file.size)}</div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleConvert}
              leftIcon={<FileImage className="w-4 h-4" />}
            >
              Convert to Images
            </Button>
          </div>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-6">
          {/* Success Banner */}
          <div className="bg-surface rounded-card border border-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
            <div>
              <h3 className="text-base font-semibold text-primary">
                Conversion Complete! {renderedImages.length} Image{renderedImages.length === 1 ? '' : 's'} Generated
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                Download individual pages below or grab the entire package in a single ZIP.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleReset}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Convert Another
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleDownloadZip}
                leftIcon={<Archive className="w-4 h-4" />}
              >
                Download All (ZIP)
              </Button>
            </div>
          </div>

          {/* Gallery Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {renderedImages.map(img => (
              <div
                key={img.pageNumber}
                className="bg-surface rounded-card border border-border overflow-hidden shadow-subtle flex flex-col justify-between"
              >
                <div className="aspect-[3/4] p-3 flex items-center justify-center bg-surface-muted">
                  <img
                    src={img.dataUrl}
                    alt={`Page ${img.pageNumber}`}
                    className="max-h-full max-w-full object-contain shadow-xs"
                  />
                </div>

                <div className="p-2 border-t border-border flex items-center justify-between bg-surface">
                  <span className="text-xs font-semibold text-primary">
                    Page {img.pageNumber}
                  </span>

                  <button
                    onClick={() => handleDownloadSingle(img)}
                    className="p-1 text-secondary hover:text-accent rounded hover:bg-surface-muted transition-colors"
                    title="Download Page"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

