import React from 'react';
import { Lock, ShieldAlert, ArrowLeft, ExternalLink, HardDrive } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ToolLayout } from '../components/tools/ToolLayout';
import { Button } from '../components/common/Button';

export const ProtectPDF: React.FC = () => {
  return (
    <ToolLayout
      title="Protect PDF (Security Notice)"
      description="Cryptographic standards and client-side PDF password encryption status."
      iconName="Lock"
      badge="Unavailable"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Transparent Compliance Card */}
        <div className="bg-surface rounded-card border border-border p-8 shadow-card text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <h2 className="text-lg font-bold text-primary">
            Tool Intentionally Unavailable (Privacy Compliance)
          </h2>

          <div className="text-xs text-secondary leading-relaxed text-left space-y-3 bg-surface-muted p-5 rounded-card border border-border">
            <p>
              Under standard PDF specifications (ISO 32000-1 / Adobe Revision 5/6), standard PDF password encryption requires proprietary binary handlers (Standard Security Handler with AES-128 or AES-256 binary cipher streams and cross-reference table encryption).
            </p>
            <p>
              In pure client-side web technologies, open-source browser engines like <code>pdf-lib</code> do not natively generate binary Revision 6 AES encryption dictionaries. Many online tools secretly upload your confidential documents to external cloud servers to perform server-side encryption.
            </p>
            <p>
              <strong>PaperForge never sends your documents to external servers.</strong> In accordance with our core privacy principles and engineering transparency requirements, we strictly refuse to:
            </p>
            <ul className="list-disc list-inside space-y-1 pl-2 text-primary">
              <li>Upload your documents to external servers behind your back.</li>
              <li>Pretend ordinary metadata changes or viewer permissions are true AES password encryption.</li>
              <li>Generate pseudo-protected files that give a false sense of security.</li>
            </ul>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/">
              <Button variant="primary" size="md" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Explore Other Tools
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="secondary" size="md">
                Read Privacy Architecture
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};

