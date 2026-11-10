import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ChevronLeft, ShieldCheck, Cpu, Scale } from 'lucide-react';
import { APP_VERSION } from '../utils/friendlyErrors';
import { APP_NAME } from '../constants/app';

export const Terms: React.FC = () => {
  return (
    <div className="max-w-[840px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 select-none">
      <div>
        <Link
          to="/"
          aria-label="Back to all tools"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-mac-secondary hover:text-mac-text transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to all tools</span>
        </Link>
      </div>

      <div className="mac-glass-window rounded-mac p-6 sm:p-10 shadow-2xl border border-white/20 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <div className="w-12 h-12 rounded-full bg-mac-accent/15 text-mac-accent flex items-center justify-center mx-auto mb-2">
            <Scale className="w-6 h-6 stroke-[2]" />
          </div>
          <h1 className="text-xl sm:text-[26px] font-bold tracking-tight text-mac-text">
            Terms of Service
          </h1>
          <p className="text-xs sm:text-[13px] text-mac-secondary leading-relaxed">
            {APP_NAME} · Version {APP_VERSION} · Plain-English Terms
          </p>
        </div>

        <div className="space-y-6 text-xs text-mac-secondary leading-relaxed">
          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-sm font-semibold text-mac-text flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-success" />
              1. 100% In-Browser Execution & File Ownership
            </h2>
            <p>
              PaperForge is a client-side web application. All document operations—merging, splitting, compressing, converting, editing, OCR, and password handling—execute solely within your web browser’s memory (RAM).
            </p>
            <p className="text-mac-text font-medium">
              We never upload, copy, store, inspect, or retain your files. You retain full and exclusive ownership, copyright, and control of all documents you process.
            </p>
          </section>

          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-sm font-semibold text-mac-text flex items-center gap-2">
              <Cpu className="w-4 h-4 text-mac-accent" />
              2. Open Source & Permissive Licensing
            </h2>
            <p>
              PaperForge is free, open-source software distributed under the MIT License. You are free to use, inspect, fork, and self-host this application for personal, academic, or commercial purposes.
            </p>
          </section>

          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-sm font-semibold text-mac-text flex items-center gap-2">
              <FileText className="w-4 h-4 text-mac-secondary" />
              3. Disclaimer of Warranties
            </h2>
            <p>
              The software is provided &ldquo;as is&rdquo;, without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement.
            </p>
            <p>
              Because all calculations happen on your hardware, processing performance depends on your device&apos;s available memory and CPU. Always maintain backups of your essential documents.
            </p>
          </section>

          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-sm font-semibold text-mac-text">
              4. Changes & Updates
            </h2>
            <p>
              Any updates to these Terms will be reflected on this page with an updated version number. Since PaperForge requires no user accounts, no personal notifications are sent.
            </p>
          </section>
        </div>

        <div className="text-center pt-2 text-[11px] text-mac-tertiary">
          <span>Effective Date: 2026 · {APP_NAME} v{APP_VERSION}</span>
        </div>
      </div>
    </div>
  );
};

