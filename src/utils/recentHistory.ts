/**
 * Local storage manager for recent tool operations.
 * Stores metadata only (toolId, fileName, fileSize, pages, timestamp, details).
 * Strictly never stores file contents or binary blobs.
 */

export interface RecentOperation {
  id: string;
  toolId: string;
  toolName: string;
  toolPath: string;
  materialIcon: string;
  tileColor: 'red' | 'blue' | 'green' | 'orange';
  fileName: string;
  fileSize: number;
  pageCount?: number;
  outputSize?: number;
  timestamp: number;
  summaryText: string;
}

const STORAGE_KEY = 'clinch_recent_operations';
const MAX_RECENT_ITEMS = 10;

export function getRecentOperations(): RecentOperation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, MAX_RECENT_ITEMS);
    }
  } catch (e) {
    console.warn('Failed to read recent operations from localStorage:', e);
  }
  return [];
}

export function recordRecentOperation(op: Omit<RecentOperation, 'id' | 'timestamp'>): void {
  try {
    const existing = getRecentOperations();
    const newEntry: RecentOperation = {
      ...op,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
    };
    // Prepend new operation and keep up to MAX_RECENT_ITEMS
    const updated = [newEntry, ...existing.filter(item => item.fileName !== op.fileName || item.toolId !== op.toolId)].slice(0, MAX_RECENT_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    // Dispatch custom event for reactive UI updates
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('clinch_recent_updated'));
    }
  } catch (e) {
    console.warn('Failed to record recent operation to localStorage:', e);
  }
}

export function clearRecentOperations(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('clinch_recent_updated'));
    }
  } catch (e) {
    console.warn('Failed to clear recent operations:', e);
  }
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
