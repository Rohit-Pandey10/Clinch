import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { RotateCw, RotateCcw, Download, RefreshCw, Check } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { FileCard } from '../components/common/FileCard';
import { PageGrid, PageGridItem } from '../components/pdf/PageGrid';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { renderAllPageThumbnails } from '../services/pdf/thumbnail';
import { rotatePDFPages } from '../services/pdf/rotate';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';

export const RotatePDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageGridItem[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading_preview' | 'ready' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    const validation = await validatePDFFile(selected);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Invalid PDF file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setStatus('loading_preview');

    try {
      const rendered = await renderAllPageThumbnails(selected, 180, (curr, tot) => {
        setProgress(Math.round((curr / tot) * 100));
      });

      setPages(rendered.map(p => ({
        ...p,
        id: `page-${p.pageNumber}`,
        rotation: 0,
      })));
      setStatus('ready');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to render PDF.');
      setStatus('error');
    }
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

  const handleRotatePage = (index: number) => {
    setPages(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        rotation: (updated[index].rotation + 90) % 360,
      };
      return updated;
    });
  };

  const handleRotateAll = (degreesToAdd: number) => {
    setPages(prev =>
      prev.map(p => ({
        ...p,
        rotation: (p.rotation + degreesToAdd + 360) % 360,
      }))
    );
  };

  const handleResetRotations = () => {
    setPages(prev => prev.map(p => ({ ...p, rotation: 0 })));
  };

  const handleSaveRotatedPDF = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(20);

    try {
      const rotationMap = new Map<number, number>();
      pages.forEach((p, index) => {
        if (p.rotation !== 0) {
          rotationMap.set(index, p.rotation);
        }
      });

      const result = await rotatePDFPages(file, rotationMap);
      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to rotate pages.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_rotated.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setOutputBytes(null);
    setStatus('idle');
  };

  const hasRotations = pages.some(p => p.rotation !== 0);

  return (
    <ToolLayout
      title="Rotate PDF Pages"
      description="Rotate individual pages or apply bulk 90°, 180°, or 270° orientation adjustments to your entire document."
      iconName="RotateCw"
    >
      {status === 'loading_preview' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Rendering page previews..."
          subText="Analyzing orientation and preparing interactive thumbnail controls."
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Applying rotation metadata..."
          subText="Updating PDF page orientation matrices in memory."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_rotated.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Rotated PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleSaveRotatedPDF}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to rotate"
          description="Upload a PDF document to adjust individual or document-wide page orientations."
        />
      )}

      {status === 'ready' && file && (
        <div className="space-y-6">
          {/* File Card (Section 4.B) */}
          <FileCard
            file={file}
            pageCount={pages.length}
            onRemove={handleReset}
          />

          {/* Grouped Inset Options (Section 4.B) */}
          <div className="mac-inset-group">
            <div className="mac-inset-row">
              <span className="text-base font-medium text-text-1">Bulk rotation</span>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRotateAll(90)}
                  leftIcon={<RotateCw className="w-3.5 h-3.5" />}
                >
                  All +90°
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRotateAll(180)}
                  leftIcon={<RotateCw className="w-3.5 h-3.5" />}
                >
                  All 180°
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRotateAll(270)}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  All +270°
                </Button>
                {hasRotations && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetRotations}
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Page Preview Grid */}
          <PageGrid
            pages={pages}
            showRotate={true}
            onRotatePage={handleRotatePage}
          />

          {/* Sticky Bottom Action Bar (Section 4.B) */}
          <div className="sticky bottom-0 z-20 bg-bg-card/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-4 sm:py-3.5 rounded-card border border-border flex items-center justify-between shadow-lg">
            <Button variant="secondary" size="md" onClick={handleReset}>
              Choose another file
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleSaveRotatedPDF}
              leftIcon={<RotateCw className="w-4 h-4" />}
            >
              Save Rotated PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

