const RECENT_TOOLS_KEY = 'paperforge_recent_tools';
const MAX_RECENTS = 4;

function getStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

export function getRecentToolIds(): string[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECENT_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string').slice(0, MAX_RECENTS);
    }
  } catch {
    // Ignore JSON parse errors
  }
  return [];
}

export function addRecentTool(toolId: string): void {
  const storage = getStorage();
  if (!storage || !toolId) return;
  try {
    const current = getRecentToolIds();
    const updated = [toolId, ...current.filter((id) => id !== toolId)].slice(0, MAX_RECENTS);
    storage.setItem(RECENT_TOOLS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or access errors
  }
}

export function clearRecentTools(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(RECENT_TOOLS_KEY);
  } catch {
    // Ignore
  }
}

