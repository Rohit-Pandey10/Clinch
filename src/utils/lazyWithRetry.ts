import React, { lazy } from 'react';

/**
 * Robust lazy import with automatic single-retry on chunk load failure.
 * If a new deployment changed the chunk hashes, the old cached index.html or
 * outdated service worker might try to load a deleted chunk.
 * In this case, we unregister the service worker, clear all browser caches,
 * and force a clean reload once. If it still fails, it propagates to the ErrorBoundary.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  componentImport: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    const pageHasAlreadyBeenForceRefreshed = JSON.parse(
      window.sessionStorage.getItem('chunk_retry_refreshed') || 'false'
    );

    try {
      const module = await componentImport();
      // Reset flag on successful module resolution
      window.sessionStorage.setItem('chunk_retry_refreshed', 'false');
      return module;
    } catch (error) {
      console.error('Dynamic import failed for chunk:', error);

      if (!pageHasAlreadyBeenForceRefreshed) {
        window.sessionStorage.setItem('chunk_retry_refreshed', 'true');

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
          console.error('Failed to unregister SW or clear caches on chunk failure:', e);
        }

        window.location.reload();
        // Return a pending promise while the page reloads
        return new Promise<{ default: T }>(() => {});
      }

      // If already reloaded and still failed, rethrow to ErrorBoundary
      throw error;
    }
  });
}
