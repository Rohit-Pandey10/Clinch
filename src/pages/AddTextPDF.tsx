import React, { useState } from 'react';
import { Type, Download } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { addTextToPDF, TextAnnotationOptions } from '../services/pdf/text';
import { parsePageRangeString } from '../services/pdf/split';
import { downloadFile } from '../utils/download';

export const AddTextPDF: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [fontSize, setFontSize] = useState<number>(14);
  const [color, setColor] = useState<string>('#202124');
  const [xPercent, setXPercent] = useState<number>(10);
  const [yPercent, setYPercent] = useState<number>(90);
  const [pagesInput, setPagesInput] = useState('all');

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
  };

  const handleApplyText = async () => {
    if (!file) return;
    if (!text.trim()) {
      setErrorMessage('Please specify text to stamp onto the document.');
      return;
    }

    setStatus('processing');
    setProgress(30);

    try {
      let pages: 'all' | number[] = 'all';
      if (pagesInput !== 'all' && pagesInput.trim()) {
        pages = parsePageRangeString(pagesInput, 9999);
      }

      const options: TextAnnotationOptions = {
        text: text.trim(),
        fontSize,
        color,
        xPercent,
        yPercent,
        pages,
      };

      const result = await addTextToPDF(file, options);
      setOutputBytes(result);
      setStatus('success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to stamp text onto PDF.');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    if (!outputBytes || !file) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    downloadFile(outputBytes, `${baseName}_annotated.pdf`);
  };

  const handleReset = () => {
    setFile(null);
    setOutputBytes(null);
    setStatus('idle');
  };

  return (
    <ToolLayout
      title="Add Text to PDF"
      description="Stamp custom text labels, notes, or coordinates onto any page of your document."
      iconName="Type"
    >
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText="Embedding text onto pages..."
          subText="Rendering vector glyphs at exact page coordinates."
        />
      )}

      {status === 'success' && (
        <ProcessingSuccess
          filename={`${file?.name.replace(/\.pdf$/i, '')}_annotated.pdf`}
          outputSize={outputBytes?.byteLength}
          onDownload={handleDownload}
          onReset={handleReset}
          downloadLabel="Download Annotated PDF"
        />
      )}

      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={handleApplyText}
          onReset={handleReset}
        />
      )}

      {status === 'idle' && !file && (
        <FileDropzone
          onFilesSelected={handleFileSelected}
          multiple={false}
          title="Select a PDF to add text"
          description="Drop your document to add custom annotations or notes."
        />
      )}

      {status === 'idle' && file && (
        <div className="space-y-6">
          <div className="bg-surface rounded-card border border-border p-6 space-y-4 shadow-subtle">
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Text to Insert
              </label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter text annotation..."
                className="w-full bg-surface border border-border rounded-btn px-3 py-2 text-sm text-primary focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-border">
              {/* Font size */}
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Font Size ({fontSize} pt)
                </label>
                <input
                  type="range"
                  min="8"
                  max="36"
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                  className="w-full accent-accent cursor-pointer"
                />
              </div>

              {/* Horizontal Position (X) */}
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Horizontal Position ({xPercent}%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="90"
                  value={xPercent}
                  onChange={(e) => setXPercent(parseInt(e.target.value, 10))}
                  className="w-full accent-accent cursor-pointer"
                />
              </div>

              {/* Vertical Position (Y) */}
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Vertical Position ({yPercent}%)
                </label>
                <input
                  type="range"
                  min="5"
                  max="95"
                  value={yPercent}
                  onChange={(e) => setYPercent(parseInt(e.target.value, 10))}
                  className="w-full accent-accent cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-border">
              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-8 h-8 rounded border border-border cursor-pointer bg-surface"
                  />
                  <span className="font-mono text-xs text-secondary">{color}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1.5">
                  Pages to Stamp (&quot;all&quot; or e.g. &quot;1, 3-5&quot;)
                </label>
                <input
                  type="text"
                  value={pagesInput}
                  onChange={(e) => setPagesInput(e.target.value)}
                  className="w-full bg-surface border border-border rounded-btn px-3 py-1.5 text-xs font-mono text-primary"
                />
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
              disabled={!text.trim()}
              onClick={handleApplyText}
              leftIcon={<Type className="w-4 h-4" />}
            >
              Add Text
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};

