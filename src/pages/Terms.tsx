import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ChevronLeft, ShieldCheck, Cpu, Scale } from 'lucide-react';
import { APP_VERSION } from '../utils/friendlyErrors';
import { APP_NAME } from '../constants/app';

export const Terms: React.FC = () => {
  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 select-none">
      <div>
        <Link
          to="/"
          aria-label="Back to all tools"
          className="inline-flex items-center gap-1.5 text-caption font-medium text-text-2 hover:text-text-1 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to all tools</span>
        </Link>
      </div>

      <div className="bg-[var(--bg-card)] rounded-card p-6 sm:p-10 shadow-elevated border border-[var(--border)] space-y-8">
        <div className="text-center max-w-[68ch] mx-auto space-y-2">
          <div className="w-12 h-12 rounded-full bg-[var(--accent-tint)] text-[var(--accent-text)] flex items-center justify-center mx-auto mb-2">
            <Scale className="w-6 h-6 stroke-[2]" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-text-1">
            Terms of Service
          </h1>
          <p className="text-md leading-[1.65] text-text-2 max-w-[62ch] mx-auto">
            {APP_NAME} · Version {APP_VERSION} · Plain-English Terms
          </p>
        </div>

        <div className="space-y-6 text-sm text-text-2 leading-relaxed">
          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-base font-semibold text-text-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-success" />
              1. 100% In-Browser Execution & File Ownership
            </h2>
            <p className="max-w-[68ch]">
              Clinch is a client-side web application. All document operations—merging, splitting, compressing, converting, editing, OCR, and password handling—execute solely within your web browser’s memory (RAM).
            </p>
            <p className="text-text-1 font-medium max-w-[68ch]">
              We never upload, copy, store, inspect, or retain your files. You retain full and exclusive ownership, copyright, and control of all documents you process.
            </p>
          </section>

          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-base font-semibold text-text-1 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-accent" />
              2. Open Source & Permissive Licensing
            </h2>
            <p className="max-w-[68ch]">
              Clinch is free, open-source software distributed under the MIT License. You are free to use, inspect, fork, and self-host this application for personal, academic, or commercial purposes.
            </p>
          </section>

          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-base font-semibold text-text-1 flex items-center gap-2">
              <FileText className="w-4 h-4 text-text-2" />
              3. Disclaimer of Warranties
            </h2>
            <p className="max-w-[68ch]">
              The software is provided &ldquo;as is&rdquo;, without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement.
            </p>
            <p className="max-w-[68ch]">
              Because all calculations happen on your hardware, processing performance depends on your device&apos;s available memory and CPU. Always maintain backups of your essential documents.
            </p>
          </section>

          <section className="space-y-2 p-4 mac-inset-group">
            <h2 className="text-base font-semibold text-text-1">
              4. Changes & Updates
            </h2>
            <p className="max-w-[68ch]">
              Any updates to these Terms will be reflected on this page with an updated version number. Since Clinch requires no user accounts, no personal notifications are sent.
            </p>
          </section>
        </div>

        <div className="text-center pt-2 text-caption text-text-3 tabular-nums">
          <span>Effective Date: 2026 · {APP_NAME} v{APP_VERSION}</span>
        </div>
      </div>
    </div>
  );
};

