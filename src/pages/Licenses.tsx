import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Award, ExternalLink, Search, CheckCircle } from 'lucide-react';
import { OPEN_SOURCE_LICENSES } from '../data/licensesData';
import { APP_VERSION, GITHUB_REPO_URL } from '../utils/friendlyErrors';
import { APP_NAME } from '../constants/app';

export const Licenses: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLicenses = OPEN_SOURCE_LICENSES.filter(pkg => 
    pkg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pkg.license.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pkg.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <Award className="w-6 h-6 stroke-[2]" />
          </div>
          <h1 className="text-xl sm:text-[26px] font-bold tracking-tight text-mac-text">
            Open Source Licences
          </h1>
          <p className="text-xs sm:text-[13px] text-mac-secondary leading-relaxed">
            PaperForge is powered by world-class open-source software libraries. Generated via <code className="font-mono text-mac-text">license-checker</code> audit.
          </p>
        </div>

        {/* PaperForge MIT Card */}
        <div className="p-4 rounded-[10px] bg-mac-accent/10 border border-mac-accent/30 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-mac-accent" />
              <strong className="text-sm font-semibold text-mac-text">{APP_NAME}</strong>
              <span className="text-[11px] font-mono text-mac-secondary">v{APP_VERSION}</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-mac-accent/20 text-mac-accent font-semibold text-[11px]">
              MIT Licence
            </span>
          </div>
          <p className="text-xs text-mac-secondary">
            Copyright © 2026 PaperForge Contributors. Free, origin-isolated, 100% in-browser client-side PDF tool suite.
          </p>
          <div className="pt-1">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-mac-accent hover:underline font-medium"
            >
              <span>GitHub Repository</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-mac-secondary pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter dependencies by package name or license..."
            aria-label="Filter dependencies by package name or license"
            className="w-full pl-9 pr-4 py-2 text-xs rounded-[8px] bg-black/5 dark:bg-white/5 border border-mac-separator/60 text-mac-text placeholder-mac-tertiary focus:outline-none focus:ring-2 focus:ring-mac-accent/40"
          />
        </div>

        {/* Dependency Licenses List */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold text-mac-text uppercase tracking-wider">
            Third-Party Dependencies ({filteredLicenses.length})
          </h2>

          <div className="divide-y divide-mac-separator/50 border border-mac-separator/60 rounded-[10px] overflow-hidden bg-black/[0.015] dark:bg-white/[0.015]">
            {filteredLicenses.map((pkg) => (
              <div key={pkg.name} className="p-3.5 space-y-1.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-mac-text">{pkg.name}</span>
                    <span className="text-[11px] font-mono text-mac-secondary">v{pkg.version}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-mac-text font-mono font-medium text-[10px] border border-mac-separator/60">
                    {pkg.license}
                  </span>
                </div>

                <p className="text-[11px] text-mac-secondary leading-normal">
                  {pkg.description}
                </p>

                <div className="flex items-center gap-4 pt-1 text-[11px]">
                  {pkg.publisher && (
                    <span className="text-mac-tertiary">Author: {pkg.publisher}</span>
                  )}
                  <a
                    href={pkg.repository}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-mac-accent hover:underline inline-flex items-center gap-1 font-medium ml-auto"
                  >
                    <span>Source code</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

