import React, { useState } from 'react';
import { Info, Download, Save, RefreshCw } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { readPDFMetadata, updatePDFMetadata, PDFMetadata as MetadataType } from '../services/pdf/metadata';
import { downloadFile } from '../utils/download';

export const PDFMetadata: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<MetadataType | null>(null);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [keywords, setKeywords] = useState('');

  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);
    setStatus('loading');

    try {
      const data = await readPDFMetadata(selected);
      setMetadata(data);
      setTitle(data.title || '');
      setAuthor(data.author || '');
      setSubject(data.subject || '');
      setKeywords(data.keywords?.join(', ') || '');
      setStatus('ready');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to read document metadata.');
      setStatus('error');
    }
  };

  const handleSave = async () => {
    if (!file) return;

    setStatus('processing');

    try {
      const kwList = keywords.split(',').map(k => k.trim()).filter(Boolean);
      const result = await updatePDFMetadata(file, {
        title,
        author,
        subject,
        keywords: kwList,
      });

      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update metadata.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_metadata.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setMetadata(null);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="PDF Metadata Viewer & Editor"
      description="Inspect internal document attributes, creation timestamps, and author properties, or edit metadata to maintain document privacy."
      iconName="Info"
    >
      {status === 'loading' && (
        <ProcessingIndicator
          statusText="Reading document properties..."
          subText="Parsing internal metadata dictionary..."
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          statusText="Writing updated metadata dictionary..."
          subText="Serializing Info dictionary and document trailer..."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_updated.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Updated PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleSave}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to view or edit metadata"
          description="Drop any document here to inspect and modify internal properties."
        />
      )}

      {status === 'ready' && metadata && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-4 shadow-subtle">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Document Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title of document..."
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Author / Creator
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Author name..."
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-border">
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Subject / Summary
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Document subject..."
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g. invoice, report, finance"
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs text-primary focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>

            {/* Read-Only System Metadata */}
            <div className="pt-3 border-t border-border text-xs text-secondary grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-muted p-3 rounded-btn">
              <div>
                <span className="block font-semibold text-primary">Page Count</span>
                <span>{metadata.pageCount} pages</span>
              </div>
              <div>
                <span className="block font-semibold text-primary">Producer</span>
                <span className="truncate block">{metadata.producer || 'Standard'}</span>
              </div>
              <div>
                <span className="block font-semibold text-primary">Created Date</span>
                <span>{metadata.creationDate ? new Date(metadata.creationDate).toLocaleDateString() : 'Unknown'}</span>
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
              onClick={handleSave}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Metadata to PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

