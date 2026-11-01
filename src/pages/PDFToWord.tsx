import React, { useState } from 'react';
import { FileText, Download, Info } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { convertPDFToWord } from '../services/pdf/conversion';
import { downloadFile } from '../utils/download';

export const PDFToWord: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [docxBlob, setDocxBlob] = useState<Blob | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  const handleConvert = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(15);

    try {
      const blob = await convertPDFToWord(file, (curr, tot) => {
        setProgress(Math.round((curr / tot) * 100));
      });

      setDocxBlob(blob);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to extract text and build DOCX document.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!docxBlob || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(
      docxBlob,
      `${baseName}.docx`,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
  };

  const handleReset = () => {
    setFile(null);
    setDocxBlob(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="PDF to Word"
      description="Extract text content and paragraphs from your PDF and compile them into an editable Microsoft Word (.docx) document."
      iconName="FileText"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Extracting text streams and formatting DOCX..."
          subText="Parsing character bounding boxes, resolving linebreaks, and assembling OpenXML structure."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}.docx`}
          outputSize={docxBlob?.size}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Word (.docx) Document"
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
          title="Select a PDF to convert to Word"
          description="Upload your document to generate an editable DOCX file."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-4 shadow-subtle">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-primary">{file.name}</h3>
                <p className="text-xs text-secondary mt-0.5">Ready for client-side text extraction</p>
              </div>

              <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                Change File
              </Button>
            </div>

            <div className="p-4 bg-surface-muted rounded-btn border border-border flex items-start gap-3 text-xs text-secondary leading-relaxed">
              <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <div>
                <strong className="text-primary block mb-0.5">Layout Transparency Notice:</strong>
                Browser-based PDF to Word extraction parses text tokens, coordinates, and paragraphs without third-party server rendering. Complex multi-column magazine layouts, complex vector tables, or handwritten scanned notes are extracted as sequential structured paragraphs.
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
              onClick={handleConvert}
              leftIcon={<FileText className="w-4 h-4" />}
            >
              Convert to Word (.docx)
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

