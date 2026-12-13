"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronRight, SearchX } from "lucide-react";
import { HeaderBar } from "@/components/layout/HeaderBar";
import { Footer } from "@/components/layout/Footer";
import { CatalogSearch, CatalogSort } from "@/components/ui/CatalogSearch";
import { ForesightPrefetchLink } from "@/components/ui/ForesightPrefetchLink";
import { useRelatedSearch } from "@/hooks/useRelatedSearch";
import { getCachedDictionaryIndex, prefetchDictionaryEntryData, prefetchDictionaryIndex } from "@/lib/archive";
import { DICTIONARY_CACHE_TTL_MS } from "@/lib/cacheConstants";
import { buildDictionarySlug, getDictionaryIdFromSlug } from "@/lib/dictionary";
import { searchTerms } from "@/lib/filtering";
import { disableLiveFetch } from "@/lib/runtimeFlags";
import { siteConfig } from "@/lib/siteConfig";
import type { IndexedDictionaryEntry } from "@/lib/types";
import { normalize } from "@/lib/utils/strings";
import { buildDictionaryUrl, getDictionarySlugInfo, isPlainLeftClick } from "@/lib/utils/urls";
import { Definition } from "./Definition";

type Props = {
  entries: IndexedDictionaryEntry[];
  initialActiveEntry?: IndexedDictionaryEntry | null;
};
type Sort = "az" | "updated";

const wide = "(min-width: 841px)";
function subscribeToWidth(notify: () => void) {
  const media = window.matchMedia(wide);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function readLocation(url: URL) {
  const { slug } = getDictionarySlugInfo(url);
  const sort: Sort = url.searchParams.get("sort") === "updated" ? "updated" : "az";
  return { slug, query: url.searchParams.get("q") ?? "", sort };
}

function useDictionaryIndex(entries: IndexedDictionaryEntry[]) {
  const [live, setLive] = useState<IndexedDictionaryEntry[]>();
  useEffect(() => {
    if (disableLiveFetch) return;
    let cancelled = false;
    const cached = getCachedDictionaryIndex();
    const delay = cached ? Math.max(0, DICTIONARY_CACHE_TTL_MS - (Date.now() - cached.fetchedAt)) : 0;
    const timer = setTimeout(async () => {
      const next = await prefetchDictionaryIndex();
      if (next && !cancelled) setLive(next.entries);
    }, delay);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);
  return live ?? getCachedDictionaryIndex()?.index.entries ?? entries;
}

function initialLetter(entry: IndexedDictionaryEntry) {
  const first = entry.index.terms[0]?.[0]?.toUpperCase();
  return first && /[A-Z]/.test(first) ? first : "#";
}

export function DictionaryShell({ entries, initialActiveEntry }: Props) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [location, setLocation] = useState(() => readLocation(
    new URL(`${pathname}?${search}`, siteConfig.siteUrl),
  ));
  const { slug, query, sort } = location;
  const splitView = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(wide).matches, () => true);
  const index = useDictionaryIndex(entries);
  const related = useRelatedSearch("dictionary", query);
  const list = useRef<HTMLDivElement>(null);
  const lastListY = useRef(0);
  const { matches, related: scores } = useMemo(
    () => searchTerms(index, query, related.scoreById, sort), [index, query, related.scoreById, sort],
  );
  const ordered = sort === "az" && !query.trim();
  const letters = ordered ? Array.from(new Set(matches.map(initialLetter))) : [];
  const summaries = useMemo(() => Object.fromEntries(index.map(({ index }) => [index.id, index.summary])), [index]);
  const selectedId = slug ? getDictionaryIdFromSlug(slug) : matches[0]?.index.id;
  const current = index.find(item => item.index.id === selectedId);
  const selected = initialActiveEntry && initialActiveEntry.index.id === selectedId &&
    initialActiveEntry.index.updatedAt >= (current?.index.updatedAt ?? 0) ? initialActiveEntry : current;

  useEffect(() => {
    function restore() {
      setLocation(readLocation(new URL(window.location.href)));
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useEffect(() => {
    const term = slug && selected?.index.terms[0];
    document.title = term
      ? `${term} | ${siteConfig.siteName} Dictionary`
      : `Dictionary · ${siteConfig.siteName}`;
  }, [slug, selected]);

  // Keep the active row visible without scrolling the whole page or moving
  // the index when the user selects an already visible term.
  useLayoutEffect(() => {
    const panel = list.current;
    if (!panel) return;
    if (!slug) {
      panel.scrollTop = 0;
      return;
    }
    const link = panel.querySelector<HTMLElement>("[aria-current]");
    if (link && panel.clientHeight) {
      const top = link.offsetTop;
      if (top < panel.scrollTop || top + link.offsetHeight > panel.scrollTop + panel.clientHeight) {
        panel.scrollTop = top - (panel.clientHeight - link.offsetHeight) / 2;
      }
    }
  }, [slug, query, sort, selectedId, splitView]);

  function navigate(next: typeof location, push = false) {
    const path = buildDictionaryUrl({ slug: next.slug, q: next.query, sort: next.sort });
    if (path !== window.location.pathname + window.location.search) {
      const state = window.history.state;
      if (push) {
        const depth = next.slug && (!slug || state?.termDepth) ? (state?.termDepth ?? 0) + 1 : 0;
        window.history.pushState({ ...state, termDepth: depth }, "", path);
      } else {
        window.history.replaceState({ ...state, termDepth: next.slug ? state?.termDepth : 0 }, "", path);
      }
    }
    setLocation(next);
  }
  function selectTerm(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainLeftClick(event)) return;
    const url = new URL(event.currentTarget.href);
    if (url.origin !== window.location.origin) return;
    const { slug: next } = getDictionarySlugInfo(url);
    if (!next) return;
    event.preventDefault();
    if (!slug) lastListY.current = window.scrollY;
    navigate({ ...location, slug: next }, true);
    window.scrollTo(0, 0);
  }
  function backToList() {
    const depth = window.history.state?.termDepth;
    if (depth) {
      window.history.go(-depth);
      return;
    }
    navigate({ ...location, slug: null });
    requestAnimationFrame(() => window.scrollTo(0, lastListY.current));
  }
  function jump(letter: string) {
    const target = list.current?.querySelector<HTMLAnchorElement>(`[data-letter="${letter}"]`);
    if (!target || !list.current) return;
    if (splitView) list.current.scrollTop = target.offsetTop;
    else target.scrollIntoView({ block: "start" });
    target.focus({ preventScroll: true });
  }

  return (
    <>
      <HeaderBar onDictionaryClick={event => {
        event.preventDefault();
        navigate({ query: "", sort: "az", slug: null }, true);
        if (list.current) list.current.scrollTop = 0;
        window.scrollTo(0, 0);
      }} search={
        <CatalogSearch
          placeholder="Search terms and definitions" value={query} related={related}
          onChange={value => {
            const next = { ...location, query: value, slug: null };
            if (slug) navigate(next);
            else setLocation(next);
          }}
          onCommit={(value = query) => navigate({ ...location, slug: value === query ? slug : null, query: value.trim() })}
        />
      } />
      <main className="dictionary-page" data-reading={!!slug} id="main">
        <section className="term-index" aria-label="Dictionary index">
          {!splitView && !slug && selected && <h1 className="sr-only">Storage dictionary</h1>}
          {splitView && selected && <a className="skip-link" href="#definition">Skip to definition</a>}
          <div className="term-tools">
            <div className="term-sort">
              <span role="status">{matches.length} {matches.length === 1 ? "term" : "terms"}</span>
              <CatalogSort label="Sort dictionary terms" value={sort} onChange={sort => navigate({ ...location, sort })}>
                <option value="az">{query.trim() ? "Best match" : "A to Z"}</option>
                <option value="updated">Latest updates</option>
              </CatalogSort>
            </div>
            {!!letters.length && (
              <div className="alphabet" role="group" aria-label="Jump to a letter">
                {letters.map(letter => (
                  <button key={letter} type="button" onClick={() => jump(letter)}
                    aria-label={`Jump to ${letter === "#" ? "numbers" : letter}`}>{letter}</button>
                ))}
              </div>
            )}
          </div>
          <div ref={list} className="term-list" onKeyDown={event => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            const row = (event.target as HTMLElement).closest(".term-link");
            const next = event.key === "ArrowDown" ? row?.nextElementSibling : row?.previousElementSibling;
            if (next instanceof HTMLAnchorElement) {
              event.preventDefault();
              next.focus();
            }
          }}>
            {matches.map((entry, i) => {
              const { id, terms, summary } = entry.index;
              const letter = initialLetter(entry);
              const group = ordered && (!i || letter !== initialLetter(matches[i - 1]));
              const score = scores[normalize(id)];
              return (
                <ForesightPrefetchLink
                  key={id} className="term-link"
                  href={buildDictionaryUrl({ slug: buildDictionarySlug(entry.index) }, "")}
                  onClick={selectTerm}
                  aria-current={id === selectedId ? "page" : undefined}
                  beforePrefetch={event => {
                    event.cancel();
                    prefetchDictionaryEntryData(id);
                  }}
                  data-letter={group ? letter : undefined}
                >
                  {ordered && <span className="term-letter" aria-hidden="true">{group ? letter : ""}</span>}
                  <span className="term-caption">
                    <strong>{terms[0] || id}</strong>
                    {terms.length > 1 && <small>{terms.slice(1).join(" · ")}</small>}
                    <span className="term-summary">{summary}</span>
                  </span>
                  {score !== undefined && <small className="term-ai" title="Related AI result">AI</small>}
                  <ChevronRight size={15} />
                </ForesightPrefetchLink>
              );
            })}
          </div>
        </section>
        {selected ? (splitView || slug) && (
          <div className="term-reader" id="definition" tabIndex={-1}>
            <button type="button" className="inline-link all-terms" onClick={backToList}>
              <ArrowLeft size={17} /> {query ? "Back to results" : "All terms"}
            </button>
            <Definition key={selected.index.id} entry={selected} dictionaryTooltips={summaries} onLinkClick={selectTerm}
              preview={!slug && !!query.trim()} />
          </div>
        ) : (
          <div className="no-results">
            <SearchX size={26} />
            <h1>{related.loading ? "Looking for related terms…" : "No matching terms"}</h1>
            <button className="button" onClick={() => navigate({ ...location, query: "", slug: null })}>All terms</button>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
