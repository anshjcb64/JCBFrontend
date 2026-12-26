'use client';

import { useMemo, useState } from 'react';
import { DEFAULT_PAGE_SIZE } from '@/lib/config';
import type { QueryParams } from '@/lib/http';
import type { PagedResult } from '@/types/api';
import { useQuery } from './useQuery';

type Filters = Record<string, string>;

/**
 * Server-side paging, search and filters for list screens. Changing a filter or the search term
 * returns to page 1. Empty filter values are omitted from the request.
 */
export function usePagedList<R extends PagedResult<unknown>>(
  fetcher: (query: QueryParams, signal: AbortSignal) => Promise<R>,
  initialFilters: Filters = {},
  enabled = true
) {
  const [page, setPage] = useState(1);
  const [search, setSearchState] = useState('');
  const [filters, setFilters] = useState<Filters>(initialFilters);

  const query = useMemo<QueryParams>(() => ({ ...filters, search, page, pageSize: DEFAULT_PAGE_SIZE }), [filters, search, page]);
  const state = useQuery((signal) => fetcher(query, signal), JSON.stringify(query), enabled);

  return {
    ...state,
    query,
    filters,
    search,
    page,
    setPage,
    setSearch: (value: string) => {
      setSearchState(value);
      setPage(1);
    },
    setFilter: (name: string, value: string) => {
      setFilters((all) => ({ ...all, [name]: value }));
      setPage(1);
    },
  };
}
