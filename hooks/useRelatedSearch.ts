"use client";

import { useEffect, useState } from "react";
import { ensureEmbeddingsLoaded, getScores, warmSearchModel, type SearchSource } from "@/lib/semanticSearch";
import { normalize } from "@/lib/utils/strings";

type SearchResult = { query: string; scoreById: Record<string, number>; failed?: boolean };

export function useRelatedSearch(source: SearchSource, value: string) {
  const [enabled, setEnabled] = useState(true);
  const [result, setResult] = useState<SearchResult | null>(null);
  const query = value.trim();
  const current = enabled && result?.query === query ? result : null;

  // Focus can warm the model, but only an actual query needs the indexes.
  useEffect(() => {
    if (!enabled || !query) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const indexes = await ensureEmbeddingsLoaded(source);
        if (cancelled) return;
        const scores = await getScores(indexes, query);
        if (cancelled) return;
        const scoreById = Object.fromEntries(scores.map(({ identifier, score }) => [normalize(identifier), score]));
        setResult({ query, scoreById });
      } catch {
        if (!cancelled) setResult({ query, scoreById: {}, failed: true });
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, enabled, source]);

  return {
    enabled,
    setEnabled,
    prepare: enabled ? warmSearchModel : undefined,
    toggle: () => {
      if (current?.failed) setResult(null);
      else setEnabled(value => !value);
    },
    scoreById: current?.scoreById,
    loading: !!(enabled && query && !current),
    failed: !!current?.failed,
  };
}

export type RelatedSearch = ReturnType<typeof useRelatedSearch>;
