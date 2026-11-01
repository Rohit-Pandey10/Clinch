import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Search, 
  FileCheck2, 
  Cpu, 
  Zap, 
  Lock,
  ArrowRight
} from 'lucide-react';
import { TOOLS } from '../data/tools';
import { ToolCard } from '../components/tools/ToolCard';
import { FileDropzone } from '../components/upload/FileDropzone';
import { ToolCategory } from '../types';

export const Home: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<ToolCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const filteredTools = TOOLS.filter(tool => {
    const matchesCategory = activeCategory === 'all' || tool.category === activeCategory;
    const matchesSearch = tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tool.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleQuickUpload = (files: File[]) => {
    if (files.length === 0) return;
    if (files.length > 1) {
      // If multiple files dropped, navigate to Merge PDF
      navigate('/merge-pdf', { state: { initialFiles: files } });
    } else {
      // Single file - default to organize or inspect
      navigate('/organize-pdf', { state: { initialFiles: files } });
    }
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

        {/* Quick Dropzone */}
        <div className="mt-8 max-w-xl mx-auto">
          <FileDropzone
            onFilesSelected={handleQuickUpload}
            multiple={true}
            title="Drop files here to get started immediately"
            description="Drop multiple PDFs to merge, or a single PDF to organize and inspect."
          />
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
              Traditional PDF converters upload your private documents to external servers for processing. PaperForge runs entirely inside your browser using WebAssembly.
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
                  Documents never touch any server. All transformations occur exclusively in browser RAM.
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

