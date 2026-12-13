"use client";

import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { PostCard } from "./PostCard";
import type { ArchiveListItem } from "@/lib/archive";
import type { GlobalTag, SortKey } from "@/lib/types";
import { normalize } from "@/lib/utils/strings";

type Props = {
  enabled: boolean;
  list: boolean;
  posts: ArchiveListItem[];
  sortKey: SortKey;
  globalTags?: GlobalTag[];
  aiRecommendedScores: Record<string, number>;
  onNavigate?(post: ArchiveListItem, event: MouseEvent<HTMLAnchorElement>): boolean | void;
};

export function VirtualizedGrid({ enabled, list, posts, sortKey, onNavigate, globalTags, aiRecommendedScores }: Props) {
  const probe = useRef<HTMLDivElement>(null);
  const [grid, setGrid] = useState({ columns: 1, height: 244, gap: 12, margin: 0 });

  // CSS owns the dimensions for both static pages and virtual rows. One empty
  // row gives the exact column count and stride even at non-default zoom.
  useLayoutEffect(() => {
    const row = probe.current;
    if (!enabled || !row) return;
    const update = () => {
      const bounds = row.getBoundingClientRect();
      if (!bounds.width) return;
      const style = getComputedStyle(row);
      const columns = style.gridTemplateColumns.split(" ").length;
      const height = bounds.height;
      const gap = parseFloat(style.rowGap);
      const margin = Math.round(bounds.top + window.scrollY);
      setGrid(prev => prev.columns === columns && prev.height === height && prev.gap === gap && prev.margin === margin
        ? prev : { columns, height, gap, margin });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [enabled, list]);

  const { columns, height, gap, margin } = grid;
  const virtualizer = useWindowVirtualizer({
    count: Math.ceil(posts.length / columns),
    estimateSize: () => height,
    overscan: 2,
    scrollMargin: margin,
    gap,
    enabled,
  });

  useLayoutEffect(() => {
    virtualizer.measure();
  }, [virtualizer, columns, height, gap]);

  return (
    <div className="design-grid" style={{ height: virtualizer.getTotalSize() }}>
      <div ref={probe} className="design-row row-probe" aria-hidden="true" />
      {virtualizer.getVirtualItems().map(row => {
        const start = row.index * columns;
        return (
          <div
            key={row.key}
            data-index={row.index}
            className="design-row"
            style={{ transform: `translateY(${row.start - margin}px)` }}
          >
            {posts.slice(start, start + columns).map(post => (
              <PostCard
                key={post.entry.id}
                post={post}
                onNavigate={onNavigate}
                sortKey={sortKey}
                globalTags={globalTags}
                aiScore={aiRecommendedScores[normalize(post.entry.codes[0])]}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
