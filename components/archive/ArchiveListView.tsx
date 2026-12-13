"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowUpToLine, ChevronDown, LayoutGrid, List, SearchX, SlidersHorizontal } from "lucide-react";
import { ArchiveFilters, FilterDialog, QuickTags } from "./ArchiveFilters";
import { PostCard } from "./PostCard";
import { VirtualizedGrid } from "./VirtualizedGrid";
import type { ArchiveListItem } from "@/lib/archive";
import type { ChannelRef, GlobalTag, SortKey } from "@/lib/types";
import type { ArchiveFiltersModel } from "@/hooks/useArchiveFilters";
import { normalize } from "@/lib/utils/strings";
import { CatalogSort } from "../ui/CatalogSearch";

type Props = {
  visible: boolean;
  channelsList: ChannelRef[];
  filters: ArchiveFiltersModel;
  error: string | null;
  globalTags: GlobalTag[];
  pageSize: number;
  pageNumber: number;
  hydrated: boolean;
  onNavigate(post: ArchiveListItem, event?: MouseEvent<HTMLAnchorElement>): boolean | void;
};

function ResultNavigation() {
  const end = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const marker = end.current!;
    const observer = new IntersectionObserver(([entry]) => setMore(!entry.isIntersecting));
    observer.observe(marker);
    const update = () => setScrolled(window.scrollY > 64);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);

  function move(toTop: boolean) {
    const toolbar = end.current?.parentElement?.querySelector(".catalog-toolbar");
    const visible = window.innerHeight - (toolbar?.getBoundingClientRect().bottom ?? 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = toTop ? 0 : window.scrollY + Math.max(60, visible - 80);
    window.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
  }

  return (
    <>
      <div ref={end} className="results-end" />
      {(more || scrolled) && (
        <div className="more-designs" role="group" aria-label="Scroll results">
          {scrolled && (
            <button type="button" onClick={() => move(true)} aria-label="Back to top" title="Back to top">
              <ArrowUpToLine size={15} /><span>Back to top</span>
            </button>
          )}
          {more && (
            <button type="button" onClick={() => move(false)}><ChevronDown size={16} />More designs</button>
          )}
        </div>
      )}
    </>
  );
}

export function ArchiveListView({
  visible, channelsList, filters, error, globalTags, pageSize, pageNumber, hydrated, onNavigate,
}: Props) {
  const { authors, channels, results, pagination, sort, reset } = filters;
  const [dialog, setDialog] = useState(false);
  const [list, setList] = useState(false);
  const count = results.filtered.length;
  const paged = pagination.show && pageNumber > 0;
  const first = Math.min(count, Math.max(0, pageNumber - 1) * pageSize + 1);
  const last = Math.min(count, pageNumber * pageSize);
  const filterCount = channels.selected.length + authors.selected.length + filters.tags.active.length;
  const countLabel = `${count} ${count === 1 ? "design" : "designs"}`;

  return (
    <main id={visible ? "main" : undefined} hidden={!visible} className="catalog-page archive">
      <h1 className="sr-only">Design archive</h1>
      <div className="catalog-bounds archive-layout">
        <aside className="filter-sidebar" aria-label="Filter designs">
          <ArchiveFilters channels={channelsList} filters={filters} globalTags={globalTags} />
        </aside>
        <div className="results-panel">
          <div className="catalog-toolbar">
            <span className="result-count" role="status">
              {paged ? `${first}–${last} of ${count}` : countLabel}
            </span>
            <QuickTags filters={filters} globalTags={globalTags} />
            <button className="open-filters button" aria-label="Filters" onClick={() => setDialog(true)} aria-haspopup="dialog">
              <SlidersHorizontal size={17} /><span>Filters</span>{filterCount > 0 && <small>{filterCount}</small>}
            </button>
            <CatalogSort<SortKey> label="Sort designs" value={sort.key} onChange={sort.setKey}>
              <option value="newest">Latest updates</option>
              <option value="oldest">Oldest updates</option>
              <option value="archived">Newest additions</option>
              <option value="archivedOldest">Oldest additions</option>
              <option value="az">Name A–Z</option>
            </CatalogSort>
            <div className="view-options" role="group" aria-label="Display designs">
              <button className="icon-button" aria-label="Grid view" aria-pressed={!list} title="Grid view" onClick={() => { setList(false); window.scrollTo(0, 0); }}>
                <LayoutGrid size={18} />
              </button>
              <button className="icon-button" aria-label="List view" aria-pressed={list} title="List view" onClick={() => { setList(true); window.scrollTo(0, 0); }}>
                <List size={20} />
              </button>
            </div>
          </div>
          {visible && dialog && (
            <FilterDialog filters={filters} channels={channelsList} globalTags={globalTags}
              countLabel={countLabel} onClose={() => setDialog(false)} />
          )}
          {error && <p className="catalog-alert" role="alert">Showing the last available catalog. {error}</p>}
          {!count && filters.semantic.loading ? (
            <p className="no-results">Finding related designs…</p>
          ) : count === 0 ? (
            <div className="no-results">
              <SearchX size={34} strokeWidth={1.5} />
              <h2>No matching designs</h2>
              <p>Try a shorter search or remove a filter.</p>
              <button className="button" onClick={reset}>Clear search and filters</button>
            </div>
          ) : (
            <div className={list ? "list-view" : "grid-view"}>
              {hydrated && !paged ? (
                <VirtualizedGrid
                  key={list ? "list" : "grid"}
                  enabled={visible} list={list} posts={results.filtered} sortKey={sort.key}
                  globalTags={globalTags} onNavigate={onNavigate}
                  aiRecommendedScores={results.aiRecommendedScores}
                />
              ) : (
                <div className="paged-grid">
                  {results.paged.map(post => (
                    <PostCard
                      key={post.entry.id} post={post} sortKey={sort.key} globalTags={globalTags}
                      aiScore={results.aiRecommendedScores[normalize(post.entry.codes[0])]}
                      onNavigate={onNavigate}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
          {visible && count > 0 && <ResultNavigation />}
          {pagination.node}
        </div>
      </div>
    </main>
  );
}
