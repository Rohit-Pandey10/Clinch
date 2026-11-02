import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, HardDrive, Cpu, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border bg-surface mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Col 1: Identity */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-accent flex items-center justify-center text-white font-bold text-xs">
                P
              </div>
              <span className="font-semibold text-sm tracking-tight text-primary">PaperForge</span>
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              A private, fast, and completely client-side document toolkit. Process and convert PDF files directly in your web browser.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-success font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Your files are never uploaded. Processing happens on your device.</span>
            </div>
          </div>

          {/* Col 2: Organize & Security */}
          <div>
            <h4 className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">Organize & Security</h4>
            <ul className="space-y-2 text-xs text-secondary">
              <li><Link to="/merge-pdf" className="hover:text-primary transition-colors">Merge PDF</Link></li>
              <li><Link to="/split-pdf" className="hover:text-primary transition-colors">Split PDF</Link></li>
              <li><Link to="/organize-pdf" className="hover:text-primary transition-colors">Organize & Reorder</Link></li>
              <li><Link to="/rotate-pdf" className="hover:text-primary transition-colors">Rotate Pages</Link></li>
              <li><Link to="/delete-pages" className="hover:text-primary transition-colors">Delete Pages</Link></li>
              <li><Link to="/protect-pdf" className="hover:text-primary transition-colors">Protect PDF</Link></li>
              <li><Link to="/unlock-pdf" className="hover:text-primary transition-colors">Unlock PDF</Link></li>
            </ul>
          </div>

          {/* Col 3: Conversions & Edit */}
          <div>
            <h4 className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">Convert & Edit</h4>
            <ul className="space-y-2 text-xs text-secondary">
              <li><Link to="/pdf-to-jpg" className="hover:text-primary transition-colors">PDF to JPG</Link></li>
              <li><Link to="/jpg-to-pdf" className="hover:text-primary transition-colors">JPG to PDF</Link></li>
              <li><Link to="/compress-pdf" className="hover:text-primary transition-colors">Compress PDF</Link></li>
              <li><Link to="/excel-to-pdf" className="hover:text-primary transition-colors">Excel to PDF</Link></li>
              <li><Link to="/powerpoint-to-pdf" className="hover:text-primary transition-colors">PowerPoint to PDF</Link></li>
              <li><Link to="/ocr-pdf" className="hover:text-primary transition-colors">OCR Scanned PDF</Link></li>
              <li><Link to="/watermark" className="hover:text-primary transition-colors">Add Watermark</Link></li>
              <li><Link to="/pdf-to-word" className="hover:text-primary transition-colors">PDF to Word</Link></li>
            </ul>
          </div>

          {/* Col 4: Privacy & Specs */}
          <div>
            <h4 className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">Specifications</h4>
            <ul className="space-y-2 text-xs text-secondary">
              <li className="flex items-center gap-2">
                <HardDrive className="w-3.5 h-3.5 text-secondary" />
                <span>Hosting: Netlify Edge</span>
              </li>
              <li className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-secondary" />
                <span>Engine: pdf-lib, PDF.js, Tesseract.js</span>
              </li>
              <li><Link to="/privacy" className="text-accent hover:underline font-medium">Privacy Architecture</Link></li>
              <li>
                <span className="inline-block px-1.5 py-0.5 rounded bg-surface-muted text-[10px] font-mono text-secondary">
                  v1.0.0-release
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-secondary">
          <div>
            © {new Date().getFullYear()} PaperForge. Open-source personal PDF workspace.
          </div>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <a href="https://github.com/Rohit-Pandey10/file-toolkit" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">GitHub Repository</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

