import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Bug, ShieldCheck, Scale, Award, Code2 } from 'lucide-react';
import { APP_VERSION, GITHUB_REPO_URL } from '../../utils/friendlyErrors';
import { APP_NAME, APP_TAGLINE } from '../../constants/app';
import { ClinchLogo } from '../common/ClinchLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto py-6 px-4 text-center text-xs text-[var(--text-3)] select-none tracking-tight border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="max-w-[920px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 px-2">
        {/* App Branding & Version */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs">
          <ClinchLogo size={18} />
          <span className="font-semibold text-[var(--text-1)]">{APP_NAME}</span>
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-2)] font-medium text-xs">
            v{APP_VERSION}
          </span>
          <span className="hidden sm:inline text-[var(--text-3)]">·</span>
          <span className="text-[var(--text-3)] hidden sm:inline">Origin-Isolated WebAssembly Engine</span>
          <span className="hidden md:inline text-[var(--text-3)]">·</span>
          <span className="text-[var(--text-3)] hidden md:inline">100% In-Memory RAM · Zero Cloud Uploads</span>
        </div>

        {/* Legal & Trust Links, Repo, Issue Tracker */}
        <nav aria-label="Legal and developer links" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-normal">
          <Link
            to="/privacy"
            className="text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors min-h-[28px] inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Privacy</span>
          </Link>

          <Link
            to="/terms"
            className="text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors min-h-[28px] inline-flex items-center gap-1.5"
          >
            <Scale className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Terms</span>
          </Link>

          <Link
            to="/licenses"
            className="text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors min-h-[28px] inline-flex items-center gap-1.5"
          >
            <Award className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Licences</span>
          </Link>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors min-h-[28px] inline-flex items-center gap-1.5"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>GitHub</span>
            <ExternalLink className="w-2.5 h-2.5 text-[var(--text-3)]" />
          </a>

          <a
            href={`${GITHUB_REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--text-2)] hover:text-[var(--text-1)] transition-colors min-h-[28px] inline-flex items-center gap-1.5"
          >
            <Bug className="w-3.5 h-3.5" />
            <span>Issues</span>
            <ExternalLink className="w-2.5 h-2.5 text-[var(--text-3)]" />
          </a>
        </nav>
      </div>
    </footer>
  );
};
