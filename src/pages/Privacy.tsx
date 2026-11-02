import React from 'react';
import { ShieldCheck, Lock, Cpu, EyeOff, ServerOff, FileCheck } from 'lucide-react';

export const Privacy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      {/* Title block */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="w-12 h-12 rounded-full bg-success-subtle text-success flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-primary">
          Privacy & Local Architecture
        </h1>
        <p className="text-sm text-secondary leading-relaxed">
          How PaperForge protects your confidential documents by running 100% inside your browser.
        </p>
      </div>

      {/* Grid of privacy tenets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-surface rounded-card border border-border shadow-subtle space-y-2">
          <div className="flex items-center gap-2.5 text-primary font-semibold text-sm">
            <ServerOff className="w-5 h-5 text-accent" />
            <h3>Zero Cloud Uploads</h3>
          </div>
          <p className="text-xs text-secondary leading-relaxed">
            Your files are never uploaded. Processing happens on your device. Unlike traditional PDF converters that transmit files to remote cloud servers for rendering, PaperForge performs every transformation inside your local browser memory.
          </p>
        </div>

        <div className="p-6 bg-surface rounded-card border border-border shadow-subtle space-y-2">
          <div className="flex items-center gap-2.5 text-primary font-semibold text-sm">
            <Cpu className="w-5 h-5 text-accent" />
            <h3>Client-Side Processing</h3>
          </div>
          <p className="text-xs text-secondary leading-relaxed">
            Document operations run directly on your device using vetted open-source libraries: pdf-lib, PDF.js, and SheetJS, with WebAssembly used specifically where needed (qpdf encryption and Tesseract neural net OCR).
          </p>
        </div>

        <div className="p-6 bg-surface rounded-card border border-border shadow-subtle space-y-2">
          <div className="flex items-center gap-2.5 text-primary font-semibold text-sm">
            <EyeOff className="w-5 h-5 text-accent" />
            <h3>No Analytics or Trackers</h3>
          </div>
          <p className="text-xs text-secondary leading-relaxed">
            We do not use Google Analytics, advertising tracking pixels, telemetry scripts, or behavior recorders. We do not know who you are or what documents you open.
          </p>
        </div>

        <div className="p-6 bg-surface rounded-card border border-border shadow-subtle space-y-2">
          <div className="flex items-center gap-2.5 text-primary font-semibold text-sm">
            <FileCheck className="w-5 h-5 text-accent" />
            <h3>Memory Cleansing</h3>
          </div>
          <p className="text-xs text-secondary leading-relaxed">
            When you finish an operation or navigate away, allocated blob URLs are explicitly revoked via <code>URL.revokeObjectURL()</code> to prevent memory accumulation and protect file secrecy.
          </p>
        </div>
      </div>

      {/* Technical architecture breakdown */}
      <div className="bg-surface rounded-card border border-border p-8 space-y-4 shadow-subtle">
        <h2 className="text-base font-bold text-primary">Technical Architecture Comparison</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border text-secondary">
                <th className="py-2.5 font-semibold">Aspect</th>
                <th className="py-2.5 font-semibold text-red-600">Traditional Online PDF Tools</th>
                <th className="py-2.5 font-semibold text-success">PaperForge Architecture</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 text-secondary">
              <tr>
                <td className="py-2.5 font-medium text-primary">File Processing Location</td>
                <td className="py-2.5">Uploaded to external AWS/GCP servers</td>
                <td className="py-2.5 text-primary font-medium">Your computer&apos;s browser memory (RAM)</td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-primary">Storage Lifetime</td>
                <td className="py-2.5">Stored for 1-2 hours on third-party disks</td>
                <td className="py-2.5 text-primary font-medium">0 seconds (never written to server disk)</td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-primary">Data Interception Risk</td>
                <td className="py-2.5">Subject to network interception & subpoena</td>
                <td className="py-2.5 text-primary font-medium">None (data stays offline on device)</td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-primary">Internet Connection</td>
                <td className="py-2.5">Constant high upload bandwidth required</td>
                <td className="py-2.5 text-primary font-medium">Works completely offline once assets are cached</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Hosting & Environmental Notice */}
      <div className="bg-surface rounded-card border border-border p-6 space-y-3 shadow-subtle text-xs text-secondary leading-relaxed">
        <h3 className="text-sm font-semibold text-primary">Hosting & Security Environment Notice</h3>
        <p>
          PaperForge&apos;s static web assets (HTML, JavaScript, CSS, and WebAssembly) are hosted on Netlify Edge CDN. Processing occurs exclusively inside your browser on your device; your files are never transmitted across network wires.
        </p>
        <p>
          Please note: Third-party browser extensions or packet sniffers on your own local device or local area network can potentially inspect browser DOM activity. Ensure you use a trusted browser environment and inspect our open-source code directly on{' '}
          <a
            href="https://github.com/Rohit-Pandey10/file-toolkit"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline font-medium hover:text-accent-hover"
          >
            GitHub (Rohit-Pandey10/file-toolkit)
          </a>.
        </p>
      </div>
    </div>
  );
};

