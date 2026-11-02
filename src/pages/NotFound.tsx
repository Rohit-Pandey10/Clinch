import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft, Home as HomeIcon } from 'lucide-react';
import { Button } from '../components/common/Button';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full mac-glass-window rounded-mac p-8 text-center shadow-2xl border border-white/20 space-y-5">
        <div className="w-12 h-12 rounded-full bg-mac-accent/10 text-mac-accent flex items-center justify-center mx-auto">
          <FileQuestion className="w-6 h-6 stroke-[1.75]" />
        </div>

        <div>
          <span className="inline-block px-2 py-0.5 rounded-control text-[11px] font-mono font-semibold bg-black/5 dark:bg-white/10 text-mac-secondary mb-2 border border-mac-separator">
            404 Error
          </span>
          <h1 className="text-xl font-bold tracking-tight text-mac-text">
            Page Not Found
          </h1>
          <p className="text-xs text-mac-secondary mt-1.5 leading-relaxed">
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
