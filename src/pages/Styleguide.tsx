import React, { useState } from 'react';
import { 
  FileText, 
  RotateCw, 
  CheckCircle2, 
  AlertTriangle, 
  UploadCloud, 
  Info, 
  Check, 
  X, 
  Sparkles,
  Download,
  RefreshCw,
  Eye
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { FileDropzone } from '../components/upload/FileDropzone';
import { ProcessingIndicator } from '../components/processing/ProcessingIndicator';
import { ProcessingSuccess } from '../components/processing/ProcessingSuccess';
import { ProcessingError } from '../components/processing/ProcessingError';

export const Styleguide: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'typography' | 'colors' | 'states'>('typography');
  const [activeStateTab, setActiveStateTab] = useState<'empty' | 'loaded' | 'processing' | 'result' | 'error'>('empty');

  return (
    <div className="max-w-[1000px] mx-auto px-4 py-8 space-y-8">
      {/* Dev Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight text-text-1">PaperForge Design System &amp; Styleguide</h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning-text/30">
              DEV ONLY
            </span>
          </div>
          <p className="text-base text-text-2 mt-1 max-w-[62ch]">
            Centralised reference for font typography scale, colour tokens, contrast ratios, and the 5 canonical tool states.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-surface-muted rounded-control border border-border">
          <button
            type="button"
            onClick={() => setActiveTab('typography')}
            className={`px-3 py-1.5 rounded-control text-sm font-medium transition-colors ${
              activeTab === 'typography' ? 'bg-surface text-text-1 shadow-xs' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Typography Scale
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('colors')}
            className={`px-3 py-1.5 rounded-control text-sm font-medium transition-colors ${
              activeTab === 'colors' ? 'bg-surface text-text-1 shadow-xs' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Colour Tokens
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('states')}
            className={`px-3 py-1.5 rounded-control text-sm font-medium transition-colors ${
              activeTab === 'states' ? 'bg-surface text-text-1 shadow-xs' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Screen States
          </button>
        </div>
      </div>

      {/* SECTION 1: TYPOGRAPHY SCALE */}
      {activeTab === 'typography' && (
        <div className="space-y-6">
          <div className="p-4 rounded-mac border border-border bg-card space-y-4 shadow-sm">
            <h2 className="text-lg font-semibold text-text-1">Typography Scale (1rem = 16px)</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border text-text-2">
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Desktop</th>
                    <th className="py-2.5 px-3">Mobile</th>
                    <th className="py-2.5 px-3">Weight</th>
                    <th className="py-2.5 px-3">Line Height</th>
                    <th className="py-2.5 px-3">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-text-2">
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Page title (h1)</td>
                    <td className="py-3 px-3 tabular-nums">1.75rem (28px)</td>
                    <td className="py-3 px-3 tabular-nums">1.5rem (24px)</td>
                    <td className="py-3 px-3">700</td>
                    <td className="py-3 px-3 tabular-nums">1.15</td>
                    <td className="py-3 px-3 text-3xl font-bold tracking-tight text-text-1">
                      Rotate PDF Pages
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Reading page (h1)</td>
                    <td className="py-3 px-3 tabular-nums">2rem (32px)</td>
                    <td className="py-3 px-3 tabular-nums">2rem (32px)</td>
                    <td className="py-3 px-3">700</td>
                    <td className="py-3 px-3 tabular-nums">1.2</td>
                    <td className="py-3 px-3 text-4xl font-bold text-text-1">
                      Privacy &amp; Local Architecture
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Dropzone / Search title</td>
                    <td className="py-3 px-3 tabular-nums">1.25rem (20px)</td>
                    <td className="py-3 px-3 tabular-nums">1.125rem (18px)</td>
                    <td className="py-3 px-3">600</td>
                    <td className="py-3 px-3 tabular-nums">1.3</td>
                    <td className="py-3 px-3 text-xl font-semibold text-text-1">
                      Select a PDF to rotate
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Section heading (h2)</td>
                    <td className="py-3 px-3 tabular-nums">1.125rem (18px)</td>
                    <td className="py-3 px-3 tabular-nums">1.125rem (18px)</td>
                    <td className="py-3 px-3">600</td>
                    <td className="py-3 px-3 tabular-nums">1.3</td>
                    <td className="py-3 px-3 text-lg font-semibold text-text-1">
                      Frequently Asked Questions
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Lead / Description</td>
                    <td className="py-3 px-3 tabular-nums">1rem (16px)</td>
                    <td className="py-3 px-3 tabular-nums">1rem (16px)</td>
                    <td className="py-3 px-3">400</td>
                    <td className="py-3 px-3 tabular-nums">1.5</td>
                    <td className="py-3 px-3 text-md text-text-2 max-w-[40ch]">
                      Rotate specific pages or entire documents permanently with instant client-side preview.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Body / Helper text</td>
                    <td className="py-3 px-3 tabular-nums">0.9375rem (15px)</td>
                    <td className="py-3 px-3 tabular-nums">1rem (16px)</td>
                    <td className="py-3 px-3">400</td>
                    <td className="py-3 px-3 tabular-nums">1.55</td>
                    <td className="py-3 px-3 text-base text-text-2 max-w-[40ch]">
                      All rotations are applied cleanly in browser RAM without quality loss or server uploads.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">UI Control (Button, Input)</td>
                    <td className="py-3 px-3 tabular-nums">0.9375rem (15px)</td>
                    <td className="py-3 px-3 tabular-nums">1rem (16px)</td>
                    <td className="py-3 px-3">500–600</td>
                    <td className="py-3 px-3 tabular-nums">1.2</td>
                    <td className="py-3 px-3">
                      <Button variant="primary" size="md">
                        Rotate Document
                      </Button>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Label (form)</td>
                    <td className="py-3 px-3 tabular-nums">0.875rem (14px)</td>
                    <td className="py-3 px-3 tabular-nums">0.875rem (14px)</td>
                    <td className="py-3 px-3">500</td>
                    <td className="py-3 px-3 tabular-nums">1.3</td>
                    <td className="py-3 px-3 text-sm font-medium text-text-1">
                      Rotation Angle (Degrees)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Caption / Meta</td>
                    <td className="py-3 px-3 tabular-nums">0.8125rem (13px)</td>
                    <td className="py-3 px-3 tabular-nums">0.875rem (14px)</td>
                    <td className="py-3 px-3">400</td>
                    <td className="py-3 px-3 tabular-nums">1.4</td>
                    <td className="py-3 px-3 text-caption text-text-2 tabular-nums">
                      Document.pdf · 2.4 MB · 12 pages
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-text-1">Badge / Chip (Only &lt; 13px)</td>
                    <td className="py-3 px-3 tabular-nums">0.75rem (12px)</td>
                    <td className="py-3 px-3 tabular-nums">0.75rem (12px)</td>
                    <td className="py-3 px-3">600</td>
                    <td className="py-3 px-3 tabular-nums">1.0</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning-text/30">
                        BETA
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: COLOUR TOKENS */}
      {activeTab === 'colors' && (
        <div className="space-y-6">
          <div className="p-4 rounded-mac border border-border bg-card space-y-4 shadow-sm">
            <h2 className="text-lg font-semibold text-text-1">Colour Tokens &amp; Contrast Ratios</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-window border border-border" />
                <div className="text-sm font-semibold text-text-1">--bg-window</div>
                <div className="text-caption text-text-2">Light #FFFFFF / Dark #1E1E1E</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-sidebar border border-border" />
                <div className="text-sm font-semibold text-text-1">--bg-sidebar</div>
                <div className="text-caption text-text-2">Light #F5F5F7 / Dark #252527</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-card border border-border" />
                <div className="text-sm font-semibold text-text-1">--bg-card</div>
                <div className="text-caption text-text-2">Light #FFFFFF / Dark #2C2C2E</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-inset border border-border" />
                <div className="text-sm font-semibold text-text-1">--bg-inset</div>
                <div className="text-caption text-text-2">Light #F2F2F4 / Dark #262628</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-text-1" />
                <div className="text-sm font-semibold text-text-1">--text-1 (Primary)</div>
                <div className="text-caption text-text-2">Light #1D1D1F (16:1) / Dark #F5F5F7</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-text-2" />
                <div className="text-sm font-semibold text-text-1">--text-2 (Secondary)</div>
                <div className="text-caption text-text-2">Light #515154 (7.9:1) / Dark #AEAEB2</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-text-3" />
                <div className="text-sm font-semibold text-text-1">--text-3 (Tertiary)</div>
                <div className="text-caption text-text-2">Light #6E6E73 (&gt;= 4.6:1) / Dark #8E8E93</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-accent" />
                <div className="text-sm font-semibold text-text-1">--accent (Solid Fill)</div>
                <div className="text-caption text-text-2">#0071E3 (White text 4.7:1 in Light &amp; Dark)</div>
              </div>

              <div className="p-4 rounded-mac border border-border bg-surface space-y-2">
                <div className="w-full h-12 rounded-[6px] bg-warning-bg border border-warning-text/30 flex items-center justify-center text-warning-text font-bold">
                  Warning Notice
                </div>
                <div className="text-sm font-semibold text-text-1">--warning-text / --warning-bg</div>
                <div className="text-caption text-text-2">Light #8A5A00 on #FFF4DB / Dark #FFB340 on #3A2E10</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: CANONICAL STATES */}
      {activeTab === 'states' && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            {(['empty', 'loaded', 'processing', 'result', 'error'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setActiveStateTab(s)}
                className={`px-3 py-1.5 rounded-control text-sm font-medium capitalize transition-colors ${
                  activeStateTab === s ? 'bg-accent text-white shadow-xs' : 'text-text-2 hover:text-text-1 bg-surface-muted'
                }`}
              >
                {s} State
              </button>
            ))}
          </div>

          {/* STATE A: EMPTY STATE */}
          {activeStateTab === 'empty' && (
            <div className="max-w-[760px] mx-auto space-y-6 p-6 rounded-mac border border-border bg-window">
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold tracking-tight text-text-1 leading-[1.15]">
                  Rotate PDF
                </h1>
                <p className="text-md text-text-2 leading-relaxed max-w-[62ch] mx-auto">
                  Rotate individual pages or entire documents permanently with instant client-side preview.
                </p>
              </div>

              <FileDropzone
                onFilesSelected={() => {}}
                title="Select a PDF to rotate"
                description="or drop a file here"
                acceptedSentence="Accepts PDF files up to 150 MB"
              />

              {/* Good to know */}
              <div className="p-4 rounded-mac bg-inset border border-border space-y-3">
                <h2 className="text-sm font-semibold text-text-1 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-accent" />
                  <span>Good to know</span>
                </h2>
                <ul className="space-y-2 text-base text-text-2">
                  <li className="flex items-start gap-2">
                    <span className="text-accent mt-1">•</span>
                    <span>Rotate all pages at once or click individual pages to orient them independently.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-accent mt-1">•</span>
                    <span>Works with documents up to 150 MB and 1,000 pages without memory lag.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-accent mt-1">•</span>
                    <span>Page content, vector text quality, bookmarks, and links are 100% preserved.</span>
                  </li>
                </ul>
              </div>

              {/* FAQ */}
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-text-1 mb-2">Frequently Asked Questions</h2>
                <details className="group rounded-mac border border-border bg-card p-4">
                  <summary className="text-base font-medium text-text-1 cursor-pointer flex items-center justify-between outline-none">
                    <span>Will rotating pages reduce PDF quality?</span>
                    <span className="text-text-3 group-open:rotate-180 transition-transform">▼</span>
                  </summary>
                  <p className="text-base text-text-2 mt-2 leading-relaxed max-w-[68ch]">
                    No. PaperForge updates only the internal page rotation matrix (/Rotate flag) in the PDF document structure without re-encoding or compressing existing vector elements or raster images.
                  </p>
                </details>
              </div>
            </div>
          )}

          {/* STATE B: LOADED / OPTIONS */}
          {activeStateTab === 'loaded' && (
            <div className="max-w-[760px] mx-auto space-y-6 p-6 rounded-mac border border-border bg-window">
              {/* File Card */}
              <div className="p-4 rounded-mac border border-border bg-surface flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-text-1">Quarterly_Report_2026.pdf</h3>
                    <p className="text-caption text-text-2 tabular-nums">4.2 MB · 24 pages</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  Remove
                </Button>
              </div>

              {/* Grouped Inset List */}
              <div className="mac-inset-group">
                <div className="mac-inset-row">
                  <span className="text-base font-medium text-text-1">Rotation Angle</span>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" leftIcon={<RotateCw className="w-3.5 h-3.5" />}>
                      90° Clockwise
                    </Button>
                  </div>
                </div>

                <div className="mac-inset-row">
                  <span className="text-base font-medium text-text-1">Apply To</span>
                  <span className="text-base text-text-2">All 24 pages</span>
                </div>
              </div>

              {/* Sticky bottom action bar */}
              <div className="p-3 bg-inset rounded-mac border border-border flex items-center justify-between">
                <Button variant="secondary" size="md">
                  Reset options
                </Button>
                <Button variant="primary" size="lg">
                  Apply &amp; Rotate PDF
                </Button>
              </div>
            </div>
          )}

          {/* STATE C: PROCESSING */}
          {activeStateTab === 'processing' && (
            <div className="max-w-[500px] mx-auto p-6 rounded-mac border border-border bg-window">
              <ProcessingIndicator
                statusText="Rotating pages..."
                progress={65}
                countText="Page 16 of 24"
                onCancel={() => {}}
              />
            </div>
          )}

          {/* STATE D: RESULT */}
          {activeStateTab === 'result' && (
            <div className="max-w-[600px] mx-auto p-6 rounded-mac border border-border bg-window">
              <ProcessingSuccess
                filename="Quarterly_Report_2026_rotated.pdf"
                originalSize={4400000}
                outputSize={4402000}
                reductionNotes="Notice: One scanned page with non-standard media box was auto-aligned."
                onDownload={() => {}}
                onReset={() => {}}
              />
            </div>
          )}

          {/* STATE E: ERROR */}
          {activeStateTab === 'error' && (
            <div className="max-w-[600px] mx-auto p-6 rounded-mac border border-border bg-window">
              <ProcessingError
                message="Unable to process document. The uploaded PDF file is password protected or uses an unsupported compression filter."
                toolName="Rotate PDF"
                onRetry={() => {}}
                onReset={() => {}}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
