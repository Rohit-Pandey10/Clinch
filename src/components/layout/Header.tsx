import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  FileText, 
  ChevronDown, 
  ShieldCheck, 
  Menu, 
  X, 
  Layers, 
  Maximize2, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { TOOLS } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';

export const Header: React.FC = () => {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  // Close dropdown on outside click or route change
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setToolsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setToolsOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-50 bg-bg/90 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white shadow-subtle group-hover:scale-105 transition-transform">
            <FileText className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-base tracking-tight text-primary">PaperForge</span>
          </div>
          <span className="text-[10px] font-medium bg-surface text-secondary px-1.5 py-0.5 rounded border border-border">
            100% Client-Side
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          {/* Tools Mega Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setToolsOpen(!toolsOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-btn transition-colors ${
                toolsOpen ? 'text-primary bg-surface-muted' : 'text-secondary hover:text-primary'
              }`}
            >
              All Tools
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${toolsOpen ? 'rotate-180' : ''}`} />
            </button>

            {toolsOpen && (
              <div className="absolute top-full left-0 mt-2 w-[640px] bg-surface rounded-card border border-border shadow-elevated p-4 grid grid-cols-2 gap-4 animate-in fade-in zoom-in-95 duration-150">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-secondary px-2 mb-2">
                    Organize & Edit
                  </div>
                  <div className="space-y-0.5">
                    {TOOLS.filter(t => t.category === 'popular' || t.category === 'organize').slice(0, 5).map(tool => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-btn hover:bg-surface-muted text-sm text-primary transition-colors group"
                      >
                        <DynamicIcon name={tool.iconName} className="w-4 h-4 text-secondary group-hover:text-accent transition-colors" />
                        <div>
                          <div className="font-medium text-xs text-primary">{tool.name}</div>
                          <div className="text-[11px] text-secondary line-clamp-1">{tool.description}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-secondary px-2 mb-2">
                    Convert & Utilities
                  </div>
                  <div className="space-y-0.5">
                    {TOOLS.filter(t => t.category === 'convert' || t.category === 'edit' || t.category === 'advanced').slice(0, 5).map(tool => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-btn hover:bg-surface-muted text-sm text-primary transition-colors group"
                      >
                        <DynamicIcon name={tool.iconName} className="w-4 h-4 text-secondary group-hover:text-accent transition-colors" />
                        <div>
                          <div className="font-medium text-xs text-primary flex items-center gap-1.5">
                            {tool.name}
                            {tool.badge && (
                              <span className="text-[9px] bg-accent-subtle text-accent px-1 rounded font-semibold">
                                {tool.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-secondary line-clamp-1">{tool.description}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="col-span-2 pt-2 border-t border-border flex items-center justify-between text-xs text-secondary px-2">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-success" />
                    Processed entirely inside your browser
                  </span>
                  <Link to="/" className="text-accent hover:underline flex items-center gap-1 font-medium">
                    View full toolkit <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/merge-pdf"
            className="px-3 py-1.5 text-sm font-medium text-secondary hover:text-primary transition-colors rounded-btn hover:bg-surface-muted"
          >
            Merge PDF
          </Link>
          <Link
            to="/split-pdf"
            className="px-3 py-1.5 text-sm font-medium text-secondary hover:text-primary transition-colors rounded-btn hover:bg-surface-muted"
          >
            Split PDF
          </Link>
          <Link
            to="/compress-pdf"
            className="px-3 py-1.5 text-sm font-medium text-secondary hover:text-primary transition-colors rounded-btn hover:bg-surface-muted"
          >
            Compress PDF
          </Link>
          <Link
            to="/organize-pdf"
            className="px-3 py-1.5 text-sm font-medium text-secondary hover:text-primary transition-colors rounded-btn hover:bg-surface-muted"
          >
            Organize PDF
          </Link>
        </nav>

        {/* Right side items */}
        <div className="hidden sm:flex items-center gap-3">
          <Link
            to="/privacy"
            className="flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-primary transition-colors px-2.5 py-1.5 rounded-btn hover:bg-surface-muted"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-success" />
            <span>Privacy</span>
          </Link>
          <a
            href="https://github.com/Rohit-Pandey10/file-toolkit"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-secondary hover:text-primary transition-colors px-2.5 py-1.5 rounded-btn hover:bg-surface-muted"
          >
            GitHub
          </a>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-secondary hover:text-primary rounded-btn hover:bg-surface-muted"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-surface px-4 py-4 space-y-3">
          <div className="text-xs font-semibold text-secondary uppercase tracking-wider mb-2">Popular Tools</div>
          <div className="grid grid-cols-2 gap-2">
            {TOOLS.slice(0, 8).map(tool => (
              <Link
                key={tool.id}
                to={tool.path}
                className="flex items-center gap-2 p-2 rounded-btn bg-surface-muted text-xs font-medium text-primary"
              >
                <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-secondary" />
                <span className="truncate">{tool.name}</span>
              </Link>
            ))}
          </div>
          <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-secondary">
            <Link to="/privacy" className="flex items-center gap-1 text-primary">
              <ShieldCheck className="w-3.5 h-3.5 text-success" />
              Privacy & Security
            </Link>
            <Link to="/" className="text-accent font-medium">All Tools</Link>
          </div>
        </div>
      )}
    </header>
  );
};

