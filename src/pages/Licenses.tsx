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
            <Award className="w-6 h-6 stroke-[2]" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-[var(--text-1)]">
            Open Source Licences
          </h1>
          <p className="text-md leading-[1.65] text-[var(--text-2)] max-w-[62ch] mx-auto">
            Clinch is powered by world-class open-source software libraries. Generated via <code className="font-mono text-[var(--text-1)]">license-checker</code> audit.
          </p>
        </div>

        {/* Clinch MIT Card */}
        <div className="p-4 rounded-[10px] bg-[var(--accent-tint)] border border-[var(--border)] space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-[var(--accent-text)]" />
              <strong className="text-base font-semibold text-[var(--text-1)]">{APP_NAME}</strong>
              <span className="text-xs text-[var(--text-2)] tabular-nums">v{APP_VERSION}</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[var(--bg-card)] text-[var(--accent-text)] font-semibold text-xs border border-[var(--border)]">
              MIT Licence
            </span>
          </div>
          <p className="text-sm text-[var(--text-2)] max-w-[68ch]">
            Copyright © 2026 Clinch Contributors. Free, origin-isolated, 100% in-browser client-side PDF tool suite.
          </p>
          <div className="pt-1">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-[var(--accent-text)] hover:underline font-medium"
            >
              <span>GitHub Repository</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-2)] pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter dependencies by package name or license..."
            aria-label="Filter dependencies by package name or license"
            className="w-full pl-9 pr-4 py-2 text-base rounded-[8px] bg-[var(--bg-inset)] border border-[var(--border)] text-[var(--text-1)] placeholder-[var(--text-3)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-text)]"
          />
        </div>

        {/* Dependency Licenses List */}
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[var(--text-1)] capitalize tracking-normal">
            Third-party dependencies ({filteredLicenses.length})
          </h2>

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[10px] overflow-hidden bg-[var(--bg-card)]">
            {filteredLicenses.map((pkg) => (
              <div key={pkg.name} className="p-3.5 space-y-1.5 hover:bg-[var(--bg-hover)] transition-colors">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--text-1)]">{pkg.name}</span>
                    <span className="text-xs text-[var(--text-2)] tabular-nums">v{pkg.version}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--bg-inset)] text-[var(--text-1)] font-medium text-xs border border-[var(--border)]">
                    {pkg.license}
                  </span>
                </div>

                <p className="text-sm text-text-2 leading-normal max-w-[68ch]">
                  {pkg.description}
                </p>

                <div className="flex items-center gap-4 pt-1 text-caption text-text-3">
                  {pkg.publisher && (
                    <span>Author: {pkg.publisher}</span>
                  )}
                  <a
                    href={pkg.repository}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-text hover:underline inline-flex items-center gap-1 font-medium ml-auto"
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

