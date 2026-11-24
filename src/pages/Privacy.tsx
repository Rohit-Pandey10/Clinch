import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ChevronLeft, ServerOff, Cpu, EyeOff, FileCheck, ExternalLink } from 'lucide-react';
import { APP_NAME, REPO_URL } from '../config/brand';

export const Privacy: React.FC = () => {
  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 select-none">
      {/* Back button */}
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

      {/* Main Privacy Window */}
      <div className="bg-[var(--bg-card)] rounded-card p-6 sm:p-10 shadow-elevated border border-[var(--border)] space-y-8">
        {/* Title block */}
        <div className="text-center max-w-[68ch] mx-auto space-y-2">
          <div className="w-12 h-12 rounded-full bg-[var(--success-bg)] text-[var(--success-fg)] flex items-center justify-center mx-auto mb-2">
            <ShieldCheck className="w-6 h-6 stroke-[2]" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-text-1">
            Privacy & Local Architecture
          </h1>
          <p className="text-md leading-[1.65] text-text-2 max-w-[62ch] mx-auto">
            How {APP_NAME} protects your confidential documents with 100% in-browser processing and zero cloud uploads.
          </p>
        </div>

        {/* Grid of privacy tenets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 mac-inset-group space-y-2">
            <div className="flex items-center gap-2 text-text-1 font-semibold text-base">
              <ServerOff className="w-4 h-4 text-accent stroke-[1.75]" />
              <h2 className="text-base font-semibold">Zero Cloud Uploads</h2>
            </div>
            <p className="text-sm leading-relaxed text-text-2 max-w-[68ch]">
              Your files are never uploaded. Processing happens on your device. Unlike traditional PDF converters that transmit files to remote cloud servers for rendering, {APP_NAME} performs every transformation inside your local browser memory.
            </p>
          </div>

          <div className="p-4 mac-inset-group space-y-2">
            <div className="flex items-center gap-2 text-text-1 font-semibold text-base">
              <Cpu className="w-4 h-4 text-accent stroke-[1.75]" />
              <h2 className="text-base font-semibold">Client-Side Processing</h2>
            </div>
            <p className="text-sm leading-relaxed text-text-2 max-w-[68ch]">
              Document operations run directly on your device using vetted open-source libraries: pdf-lib, PDF.js, and SheetJS, with WebAssembly used specifically where needed (qpdf encryption and Tesseract neural net OCR).
            </p>
          </div>

          <div className="p-4 mac-inset-group space-y-2">
            <div className="flex items-center gap-2 text-text-1 font-semibold text-base">
              <EyeOff className="w-4 h-4 text-accent stroke-[1.75]" />
              <h2 className="text-base font-semibold">No Analytics, Trackers, or Cookies</h2>
            </div>
            <p className="text-sm leading-relaxed text-text-2 max-w-[68ch]">
              We do not use Google Analytics, advertising tracking pixels, or third-party behavior recorders. An optional cookieless, self-hosted aggregate event counter (for anonymous page views and completed tool totals only) is strictly disabled by default. It never transmits file names, file contents, or personal data.
            </p>
          </div>

          <div className="p-4 mac-inset-group space-y-2">
            <div className="flex items-center gap-2 text-text-1 font-semibold text-base">
              <FileCheck className="w-4 h-4 text-accent stroke-[1.75]" />
              <h2 className="text-base font-semibold">Memory Cleansing</h2>
            </div>
            <p className="text-sm leading-relaxed text-text-2 max-w-[68ch]">
              When you finish an operation or navigate away, allocated blob URLs are explicitly revoked via <code>URL.revokeObjectURL()</code> to prevent memory accumulation and protect file secrecy.
            </p>
          </div>
        </div>

        {/* Offline Proof & Airplane Mode (Requirement 8) */}
        <div data-testid="airplane-mode-proof-card" className="p-4.5 rounded-[12px] bg-accent/5 border border-accent/25 space-y-3">
          <div className="flex items-center gap-2 text-text-1 font-semibold text-base">
            <span className="text-base">✈️</span>
            <h2 className="text-base font-semibold">Offline Proof: Try Airplane Mode</h2>
          </div>
          <p className="text-sm leading-relaxed text-text-2 max-w-[68ch]">
            Want immediate physical proof that {APP_NAME} never uploads your files? Turn on Airplane mode or disconnect your Wi-Fi right now. Every PDF tool—Merge, Compress, Organize, Add Text, Watermark, and Unlock—will continue functioning with 100% speed and precision because all document processing executes completely in local memory.
          </p>
        </div>

        {/* Mobile PWA & Web Share Target Note (Requirement 6) */}
        <div data-testid="share-target-privacy-note" className="p-4 mac-inset-group space-y-2">
          <div className="flex items-center gap-2 text-text-1 font-semibold text-base">
            <ShieldCheck className="w-4 h-4 text-accent stroke-[1.75]" />
            <h2 className="text-base font-semibold">Mobile Share Target &amp; Platform Support</h2>
          </div>
          <p className="text-sm leading-relaxed text-text-2 max-w-[68ch]">
            When installed as a Progressive Web App (PWA) on Android Chrome, {APP_NAME} integrates with the native Android share menu via Web Share Target. Files shared into {APP_NAME} are passed directly into browser RAM and the local Service Worker cache without transmitting a single byte over the network. On iOS Safari, Apple does not yet support the PWA Web Share Target standard; use the regular in-app file picker instead.
          </p>
        </div>

        {/* Technical architecture comparison */}
        <div className="mac-inset-group p-4 space-y-3">
          <h2 className="text-sm font-bold text-text-1 capitalize tracking-normal">
            Technical architecture comparison
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border text-text-2">
                  <th className="py-2 font-semibold">Aspect</th>
                  <th className="py-2 font-semibold text-danger">Traditional Cloud PDF Tools</th>
                  <th className="py-2 font-semibold text-success">{APP_NAME} Native In-Browser</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-2">
                <tr>
                  <td className="py-2.5 font-medium text-text-1">File Processing Location</td>
                  <td className="py-2.5">Uploaded to external servers</td>
                  <td className="py-2.5 text-text-1 font-medium">Your computer&apos;s browser memory (RAM)</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium text-text-1">Storage Lifetime</td>
                  <td className="py-2.5">Stored for hours on third-party disks</td>
                  <td className="py-2.5 text-text-1 font-medium">0 seconds (never written to server disk)</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium text-text-1">Network Exposure Risk</td>
                  <td className="py-2.5">Document bytes transmitted across third-party networks</td>
                  <td className="py-2.5 text-text-1 font-medium">Document data remains entirely local within your browser session</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium text-text-1">Hosting & Delivery</td>
                  <td className="py-2.5">Proprietary server backends processing file uploads</td>
                  <td className="py-2.5 text-text-1 font-medium">Static application assets hosted on Vercel and delivered securely over HTTPS</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium text-text-1">Offline Capability</td>
                  <td className="py-2.5">Constant high upload bandwidth required</td>
                  <td className="py-2.5 text-text-1 font-medium">Works completely offline once assets are cached</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* GitHub Link Footer */}
        <div className="text-center pt-2">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-accent-text hover:underline font-medium"
          >
            <span>Verify source code on GitHub (Rohit-Pandey10/clinch)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
