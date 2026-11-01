import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { ToolLayout } from '../components/tools/ToolLayout';
import { Button } from '../components/common/Button';

export const UnsupportedOffice: React.FC = () => {
  const location = useLocation();
  const isExcel = location.pathname.includes('excel');
  const toolName = isExcel ? 'Excel to PDF' : 'PowerPoint to PDF';
  const formatName = isExcel ? 'Microsoft Excel (.xlsx)' : 'Microsoft PowerPoint (.pptx)';

  return (
    <ToolLayout
      title={`${toolName} (Architecture Notice)`}
      description={`Technical explanation of browser-side ${formatName} rendering.`}
      iconName="FileText"
      badge="Not Supported"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-surface rounded-card border border-border p-8 shadow-card text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <h2 className="text-lg font-bold text-primary">
            {toolName} is Intentionally Unsupported In-Browser
          </h2>

          <div className="text-xs text-secondary leading-relaxed text-left space-y-3 bg-surface-muted p-5 rounded-card border border-border">
            <p>
              Accurate rendering of {formatName} spreadsheets and presentations requires full proprietary Office typesetting engines (like Microsoft Office or headless LibreOffice server instances).
            </p>
            <p>
              Most online conversion utilities achieve this by secretly uploading your spreadsheets and slide decks to third-party cloud servers.
            </p>
            <p>
              <strong>PaperForge never uploads your files to external servers.</strong> Because a high-fidelity client-side conversion engine for {formatName} does not exist in pure browser JavaScript without server infrastructure, PaperForge explicitly labels this tool as unsupported rather than transmitting your private data.
            </p>
          </div>

          <div className="pt-4 flex items-center justify-center gap-3">
            <Link to="/">
              <Button variant="primary" size="md" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Back to Available Tools
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="secondary" size="md">
                Privacy Architecture
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};

