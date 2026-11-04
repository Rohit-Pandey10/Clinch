const RECENT_TOOLS_KEY = 'paperforge_recent_tools';
const MAX_RECENTS = 4;

export function getRecentToolIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_TOOLS_KEY);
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
  if (typeof window === 'undefined' || !toolId) return;
  try {
    const current = getRecentToolIds();
    const updated = [toolId, ...current.filter((id) => id !== toolId)].slice(0, MAX_RECENTS);
    localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or access errors
  }
}

export function clearRecentTools(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_TOOLS_KEY);
  } catch {
    // Ignore
  }
}

