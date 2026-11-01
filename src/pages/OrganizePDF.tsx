import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { LayoutGrid, Undo, Redo, Download, Plus, RotateCw, Trash2, Copy } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { PageGrid, PageGridItem } from '../components/pdf/PageGrid';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { renderAllPageThumbnails } from '../services/pdf/thumbnail';
import { organizePDF, PageConfig } from '../services/pdf/organize';
import { validatePDFFile } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';

export const OrganizePDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageGridItem[]>([]);
  const [history, setHistory] = useState<PageGridItem[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const [status, setStatus] = useState<'idle' | 'loading_preview' | 'ready' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      const initial = (location.state as any).initialFiles[0];
      if (initial) handleFileSelected([initial]);
    }
  }, [location.state]);

  const pushHistory = (newPages: PageGridItem[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    setHistory([...updatedHistory, newPages]);
    setHistoryIndex(updatedHistory.length);
    setPages(newPages);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setPages(prev);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setPages(next);
    }
  };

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

      const initialPages: PageGridItem[] = rendered.map((p, idx) => ({
        ...p,
        id: `page-${idx}-${Date.now()}`,
        rotation: 0,
      }));

      setPages(initialPages);
      setHistory([initialPages]);
      setHistoryIndex(0);
      setStatus('ready');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to render PDF pages.');
      setStatus('error');
    }
  };

  const handleRotatePage = (index: number) => {
    const updated = pages.map((p, i) =>
      i === index ? { ...p, rotation: (p.rotation + 90) % 360 } : p
    );
    pushHistory(updated);
  };

  const handleDeletePage = (index: number) => {
    if (pages.length <= 1) {
      setErrorMessage('A PDF document must contain at least one page.');
      return;
    }
    const updated = pages.filter((_, i) => i !== index);
    pushHistory(updated);
  };

  const handleDuplicatePage = (index: number) => {
    const pageToDup = pages[index];
    const newPage: PageGridItem = {
      ...pageToDup,
      id: `dup-${Date.now()}-${Math.random()}`,
    };
    const updated = [...pages.slice(0, index + 1), newPage, ...pages.slice(index + 1)];
    pushHistory(updated);
  };

  const handleMovePage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= pages.length) return;
    const updated = [...pages];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    pushHistory(updated);
  };

  const handleSaveOrganized = async () => {
    if (!file || pages.length === 0) return;

    setStatus('processing');
    setProgress(30);

    try {
      const pageConfigs: PageConfig[] = pages.map(p => ({
        originalIndex: p.originalIndex,
        rotation: p.rotation,
      }));

      const result = await organizePDF(file, pageConfigs);
      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to organize PDF.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_organized.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setHistory([]);
    setHistoryIndex(-1);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Organize PDF Pages"
      description="Visually rearrange, rotate, duplicate, or delete pages to curate the ideal document layout."
      iconName="LayoutGrid"
    >
      {status === 'loading_preview' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Loading page structure..."
          subText="Generating interactive thumbnails for reordering and layout management."
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Constructing organized document..."
          subText="Rebuilding pages, copying stream pointers, and packing binary outputs."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_organized.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Organized PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleSaveOrganized}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to organize"
          description="Upload any multi-page PDF to drag, reorder, duplicate, rotate, and delete pages."
        />
      )}

      {status === 'ready' && (
        <div className="space-y-6">
          {/* Action Header with Undo/Redo */}
          <div className="bg-surface rounded-card border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-subtle">
            <div>
              <h3 className="text-sm font-semibold text-primary">
                {pages.length} Pages in Current Layout
              </h3>
              <p className="text-xs text-secondary">
                Use the arrow icons to move pages, rotate or duplicate them, or click the trash can to delete.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                leftIcon={<Undo className="w-3.5 h-3.5" />}
              >
                Undo
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                leftIcon={<Redo className="w-3.5 h-3.5" />}
              >
                Redo
              </Button>
            </div>
          </div>

          {/* Grid */}
          <PageGrid
            pages={pages}
            showRotate={true}
            showDelete={true}
            showDuplicate={true}
            onRotatePage={handleRotatePage}
            onDeletePage={handleDeletePage}
            onDuplicatePage={handleDuplicatePage}
            onMovePage={handleMovePage}
          />

          {/* Save Footer */}
          <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur-md -mx-4 px-4 py-3 sm:mx-0 sm:px-0 sm:py-4 sm:static sm:bg-transparent border-t border-border flex items-center justify-between shadow-card sm:shadow-none">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleSaveOrganized}
              leftIcon={<LayoutGrid className="w-4 h-4" />}
            >
              Save Organized PDF ({pages.length} Pages)
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

