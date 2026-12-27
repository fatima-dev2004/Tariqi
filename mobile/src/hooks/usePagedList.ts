import { useCallback, useEffect, useRef, useState } from 'react';
import type { PageResponse } from '../types';
import { toAppError, type AppError } from '../utils/errors';

/** Pagination infinie pour les historiques (trajets, signalements). */
export function usePagedList<T>(fetchPage: (page: number) => Promise<PageResponse<T>>) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;

  const load = useCallback(async (p: number, mode: 'initial' | 'more' | 'refresh') => {
    if (mode === 'more') setLoadingMore(true);
    if (mode === 'refresh') setRefreshing(true);
    if (mode === 'initial') setLoading(true);
    try {
      const res = await fetchRef.current(p);
      setItems((prev) => (p === 0 ? res.content : [...prev, ...res.content]));
      setPage(res.page);
      setLast(res.last);
      setError(null);
    } catch (e) {
      setError(toAppError(e));
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(0, 'initial');
  }, [load]);

  return {
    items,
    loading,
    loadingMore,
    refreshing,
    error,
    hasMore: !last,
    reload: () => load(0, 'initial'),
    refresh: () => load(0, 'refresh'),
    loadMore: () => {
      if (!last && !loadingMore && !loading) load(page + 1, 'more');
    },
  };
}
