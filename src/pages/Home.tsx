import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Search, 
  Cpu, 
  Zap, 
  Lock,
  Combine,
  Minimize2,
  Scissors,
  LayoutGrid,
  RotateCw,
  FileImage,
  X,
  FileText
} from 'lucide-react';
import { TOOLS } from '../data/tools';
import { ToolCard } from '../components/tools/ToolCard';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Button } from '../components/common/Button';
import { formatFileSize } from '../utils/formatFileSize';
import { ToolCategory } from '../types';

export const Home: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<ToolCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const navigate = useNavigate();

  const filteredTools = TOOLS.filter(tool => {
    const matchesCategory = activeCategory === 'all' || tool.category === activeCategory;
    const matchesSearch = tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tool.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleQuickUpload = (files: File[]) => {
    if (!files || files.length === 0) return;

    // Check non-PDF extensions first
    const firstExt = files[0].name.toLowerCase();
    const isImage = /\.(jpe?g|png|webp|bmp|tiff)$/i.test(firstExt);
    const isDocx = /\.docx$/i.test(firstExt);
    const isSpreadsheet = /\.(xlsx|xls|csv)$/i.test(firstExt);
    const isPptx = /\.pptx$/i.test(firstExt);

    if (isImage) {
      navigate('/jpg-to-pdf', { state: { initialFiles: files } });
      return;
    }
    if (isDocx) {
      navigate('/word-to-pdf', { state: { initialFiles: files } });
      return;
    }
    if (isSpreadsheet) {
      navigate('/excel-to-pdf', { state: { initialFiles: files } });
      return;
    }
    if (isPptx) {
      navigate('/powerpoint-to-pdf', { state: { initialFiles: files } });
      return;
    }

    // PDF files: show chooser
    setDroppedFiles(files);
  };

  const handleChooseTool = (path: string) => {
    if (!droppedFiles) return;
    navigate(path, { state: { initialFiles: droppedFiles } });
  };

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="pt-8 sm:pt-14 text-center max-w-4xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs text-secondary mb-6 shadow-subtle">
          <ShieldCheck className="w-3.5 h-3.5 text-success" />
          <span className="font-medium text-primary">100% Client-Side Architecture</span>
          <span className="text-secondary">•</span>
          <span>Files never leave your browser</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-primary leading-[1.15]">
          Everything you need to work with PDFs.
        </h1>

        <p className="mt-4 text-sm sm:text-base text-secondary max-w-2xl mx-auto leading-relaxed">
          Simple, private, and powerful PDF tools. Merge, split, compress, organize, and convert documents directly inside your browser with zero server uploads.
        </p>

        {/* Quick Dropzone & Tool Chooser */}
        <div className="mt-8 max-w-xl mx-auto">
          {!droppedFiles ? (
            <FileDropzone
              onFilesSelected={handleQuickUpload}
              multiple={true}
              title="Drop files here to get started immediately"
              description="Drop multiple PDFs to merge, or a single document to edit, convert, or compress."
            />
          ) : (
            <div className="bg-surface rounded-card border border-border p-6 shadow-subtle text-left space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-accent-subtle text-accent flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-primary truncate max-w-xs sm:max-w-sm">
                      {droppedFiles.length === 1
                        ? droppedFiles[0].name
                        : `${droppedFiles.length} PDF files selected`}
                    </h3>
                    <p className="text-xs text-secondary mt-0.5">
                      {droppedFiles.length === 1
                        ? `${formatFileSize(droppedFiles[0].size)} • Choose an action for this document:`
                        : `${droppedFiles.map(f => f.name).join(', ').slice(0, 50)}...`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setDroppedFiles(null)}
                  className="text-secondary hover:text-primary p-1 rounded-md hover:bg-surface-muted transition-colors"
                  aria-label="Cancel and select different files"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {droppedFiles.length > 1 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => handleChooseTool('/merge-pdf')}
                    className="flex items-center gap-3 p-3.5 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 text-left transition-all group"
                  >
                    <div className="w-8 h-8 rounded-btn bg-surface-muted border border-border flex items-center justify-center text-primary group-hover:text-accent group-hover:border-accent/40">
                      <Combine className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-primary group-hover:text-accent">Merge PDF</div>
                      <div className="text-[11px] text-secondary">Combine all files into one</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleChooseTool('/organize-pdf')}
                    className="flex items-center gap-3 p-3.5 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 text-left transition-all group"
                  >
                    <div className="w-8 h-8 rounded-btn bg-surface-muted border border-border flex items-center justify-center text-primary group-hover:text-accent group-hover:border-accent/40">
                      <LayoutGrid className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-primary group-hover:text-accent">Organize PDF</div>
                      <div className="text-[11px] text-secondary">Reorder pages visually</div>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                  <button
                    onClick={() => handleChooseTool('/compress-pdf')}
                    className="flex flex-col items-start p-3 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 transition-all group"
                  >
                    <Minimize2 className="w-4 h-4 text-accent mb-1.5" />
                    <span className="text-xs font-semibold text-primary group-hover:text-accent">Compress PDF</span>
                    <span className="text-[10px] text-secondary">Reduce size</span>
                  </button>

                  <button
                    onClick={() => handleChooseTool('/split-pdf')}
                    className="flex flex-col items-start p-3 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 transition-all group"
                  >
                    <Scissors className="w-4 h-4 text-accent mb-1.5" />
                    <span className="text-xs font-semibold text-primary group-hover:text-accent">Split PDF</span>
                    <span className="text-[10px] text-secondary">Extract pages</span>
                  </button>

                  <button
                    onClick={() => handleChooseTool('/organize-pdf')}
                    className="flex flex-col items-start p-3 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 transition-all group"
                  >
                    <LayoutGrid className="w-4 h-4 text-accent mb-1.5" />
                    <span className="text-xs font-semibold text-primary group-hover:text-accent">Organize</span>
                    <span className="text-[10px] text-secondary">Reorder pages</span>
                  </button>

                  <button
                    onClick={() => handleChooseTool('/rotate-pdf')}
                    className="flex flex-col items-start p-3 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 transition-all group"
                  >
                    <RotateCw className="w-4 h-4 text-accent mb-1.5" />
                    <span className="text-xs font-semibold text-primary group-hover:text-accent">Rotate PDF</span>
                    <span className="text-[10px] text-secondary">Turn pages</span>
                  </button>

                  <button
                    onClick={() => handleChooseTool('/protect-pdf')}
                    className="flex flex-col items-start p-3 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 transition-all group"
                  >
                    <Lock className="w-4 h-4 text-accent mb-1.5" />
                    <span className="text-xs font-semibold text-primary group-hover:text-accent">Protect PDF</span>
                    <span className="text-[10px] text-secondary">Encrypt file</span>
                  </button>

                  <button
                    onClick={() => handleChooseTool('/pdf-to-jpg')}
                    className="flex flex-col items-start p-3 rounded-card border border-border hover:border-accent hover:bg-accent-subtle/20 transition-all group"
                  >
                    <FileImage className="w-4 h-4 text-accent mb-1.5" />
                    <span className="text-xs font-semibold text-primary group-hover:text-accent">PDF to JPG</span>
                    <span className="text-[10px] text-secondary">Export images</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Tools Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Category Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-surface-muted rounded-btn border border-border overflow-x-auto max-w-full">
            {(['all', 'popular', 'organize', 'convert', 'edit', 'advanced'] as const).map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`text-xs font-medium px-3 py-1.5 rounded transition-colors whitespace-nowrap capitalize ${
                  activeCategory === cat
                    ? 'bg-surface text-primary shadow-subtle border border-border'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {cat === 'all' ? 'All Tools' : cat}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools..."
              className="w-full bg-surface border border-border rounded-btn pl-9 pr-3 py-1.5 text-xs text-primary placeholder-secondary focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
        </div>

        {/* Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTools.map(tool => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>

        {filteredTools.length === 0 && (
          <div className="text-center py-16 bg-surface rounded-card border border-border">
            <p className="text-sm text-secondary">
              No tools found matching &quot;{searchQuery}&quot;.
            </p>
          </div>
        )}
      </section>

      {/* Core Privacy & Architecture Features Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-surface rounded-card border border-border p-8 sm:p-10 shadow-subtle">
          <div className="max-w-2xl mb-8">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-primary">
              Engineered for absolute privacy and speed.
            </h2>
            <p className="text-xs sm:text-sm text-secondary mt-1 leading-relaxed">
              Traditional PDF converters upload your private documents to external servers for processing. PaperForge runs entirely inside your browser.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-border">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-primary shrink-0">
                <Lock className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-primary">Private by Design</h4>
                <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                  Your files are never uploaded. Processing happens on your device.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-primary shrink-0">
                <Zap className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-primary">Instant Response</h4>
                <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                  Zero upload waiting times. Files are parsed instantly at your machine's native speed.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-primary shrink-0">
                <Cpu className="w-4 h-4 text-accent" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-primary">Open Standards</h4>
                <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                  Built on standardized, audited open-source engines including pdf-lib and PDF.js.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

