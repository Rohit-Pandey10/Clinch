import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft, Home as HomeIcon } from 'lucide-react';
import { Button } from '../components/common/Button';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-surface rounded-card border border-border p-8 text-center shadow-subtle space-y-5">
        <div className="w-14 h-14 rounded-full bg-primary-soft text-primary flex items-center justify-center mx-auto">
          <FileQuestion className="w-7 h-7" />
        </div>

        <div>
          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-surface-muted text-muted mb-2 border border-border">
            404 Error
          </span>
          <h1 className="text-xl font-bold tracking-tight text-main">
            Page Not Found
          </h1>
          <p className="text-xs text-muted mt-1.5 leading-relaxed">
            The page or tool route you are looking for does not exist or may have been moved.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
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
