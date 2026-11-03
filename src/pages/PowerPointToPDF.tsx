import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Presentation,
  AlertTriangle,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';
import { LegacyOfficeNotice } from '../components/common/LegacyOfficeNotice';
import { SuggestedToolNotice } from '../components/common/SuggestedToolNotice';
import { validatePptxFile, SuggestedTool } from '../utils/fileValidation';
import { convertPptxToPDF, PptxConversionResult } from '../services/pdf/pptx';
import { downloadFile } from '../utils/download';

export const PowerPointToPDF: React.FC = () => {
  const location = useLocation();
  const [file, setFile] = useState<File | null>(null);

  // Status & Progress
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error' | 'legacy'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [subText, setSubText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [legacyFileName, setLegacyFileName] = useState('');
  const [suggestedTool, setSuggestedTool] = useState<SuggestedTool | null>(null);

  // Result
  const [result, setResult] = useState<PptxConversionResult | null>(null);

  // Cancellation callback ref
  const cancelRef = useRef<(() => void) | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setSuggestedTool(null);

    const validation = await validatePptxFile(selected);
    if (!validation.valid) {
      if (validation.isLegacy) {
        setLegacyFileName(selected.name);
        setStatus('legacy');
        setFile(null);
        return;
      }
      if (validation.suggestedTool) {
        setSuggestedTool(validation.suggestedTool);
        setStatus('idle');
        setFile(null);
        return;
      }
      setErrorMessage(validation.error || 'Invalid PowerPoint file.');
      setStatus('error');
      return;
    }

    setFile(selected);
    setStatus('idle');
    setResult(null);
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
    setProgress(5);
    setStatusText('Parsing presentation structure and slide geometries...');
    setSubText('Reading DrawingML shape coordinates, text boxes, and embedded media.');

    try {
      const conversionResult = await convertPptxToPDF(
        file,
        (current, total, percent) => {
          setProgress(percent);
          setStatusText(`Converting slide ${current} of ${total}...`);
          setSubText('Typesetting text runs and drawing vector geometries.');
        },
        (cancelFn) => {
          cancelRef.current = cancelFn;
        }
      );

      setResult(conversionResult);
      setStatus('success');
    } catch (err: any) {
      if (err.message?.includes('cancelled')) {
        setStatus('idle');
      } else {
        setErrorMessage(err.message || 'Failed to convert presentation to PDF.');
        setStatus('error');
      }
    } finally {
      cancelRef.current = null;
    }
  };

  const handleCancel = () => {
    if (cancelRef.current) {
      cancelRef.current();
      cancelRef.current = null;
    }
  };

  const handleDownload = () => {
    if (!result?.pdfBytes || !file) return;
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    downloadFile(result.pdfBytes, `${baseName}.pdf`);
  };

  const handleReset = () => {
    handleCancel();
    setFile(null);
    setResult(null);
    setStatus('idle');
    setProgress(0);
    setErrorMessage('');
    setLegacyFileName('');
    setSuggestedTool(null);
  };

  const skipped = result?.skippedElements;
  const totalSkipped = skipped
    ? skipped.charts + skipped.smartArt + skipped.videos + skipped.animations + skipped.complexGradients
    : 0;

  return (
    <ToolLayout
      title="PowerPoint to PDF"
      description="Convert PowerPoint presentations (.pptx) into paginated PDF slide decks in your browser."
      iconName="Presentation"
      badge="Experimental"
    >
      {/* Legacy .ppt Detected Notice (Calm Amber Inline Card) */}
      {status === 'legacy' && (
        <LegacyOfficeNotice
          fileName={legacyFileName}
          format="ppt"
          onReset={handleReset}
        />
      )}

      {/* Processing State */}
      {status === 'processing' && (
        <ProcessingIndicator
          progress={progress}
          statusText={statusText}
          subText={subText}
          onCancel={handleCancel}
          cancelLabel="Cancel Conversion"
        />
      )}

      {/* Success State */}
      {status === 'success' && result && (
        <div className="space-y-6 max-w-xl mx-auto">
          <ProcessingSuccess
            filename={`${file?.name.replace(/\.[^/.]+$/, '')}.pdf`}
            outputSize={result.pdfBytes.byteLength}
            onDownload={handleDownload}
            onReset={handleReset}
            downloadLabel="Download Generated Slide Deck"
          />

          {/* Conversion Summary & Skipped Elements Report */}
          <div className="bg-surface rounded-card border border-border p-5 text-xs space-y-3 shadow-subtle">
            <div className="flex items-center gap-2 font-semibold text-main">
              <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
              <span>Conversion Summary: {result.slideCount} Slide(s) Converted</span>
            </div>

            <div className="text-secondary leading-relaxed space-y-1">
              <p>
                Each slide was typeset at its native aspect ratio with text positions, fonts, fills, and embedded images preserved.
              </p>
              {totalSkipped > 0 ? (
                <div className="mt-3 pt-2 border-t border-border space-y-1 text-amber-600 dark:text-amber-400">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Info className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Unsupported Elements Skipped ({totalSkipped} Total):</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                    {skipped?.charts ? <li>{skipped.charts} chart(s) skipped (requires server-side Excel calculation engine)</li> : null}
                    {skipped?.smartArt ? <li>{skipped.smartArt} SmartArt diagram(s) skipped</li> : null}
                    {skipped?.videos ? <li>{skipped.videos} embedded video(s) skipped</li> : null}
                    {skipped?.animations ? <li>{skipped.animations} animation timing sequence(s) omitted for static PDF</li> : null}
                    {skipped?.complexGradients ? <li>{skipped.complexGradients} multi-stop gradient(s) flattened</li> : null}
                  </ul>
                </div>
              ) : (
                <p className="text-green-600 dark:text-green-400 font-medium text-[11px] pt-1">
                  All slides and vector elements converted cleanly with zero skipped items.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <ProcessingError
          message={errorMessage}
          onRetry={() => setStatus('idle')}
          onReset={handleReset}
        />
      )}

      {/* File Dropzone */}
      {status === 'idle' && !file && (
        <div className="space-y-6 max-w-2xl mx-auto">
          {/* Suggested Tool Notice if another file type was dropped */}
          {suggestedTool && (
            <SuggestedToolNotice
              toolName={suggestedTool.name}
              toolPath={suggestedTool.path}
              message={suggestedTool.message}
              onDismiss={() => setSuggestedTool(null)}
            />
          )}

          {/* Experimental Notice Banner */}
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-card p-4 text-xs text-amber-600 dark:text-amber-400 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span>Experimental Tool Notice: Approximate Layout Rendering</span>
            </div>
            <p className="leading-relaxed">
              In-browser presentation typesetting approximates layout, shapes, text coordinates, and embedded images.
              Proprietary animations, SmartArt diagrams, Excel-linked charts, and complex 3D visual styles are skipped.
              Legacy <code>.ppt</code> files are not supported.
            </p>
          </div>

          <FileDropzone
            onFilesSelected={handleFileSelected}
            accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            multiple={false}
            title="Drop a .pptx file here"
            description="or choose a file from your device • 100% locally converted in your browser"
          />
        </div>
      )}

      {/* Configuration View */}
      {status === 'idle' && file && (
        <div className="space-y-6 max-w-lg mx-auto">
          {/* Experimental Notice Banner */}
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-card p-4 text-xs text-amber-600 dark:text-amber-400 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <span>Approximate Visual Layout Notice</span>
            </div>
            <p className="leading-relaxed">
              Slide dimensions, text boxes, and pictures are drawn onto individual PDF pages.
              Exact font kerning and WordArt effects may differ slightly from desktop PowerPoint.
            </p>
          </div>

          {/* Presentation Card */}
          <div className="bg-surface rounded-card border border-border p-5 shadow-subtle space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-main">
                <Presentation className="w-5 h-5 text-accent" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-main truncate">{file.name}</h4>
                <p className="text-xs text-secondary">
                  {(file.size / 1024 / 1024).toFixed(2)} MB • PowerPoint Presentation
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-border space-y-2 text-xs text-secondary">
              <div className="flex items-center justify-between">
                <span>Output Format:</span>
                <span className="font-medium text-main">Vector PDF Document</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Slide Aspect Ratio:</span>
                <span className="font-medium text-main">Preserved (16:9 / 4:3)</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Processing Mode:</span>
                <span className="font-medium text-main">100% Client-Side Web Worker</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Choose Another File
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleConvert}
              leftIcon={<Presentation className="w-4 h-4" />}
            >
              Convert to PDF
            </Button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
};
