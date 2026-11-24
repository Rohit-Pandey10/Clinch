import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FileType2, Info } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { LegacyOfficeNotice } from '../components/common/LegacyOfficeNotice';
import { SuggestedToolNotice } from '../components/common/SuggestedToolNotice';
import { convertWordToPDF } from '../services/pdf/conversion';
import { validateDocxFile, SuggestedTool } from '../utils/fileValidation';
import { downloadFile } from '../utils/download';

export const WordToPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error' | 'legacy'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [legacyFileName, setLegacyFileName] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setSuggestedTool(null);

    const val = await validateDocxFile(selected);
    if (!val.valid) {
      if (val.isLegacy) {
        setLegacyFileName(selected.name);
        setStatus('legacy');
        setFile(null);
        return;
      }
      if (val.suggestedTool) {
        setSuggestedTool(val.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      setErrorMessage(val.error || 'Please select a valid .docx file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setStatus('idle');
    setErrorMessage('');
    setLegacyFileName('');
  };

  useEffect(() => {
    if (location.state && (location.state as any).initialFiles) {
      handleFileSelected((location.state as any).initialFiles);
    }
  }, [location.state]);

  const handleConvert = async () => {
    if (!file) return;

    setStatus('processing');
    setProgress(20);

    try {
      const result = await convertWordToPDF(file, (p) => setProgress(p));
      setPdfBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to convert Word document to PDF.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!pdfBytes || !file) return;
    const baseName = file.name.replace(/\.docx$/i, '');
    downloadFile(pdfBytes, `${baseName}.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setPdfBytes(null);
    setStatus('idle');
    setErrorMessage('');
    setLegacyFileName('');
    setSuggestedTool(null);
  };

  return (
    <ToolLayout
      title="Word to PDF"
      description="Convert Microsoft Word (.docx) documents into paginated, readable PDF files directly in your browser."
      iconName="FileType2"
    >
      {/* Legacy .doc Detected Notice */}
      {status === 'legacy' && (
        <LegacyOfficeNotice
          fileName={legacyFileName}
          format="doc"
          onReset={handleReset}
        />
      )}

      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Parsing DOCX and formatting pages..."
          subText="Unpacking XML hierarchies, calculating line wrap geometries, and typesetting PDF pages."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.docx$/i, '')}.pdf`}
          outputSize={pdfBytes?.byteLength}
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

      {status === 'idle' && !file && (
        <div className="space-y-4 max-w-2xl mx-auto">
          {/* Data-light engine size notice */}
          <div data-testid="office-engine-notice" className="p-3 rounded-[8px] bg-[var(--accent-tint)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-[var(--text-2)]">
            <div className="flex items-center gap-2 font-medium text-[var(--text-1)]">
              <span>📄 Client-Side Office Engine</span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] tabular-nums">~1.5 MB</span>
            </div>
            <span className="text-caption text-text-3">Converts documents locally in browser RAM without cloud uploads</span>
          </div>

          {suggestedTool && (
            <SuggestedToolNotice
              toolName={suggestedTool.name}
              toolPath={suggestedTool.path}
              message={suggestedTool.message}
              onDismiss={() => setSuggestedTool(null)}
            />
          )}

          <FileDropzone
            onFilesSelected={handleFileSelected}
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple={false}
            title="Drop a .docx file here"
            description="or choose a file from your device • 100% locally converted in your browser"
          />
        </div>
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-4 shadow-subtle">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-main">{file.name}</h3>
                <p className="text-xs text-secondary mt-0.5">Word document ready for local typesetting</p>
              </div>

              <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                Change File
              </Button>
            </div>

            <div className="p-4 bg-surface-muted rounded-btn border border-border flex items-start gap-3 text-xs text-secondary leading-relaxed">
              <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <div>
                <strong className="text-main block mb-0.5">Client-Side Engine Notice:</strong>
                This feature uses browser-based Mammoth.js text and structure parsing and pdf-lib vector typography. Text content, headings, and paragraphs are accurately rendered. Proprietary Office themes, complex VBA macros, or WordArt shapes are omitted.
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
              leftIcon={<FileType2 className="w-4 h-4" />}
            >
              Generate PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
