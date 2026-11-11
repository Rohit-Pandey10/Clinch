import React, { useState } from 'react';
import { Info, ChevronDown, FileQuestion, ArrowRight } from 'lucide-react';
import { Button } from './Button';

export interface LegacyOfficeNoticeProps {
  fileName: string;
  format: 'ppt' | 'doc';
  onReset: () => void;
}

export const LegacyOfficeNotice: React.FC<LegacyOfficeNoticeProps> = ({
  fileName,
  format,
  onReset,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const isPpt = format === 'ppt';
  const targetExtension = isPpt ? '.pptx' : '.docx';

  const copy = isPpt
    ? 'This is an older PowerPoint file (.ppt). PaperForge can convert .pptx files. Open it in PowerPoint, Keynote or Google Slides, save/export as .pptx, then add it here.'
    : 'This is an older Word file (.doc). PaperForge can convert .docx files. Open it in Word, Pages or Google Docs, save/export as .docx, then add it here.';

  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-lg mx-auto bg-amber-500/10 dark:bg-amber-950/30 border border-amber-500/30 dark:border-amber-600/40 rounded-mac p-6 shadow-sm text-center animate-in fade-in duration-200"
    >
      {/* Icon */}
      <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-3">
        <FileQuestion className="w-6 h-6 stroke-[1.8]" />
      </div>

      {/* Header & File Badge */}
      <h3 className="text-base font-semibold text-mac-text mb-2">
        {isPpt ? 'Older PowerPoint File (.ppt) Detected' : 'Older Word File (.doc) Detected'}
      </h3>

      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-control bg-amber-500/15 text-amber-800 dark:text-amber-200 text-xs font-medium mb-3 max-w-full">
        <span className="truncate">{fileName}</span>
      </div>

      {/* Required Copy in normal UI typography */}
      <p className="text-sm text-text-1 leading-relaxed mb-5 max-w-md mx-auto font-normal font-sans">
        {copy}
      </p>

      {/* Collapsible How to Convert Section */}
      <div className="w-full text-left bg-black/[0.03] dark:bg-white/[0.04] rounded-control border border-border p-3.5 mb-5 transition-all">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="w-full flex items-center justify-between text-sm font-semibold text-text-1 hover:text-accent transition-colors select-none"
        >
          <span>How to convert to {targetExtension}</span>
          <ChevronDown
            className={`w-4 h-4 text-text-2 transition-transform duration-200 ${
              isExpanded ? 'rotate-180 text-accent' : ''
            }`}
          />
        </button>

        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-border space-y-3.5 text-sm text-text-2">
            {isPpt ? (
              <>
                <div className="space-y-1">
                  <p className="font-medium text-text-1">1. Microsoft PowerPoint</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-sm leading-relaxed">
                    <li>Open the <code className="text-text-1">.ppt</code> file in PowerPoint.</li>
                    <li>Go to <strong className="text-text-1 font-medium">File</strong> &gt; <strong className="text-text-1 font-medium">Save As</strong> (or Export).</li>
                    <li>Select <strong className="text-text-1 font-medium">PowerPoint Presentation (.pptx)</strong> and save.</li>
                  </ol>
                </div>

                <div className="space-y-1">
                  <p className="font-medium text-text-1">2. Apple Keynote (macOS)</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-sm leading-relaxed">
                    <li>Double-click the <code className="text-text-1">.ppt</code> file to open it in Keynote.</li>
                    <li>Select <strong className="text-text-1 font-medium">File</strong> &gt; <strong className="text-text-1 font-medium">Export To</strong> &gt; <strong className="text-text-1 font-medium">PowerPoint...</strong></li>
                    <li>Ensure format is <strong className="text-text-1 font-medium">.pptx</strong> and click Save.</li>
                  </ol>
                </div>

                <div className="space-y-1">
                  <p className="font-medium text-text-1">3. Google Slides (Web)</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-sm leading-relaxed">
                    <li>Upload and open the file at <strong className="text-text-1 font-medium">slides.google.com</strong>.</li>
                    <li>Go to <strong className="text-text-1 font-medium">File</strong> &gt; <strong className="text-text-1 font-medium">Download</strong>.</li>
                    <li>Click <strong className="text-text-1 font-medium">Microsoft PowerPoint (.pptx)</strong>.</li>
                  </ol>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <p className="font-medium text-text-1">1. Microsoft Word</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-sm leading-relaxed">
                    <li>Open the <code className="text-text-1">.doc</code> file in Word.</li>
                    <li>Go to <strong className="text-text-1 font-medium">File</strong> &gt; <strong className="text-text-1 font-medium">Save As</strong>.</li>
                    <li>Select <strong className="text-text-1 font-medium">Word Document (.docx)</strong> and save.</li>
                  </ol>
                </div>

                <div className="space-y-1">
                  <p className="font-medium text-text-1">2. Apple Pages (macOS)</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-sm leading-relaxed">
                    <li>Double-click the <code className="text-mac-text">.doc</code> file to open it in Pages.</li>
                    <li>Select <strong className="text-text-1 font-medium">File</strong> &gt; <strong className="text-text-1 font-medium">Export To</strong> &gt; <strong className="text-text-1 font-medium">Word...</strong></li>
                    <li>Under Advanced Options, ensure <strong className="text-text-1 font-medium">.docx</strong> is selected and click Save.</li>
                  </ol>
                </div>

                <div className="space-y-1">
                  <p className="font-medium text-text-1">3. Google Docs (Web)</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-sm leading-relaxed">
                    <li>Upload and open the file at <strong className="text-text-1 font-medium">docs.google.com</strong>.</li>
                    <li>Go to <strong className="text-text-1 font-medium">File</strong> &gt; <strong className="text-text-1 font-medium">Download</strong>.</li>
                    <li>Click <strong className="text-text-1 font-medium">Microsoft Word (.docx)</strong>.</li>
                  </ol>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Primary Action Button (No Try Again button) */}
      <div className="flex items-center justify-center">
        <Button
          onClick={onReset}
          variant="primary"
          size="md"
        >
          Choose another file
        </Button>
      </div>
    </div>
  );
};

