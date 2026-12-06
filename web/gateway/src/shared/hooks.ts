/** Small hooks the sites' screens share. */

import { useCallback, useEffect, useState } from "react";

/**
 * Loads data from the gateway when a screen mounts, when one of `deps`
 * changes, and again on `reload` after the screen changes something. `data` is null until the first load
 * ends; later reloads keep the old data on screen until the new arrives.
 */
export function useLoad<T>(load: () => Promise<T>, deps: readonly unknown[] = []): { data: T | null; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    void load().then((value) => live && setData(value));
    return () => {
      live = false;
    };
    // `load` is a new closure on every render; `deps` and `round` decide when to run.
  }, [round, ...deps]);
  const reload = useCallback(() => setRound((n) => n + 1), []);
  return { data, reload };
}

/**
 * The page shown, kept in the URL's hash (#devices), so that the back
 * button and a reload keep it, and a link can point at it. A hash that names
 * no page shows the first one.
 */
export function useHashPage<P extends string>(pages: readonly P[]): [P, (page: P) => void] {
  const read = () => {
    const hash = globalThis.location.hash.slice(1);
    return (pages as readonly string[]).includes(hash) ? (hash as P) : pages[0]!;
  };
  const [page, setPage] = useState<P>(read);
  useEffect(() => {
    const changed = () => setPage(read());
    globalThis.addEventListener("hashchange", changed);
    return () => globalThis.removeEventListener("hashchange", changed);
  }, []);
  const go = useCallback((next: P) => {
    globalThis.location.hash = next;
    setPage(next);
  }, []);
  return [page, go];
}
