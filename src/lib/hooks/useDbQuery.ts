"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeDb } from "@/lib/storage/db";

/**
 * Carga datos de IndexedDB y se refresca cuando cambia la base local.
 * Las dependencias se serializan para evitar efectos en bucle.
 */
export function useDbQuery<T>(loader: () => Promise<T>, deps: ReadonlyArray<unknown>) {
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string | null }>({
    data: null,
    loading: true,
    error: null,
  });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(deps);

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await loaderRef.current();
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState((prev) => ({
        data: prev.data,
        loading: false,
        error: error instanceof Error ? error.message : "Error al cargar datos",
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    loaderRef
      .current()
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (active) {
          setState({
            data: null,
            loading: false,
            error: error instanceof Error ? error.message : "Error al cargar datos",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [key, tick]);

  useEffect(() => subscribeDb(() => void load()), [load]);

  return { ...state, refresh: () => setTick((value) => value + 1) };
}
