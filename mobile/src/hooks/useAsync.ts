import { useCallback, useEffect, useRef, useState } from 'react';
import { toAppError, type AppError } from '../utils/errors';

export type AsyncState<T> =
  | { status: 'idle' | 'loading'; data: T | null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: T | null; error: AppError };

/** États loading / success / error homogènes pour les appels API. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], options: { immediate?: boolean } = {}) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'idle', data: null, error: null });
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    if (mode === 'refresh') setRefreshing(true);
    else setState((s) => ({ status: 'loading', data: s.data, error: null }));
    try {
      const data = await fnRef.current();
      if (mounted.current) setState({ status: 'success', data, error: null });
      return data;
    } catch (e) {
      if (mounted.current) setState((s) => ({ status: 'error', data: s.data, error: toAppError(e) }));
      return null;
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (options.immediate !== false) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return {
    ...state,
    loading: state.status === 'loading' || state.status === 'idle',
    refreshing,
    reload: () => run('load'),
    refresh: () => run('refresh'),
    setData: (data: T) => setState({ status: 'success', data, error: null }),
  };
}
