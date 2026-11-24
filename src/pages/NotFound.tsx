import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft, Home as HomeIcon } from 'lucide-react';
import { Button } from '../components/common/Button';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[var(--bg-card)] rounded-card p-8 text-center shadow-elevated border border-[var(--border)] space-y-5">
        <div className="w-12 h-12 rounded-full bg-[var(--accent-tint)] text-[var(--accent-text)] flex items-center justify-center mx-auto">
          <FileQuestion className="w-6 h-6 stroke-[1.75]" />
        </div>

        <div>
          <span className="inline-block px-2 py-0.5 rounded-control text-xs font-semibold bg-[var(--bg-inset)] text-[var(--text-2)] mb-2 border border-[var(--border)]">
            404 Error
          </span>
          <h1 className="text-4xl font-bold tracking-tight text-[var(--text-1)]">
            Page Not Found
          </h1>
          <p className="text-md leading-[1.65] text-[var(--text-2)] mt-1.5 max-w-[62ch]">
            The page or tool route you are looking for does not exist or may have been moved.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
          <Link to="/" className="w-full sm:w-auto">
            <Button variant="primary" size="md" className="w-full" leftIcon={<HomeIcon className="w-4 h-4" />}>
              Return to Home
            </Button>
          </Link>
          <Link to="/merge-pdf" className="w-full sm:w-auto">
            <Button variant="secondary" size="md" className="w-full" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Explore Tools
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
