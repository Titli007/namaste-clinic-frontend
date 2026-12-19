"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type State<T> = { version: string; data?: T; error?: string };

/**
 * Loads data from the backend and reloads when `key` changes.
 * - `reload()` fetches again (e.g. after a booking).
 * - `refreshMs` re-fetches periodically, so bookings made by the voice
 *   receptionist show up without refreshing the page.
 */
export function useResource<T>(loader: () => Promise<T>, key: string, refreshMs?: number) {
  const [state, setState] = useState<State<T>>({ version: "" });
  const [tick, setTick] = useState(0);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  const version = `${key}#${tick}`;

  useEffect(() => {
    let active = true;
    loaderRef.current().then(
      (data) => active && setState({ version, data }),
      (error: unknown) =>
        active &&
        setState((prev) => ({
          version,
          data: prev.data,
          error: error instanceof Error ? error.message : String(error),
        })),
    );
    return () => {
      active = false;
    };
  }, [version]);

  useEffect(() => {
    if (!refreshMs) return;
    const timer = window.setInterval(() => setTick((t) => t + 1), refreshMs);
    return () => window.clearInterval(timer);
  }, [refreshMs]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return {
    data: state.data,
    error: state.error,
    // Only "loading" on first load or when the key changes, not on background refresh
    loading: !state.version.startsWith(`${key}#`),
    reload,
  };
}
