/** A small JSON value in this browser's storage, for useSyncExternalStore. `read` returns the same object until it changes. */
export function createStoredValue<T>(key: string, empty: T) {
  const listeners = new Set<() => void>();
  let lastRaw: string | null = null;
  let lastValue = empty;

  function read(): T {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      // Storage is blocked: behave as if nothing is saved.
    }
    if (raw === lastRaw) return lastValue;
    lastRaw = raw;
    try {
      lastValue = raw ? (JSON.parse(raw) as T) : empty;
    } catch {
      lastValue = empty;
    }
    return lastValue;
  }

  function write(value: T) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return;
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  }

  return { read, write, subscribe, readEmpty: () => empty };
}
