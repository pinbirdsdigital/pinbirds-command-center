// Shared in-memory cache, so moving between sections never refetches data that is
// already loaded. Concurrent requests for the same data share one network call.
const entries = new Map();
const STALE_AFTER_MS = 5 * 60 * 1000;

export function cached(key, loader) {
  const existing = entries.get(key);
  if (existing && Date.now() - existing.at < STALE_AFTER_MS) return existing.promise;

  const entry = { at: Date.now() };
  entry.promise = loader().catch((error) => {
    if (entries.get(key) === entry) entries.delete(key);
    throw error;
  });
  entries.set(key, entry);
  return entry.promise;
}

// Called after saving anything, on Refresh, and on sign-out.
export function invalidate() {
  entries.clear();
}
