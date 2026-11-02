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

type CategoryTab = 'all' | 'popular' | 'organize' | 'convert' | 'edit' | 'optimize' | 'advanced';

const CATEGORIES: { id: CategoryTab; label: string }[] = [
  { id: 'all', label: 'All Tools' },
  { id: 'popular', label: 'Popular' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'advanced', label: 'Advanced' },
];

export const Home: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const navigate = useNavigate();

  const filteredTools = TOOLS.filter(tool => {
    let matchesCategory = false;
    if (activeCategory === 'all') {
      matchesCategory = true;
    } else if (activeCategory === 'popular') {
      matchesCategory = Boolean(tool.isPopular || tool.category === 'popular');
    } else if (activeCategory === 'optimize') {
      matchesCategory = tool.id === 'compress-pdf';
    } else if (activeCategory === 'convert') {
      matchesCategory = tool.category === 'convert' || tool.id === 'pdf-to-jpg' || tool.id === 'jpg-to-pdf';
    } else {
      matchesCategory = tool.category === activeCategory;
    }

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
    <div className="space-y-12 sm:space-y-16 pb-12">
      {/* 7.1 Intro Section: Compact 2-column layout on desktop */}
      <section className="pt-8 sm:pt-12 max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Eyebrow, Heading, Description, Privacy note */}
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-semibold uppercase tracking-wider text-primary">
              PDF TOOLS
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-tight text-main leading-[1.18]">
              Everything you need to work with PDFs.
            </h1>

            <p className="text-sm sm:text-base text-muted leading-relaxed max-w-xl">
              Merge, split, compress, convert and organize PDF files directly in your browser.
            </p>

            <div className="pt-2 flex items-center gap-2 text-xs text-muted">
              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
              <span>Your files are never uploaded. Processing happens on your device.</span>
            </div>
          </div>

          {/* Right Column: Functional Upload Dropzone / Tool Chooser */}
          <div className="lg:col-span-6">
            {!droppedFiles ? (
              <FileDropzone
                onFilesSelected={handleQuickUpload}
                multiple={true}
                title="Drop PDF files here"
                description="or choose files from your device"
              />
            ) : (
              <div className="bg-surface rounded-card border border-border p-6 shadow-subtle text-left space-y-4 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-main truncate max-w-xs sm:max-w-sm">
                        {droppedFiles.length === 1
                          ? droppedFiles[0].name
                          : `${droppedFiles.length} PDF files selected`}
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        {droppedFiles.length === 1
                          ? `${formatFileSize(droppedFiles[0].size)} • Choose an action for this document:`
                          : `${droppedFiles.reduce((acc, f) => acc + f.size, 0) > 0 ? formatFileSize(droppedFiles.reduce((acc, f) => acc + f.size, 0)) : ''} • Choose an action for these files:`}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setDroppedFiles(null)}
                    className="p-1 rounded text-muted hover:text-main hover:bg-surface-muted transition-colors"
                    title="Dismiss selection"
                    aria-label="Dismiss selection"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Single PDF Tool Choices */}
                {droppedFiles.length === 1 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-start gap-2 h-10 px-3 bg-surface hover:bg-surface-muted"
                      onClick={() => handleChooseTool('/compress-pdf')}
                      leftIcon={<Minimize2 className="w-3.5 h-3.5 text-primary shrink-0" />}
                    >
                      <span className="truncate">Compress PDF</span>
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-start gap-2 h-10 px-3 bg-surface hover:bg-surface-muted"
                      onClick={() => handleChooseTool('/split-pdf')}
                      leftIcon={<Scissors className="w-3.5 h-3.5 text-primary shrink-0" />}
                    >
                      <span className="truncate">Split PDF</span>
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-start gap-2 h-10 px-3 bg-surface hover:bg-surface-muted"
                      onClick={() => handleChooseTool('/organize-pdf')}
                      leftIcon={<LayoutGrid className="w-3.5 h-3.5 text-primary shrink-0" />}
                    >
                      <span className="truncate">Organize</span>
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-start gap-2 h-10 px-3 bg-surface hover:bg-surface-muted"
                      onClick={() => handleChooseTool('/rotate-pdf')}
                      leftIcon={<RotateCw className="w-3.5 h-3.5 text-primary shrink-0" />}
                    >
                      <span className="truncate">Rotate PDF</span>
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-start gap-2 h-10 px-3 bg-surface hover:bg-surface-muted"
                      onClick={() => handleChooseTool('/protect-pdf')}
                      leftIcon={<Lock className="w-3.5 h-3.5 text-primary shrink-0" />}
                    >
                      <span className="truncate">Protect PDF</span>
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="justify-start gap-2 h-10 px-3 bg-surface hover:bg-surface-muted"
                      onClick={() => handleChooseTool('/pdf-to-jpg')}
                      leftIcon={<FileImage className="w-3.5 h-3.5 text-primary shrink-0" />}
                    >
                      <span className="truncate">PDF to JPG</span>
                    </Button>
                  </div>
                )}

                {/* Multiple PDF Tool Choices */}
                {droppedFiles.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <Button
                      variant="primary"
                      size="md"
                      className="justify-center gap-2 h-11"
                      onClick={() => handleChooseTool('/merge-pdf')}
                      leftIcon={<Combine className="w-4 h-4" />}
                    >
                      Merge {droppedFiles.length} PDFs into one
                    </Button>

                    <Button
                      variant="secondary"
                      size="md"
                      className="justify-center gap-2 h-11 bg-surface hover:bg-surface-muted"
                      onClick={() => handleChooseTool('/organize-pdf')}
                      leftIcon={<LayoutGrid className="w-4 h-4 text-primary" />}
                    >
                      Organize all pages visually
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7.2 Search & Categories */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-btn border border-border overflow-x-auto max-w-full">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`text-xs font-medium px-3 py-1.5 rounded transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                  activeCategory === cat.id
                    ? 'bg-surface text-main shadow-subtle border border-border/80'
                    : 'text-muted hover:text-main'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PDF tools"
              className="w-full bg-surface border border-border rounded-btn pl-9 pr-8 py-2 text-xs text-main placeholder:text-muted focus:outline-none focus:border-border-strong focus:ring-1 focus:ring-primary transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted hover:text-main rounded"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 7.3 Tool Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTools.map(tool => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>

        {filteredTools.length === 0 && (
          <div className="text-center py-16 bg-surface rounded-card border border-border">
            <p className="text-sm text-muted">
              No tools found matching &quot;{searchQuery}&quot;.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3 text-xs"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
            >
              Reset search filters
            </Button>
          </div>
        )}
      </section>

      {/* Core Privacy & Architecture Features Banner */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="bg-surface rounded-card border border-border p-8 sm:p-10 shadow-subtle transition-colors">
          <div className="max-w-2xl mb-8">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-main">
              Engineered for absolute privacy and speed.
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
              Traditional PDF converters upload your private documents to external servers for processing. PaperForge runs entirely inside your browser.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-border">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-primary shrink-0">
                <Lock className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-main">Private by Design</h4>
                <p className="text-[11px] text-muted mt-0.5 leading-relaxed">
                  Your files are never uploaded. Processing happens on your device.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-primary shrink-0">
                <Zap className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-main">Instant Response</h4>
                <p className="text-[11px] text-muted mt-0.5 leading-relaxed">
                  Zero upload waiting times. Files are parsed instantly at your machine's native speed.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border flex items-center justify-center text-primary shrink-0">
                <Cpu className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-main">Open Standards</h4>
                <p className="text-[11px] text-muted mt-0.5 leading-relaxed">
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
