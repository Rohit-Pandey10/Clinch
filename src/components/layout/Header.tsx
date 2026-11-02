import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  FileText, 
  ChevronDown, 
  ShieldCheck, 
  Menu, 
  X, 
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { TOOLS } from '../../data/tools';
import { DynamicIcon } from '../common/DynamicIcon';
import { ThemeToggle } from '../common/ThemeToggle';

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

  const navLinks = [
    { label: 'Merge PDF', path: '/merge-pdf' },
    { label: 'Split PDF', path: '/split-pdf' },
    { label: 'Compress PDF', path: '/compress-pdf' },
    { label: 'Organize PDF', path: '/organize-pdf' },
  ];

  return (
    <header className="sticky top-0 z-50 h-[68px] bg-surface/90 backdrop-blur-md border-b border-border transition-colors">
      <div className="max-w-[1380px] mx-auto h-full px-4 sm:px-8 lg:px-12 flex items-center justify-between">
        {/* Left: Brand Logo & Wordmark */}
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5 group select-none">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white shadow-subtle group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-semibold text-base tracking-tight text-main">PaperForge</span>
              <span className="hidden sm:inline-block text-[10px] font-medium text-muted bg-surface-muted px-2 py-0.5 rounded border border-border/80">
                100% Client-Side
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Primary Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {/* Tools Mega Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setToolsOpen(!toolsOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-btn transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                toolsOpen 
                  ? 'text-primary bg-primary-soft' 
                  : 'text-muted hover:text-main hover:bg-surface-muted'
              }`}
              aria-expanded={toolsOpen}
              aria-haspopup="true"
            >
              All Tools
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${toolsOpen ? 'rotate-180' : ''}`} />
            </button>

            {toolsOpen && (
              <div className="absolute top-full left-0 mt-2 w-[640px] bg-surface rounded-card border border-border shadow-elevated p-4 grid grid-cols-2 gap-4 animate-in fade-in zoom-in-95 duration-150">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted px-2 mb-2">
                    Organize & Edit
                  </div>
                  <div className="space-y-0.5">
                    {TOOLS.filter(t => t.category === 'popular' || t.category === 'organize').slice(0, 5).map(tool => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-btn hover:bg-surface-muted text-sm text-main transition-colors group"
                      >
                        <DynamicIcon name={tool.iconName} className="w-4 h-4 text-muted group-hover:text-primary transition-colors" />
                        <div>
                          <div className="font-medium text-xs text-main">{tool.name}</div>
                          <div className="text-[11px] text-muted line-clamp-1">{tool.description}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted px-2 mb-2">
                    Convert & Utilities
                  </div>
                  <div className="space-y-0.5">
                    {TOOLS.filter(t => t.category === 'convert' || t.category === 'edit' || t.category === 'advanced').slice(0, 5).map(tool => (
                      <Link
                        key={tool.id}
                        to={tool.path}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-btn hover:bg-surface-muted text-sm text-main transition-colors group"
                      >
                        <DynamicIcon name={tool.iconName} className="w-4 h-4 text-muted group-hover:text-primary transition-colors" />
                        <div>
                          <div className="font-medium text-xs text-main flex items-center gap-1.5">
                            {tool.name}
                            {tool.badge && (
                              <span className="text-[9px] bg-primary-soft text-primary px-1 rounded font-semibold">
                                {tool.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted line-clamp-1">{tool.description}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="col-span-2 pt-2.5 border-t border-border flex items-center justify-between text-xs text-muted px-2">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-success" />
                    Processed entirely inside your browser
                  </span>
                  <Link to="/" className="text-primary hover:underline flex items-center gap-1 font-medium">
                    View full directory <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-1.5 text-sm font-medium rounded-btn transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                  isActive
                    ? 'text-primary bg-primary-soft'
                    : 'text-muted hover:text-main hover:bg-surface-muted'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right side items: Theme Toggle & GitHub */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />

          <Link
            to="/privacy"
            className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-muted hover:text-main transition-colors px-2.5 py-1.5 rounded-btn hover:bg-surface-muted"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-success" />
            <span>Privacy</span>
          </Link>

          <a
            href="https://github.com/Rohit-Pandey10/file-toolkit"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center text-xs font-medium text-muted hover:text-main transition-colors px-3 py-1.5 rounded-btn border border-border/80 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            GitHub
          </a>

          {/* Mobile Menu Trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-muted hover:text-main rounded-btn hover:bg-surface-muted border border-border/80 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-surface px-4 py-4 space-y-4 animate-in slide-in-from-top-2 duration-150">
          <div className="text-[11px] font-semibold text-muted uppercase tracking-wider">
            Quick Tools
          </div>
          <div className="grid grid-cols-2 gap-2">
            {TOOLS.slice(0, 8).map(tool => (
              <Link
                key={tool.id}
                to={tool.path}
                className="flex items-center gap-2 p-2 rounded-btn bg-surface-muted text-xs font-medium text-main hover:text-primary transition-colors"
              >
                <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-muted" />
                <span className="truncate">{tool.name}</span>
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted">
            <Link to="/privacy" className="flex items-center gap-1.5 text-main font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-success" />
              Privacy Architecture
            </Link>
            <a
              href="https://github.com/Rohit-Pandey10/file-toolkit"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              GitHub
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
