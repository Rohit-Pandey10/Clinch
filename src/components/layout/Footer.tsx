import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Bug, ShieldCheck, Scale, Award, Code2 } from 'lucide-react';
import { APP_VERSION, GITHUB_REPO_URL } from '../../utils/friendlyErrors';
import { APP_NAME, APP_TAGLINE } from '../../constants/app';
import { PaperForgeLogo } from '../common/PaperForgeLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto py-5 px-4 text-center text-xs text-mac-secondary select-none tracking-tight border-t border-mac-separator/40 bg-black/[0.01] dark:bg-white/[0.01]">
      <div className="max-w-[1040px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 px-2">
        {/* App Branding & Version */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs">
          <PaperForgeLogo size={18} />
          <span className="font-semibold text-mac-text">{APP_NAME}</span>
          <span className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-mac-secondary font-medium text-xs">
            v{APP_VERSION}
          </span>
          <span className="hidden sm:inline text-mac-tertiary">·</span>
          <span className="text-mac-tertiary hidden sm:inline">Origin-Isolated WebAssembly Engine</span>
          <span className="hidden md:inline text-mac-tertiary">·</span>
          <span className="text-mac-tertiary hidden md:inline">{APP_TAGLINE}</span>
        </div>

        {/* Legal & Trust Links, Repo, Issue Tracker */}
        <nav aria-label="Legal and developer links" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-caption font-medium">
          <Link
            to="/privacy"
            className="text-mac-secondary hover:text-mac-text transition-colors min-h-[28px] inline-flex items-center gap-1"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-success" />
            <span>Privacy</span>
          </Link>

          <Link
            to="/terms"
            className="text-mac-secondary hover:text-mac-text transition-colors min-h-[28px] inline-flex items-center gap-1"
          >
            <Scale className="w-3.5 h-3.5 text-mac-accent" />
            <span>Terms</span>
          </Link>

          <Link
            to="/licenses"
            className="text-mac-secondary hover:text-mac-text transition-colors min-h-[28px] inline-flex items-center gap-1"
          >
            <Award className="w-3.5 h-3.5 text-mac-accent" />
            <span>Licences</span>
          </Link>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-mac-secondary hover:text-mac-text transition-colors min-h-[28px] inline-flex items-center gap-1"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>GitHub</span>
            <ExternalLink className="w-2.5 h-2.5 text-mac-tertiary" />
          </a>

          <a
            href={`${GITHUB_REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-mac-secondary hover:text-mac-text transition-colors min-h-[28px] inline-flex items-center gap-1"
          >
            <Bug className="w-3.5 h-3.5 text-mac-secondary" />
            <span>Report Issue</span>
            <ExternalLink className="w-2.5 h-2.5 text-mac-tertiary" />
          </a>
        </nav>
      </div>
    </footer>
  );
};
