import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  resetKey?: string | number;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
  }

  public componentDidUpdate(prevProps: Props) {
    if (this.props.resetKey !== prevProps.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: null });
    }
  }

  private handleReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          await registration.unregister();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const key of keys) {
          await caches.delete(key);
        }
      }
    } catch (e) {
      console.error('Failed to clear cache on manual reload:', e);
    }
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[calc(100vh-28px)] flex items-center justify-center p-4">
          <div className="w-full max-w-[520px] mac-glass-window rounded-[16px] p-6 sm:p-8 text-center shadow-2xl border border-white/20">
            <div className="w-14 h-14 rounded-full bg-[#FF9500]/15 border border-[#FF9500]/30 flex items-center justify-center mx-auto mb-4 text-[#FF9500]">
              <AlertTriangle className="w-7 h-7 stroke-[1.75]" />
            </div>

            <h2 className="text-xl sm:text-[22px] font-bold text-mac-text tracking-tight mb-2">
              Something went wrong. Reload
            </h2>

            <p className="text-[13px] text-mac-secondary mb-6 leading-relaxed">
              PaperForge encountered an unexpected error while loading this tool workspace.
              Reloading will fetch the latest assets and restore application state.
            </p>

            {this.state.error && (
              <div className="p-3 mb-6 rounded-control bg-black/5 dark:bg-white/5 border border-mac-separator text-left text-[11px] font-mono text-mac-tertiary max-h-24 overflow-y-auto">
                {this.state.error.message || String(this.state.error)}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto px-5 py-2.5 rounded-control bg-mac-accent hover:bg-mac-accent-hover text-white text-[13px] font-medium transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Application</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full sm:w-auto px-4 py-2.5 rounded-control bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-text text-[13px] font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" />
                <span>Return to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
