"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowRight, BookOpen, LoaderCircle, Search, X, type LucideIcon } from "lucide-react";
import { useSearchShortcut } from "@/hooks/useSearchShortcut";
import { buildDictionarySlug } from "@/lib/dictionary";
import { nameMatchRank, searchDesigns, searchTerms } from "@/lib/filtering";
import type { IndexedDictionaryEntry } from "@/lib/types";
import { prefetchArchiveIndex, prefetchDictionaryIndex, prefetchPostCardImages, type ArchiveListItem } from "@/lib/archive";
import { useRelatedSearch } from "@/hooks/useRelatedSearch";
import { siteConfig } from "@/lib/siteConfig";
import { isPlainLeftClick } from "@/lib/utils/urls";
import { ArchiveNavigation } from "../ui/ArchiveFilterLink";
import { ForesightPrefetchLink as Link } from "../ui/ForesightPrefetchLink";

const ResultPreview = dynamic(() => import("./ResultPreview"));

type Catalog = typeof import("@/lib/localCatalog");

type Suggestion = {
  name: string;
  detail: string;
  href: string;
  Icon: LucideIcon;
  score?: number;
  rank?: number;
  post?: ArchiveListItem;
  term?: IndexedDictionaryEntry;
};

function suggestions(catalog: Catalog | null, query: string, scores?: Record<string, number>): Suggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [
    { name: "Browse the archive", detail: "", href: "/archives/", Icon: Archive },
    { name: "Browse the dictionary", detail: "", href: "/dictionary/", Icon: BookOpen },
  ];
  if (!catalog) return [];

  // Rank exact codes and names above matches in tags, aliases and definitions.
  const rank = (names: string[]) => nameMatchRank(names, q);
  const designs = searchDesigns(catalog.archive.posts, q, scores);
  const terms = searchTerms(catalog.dictionary.entries, q, scores);
  const choices = [
    ...designs.matches.map(post => {
      const { entry, slug } = post;
      return {
        post,
        name: entry.name, detail: entry.codes[0], href: `/archives/${slug}/`, Icon: Archive,
        rank: Math.max(rank([entry.name, ...entry.codes]), Math.min(2, rank(entry.authors))),
        score: designs.related[entry.codes[0].toLowerCase()],
      };
    }),
    ...terms.matches.map(term => {
      const { index } = term;
      return {
        term,
        name: index.terms[0], detail: "Term", href: `/dictionary/${encodeURIComponent(buildDictionarySlug(index))}/`, Icon: BookOpen,
        rank: rank(index.terms),
        score: terms.related[index.id.toLowerCase()],
      };
    }),
  ];
  const direct = choices.filter(hit => hit.score === undefined).sort((a, b) => b.rank - a.rank);
  const related = choices.filter(hit => hit.score !== undefined).sort((a, b) => b.score - a.score);
  // Keep space for close conceptual matches, even for popular keywords.
  return [...direct.slice(0, Math.max(3, 5 - related.length)), ...related].slice(0, 5);
}

export function QuickSearch({ hero = false, onReveal }: { hero?: boolean; onReveal?: () => void }) {
  const router = useRouter();
  const navigateArchive = useContext(ArchiveNavigation);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const related = useRelatedSearch("catalog", expanded ? query : "");
  const hits = useMemo(() => suggestions(catalog, query, related.scoreById), [catalog, query, related.scoreById]);
  const active = selected ? hits.findIndex(hit => hit.href === selected) : hits[0]?.rank === 3 ? 0 : -1;
  const preview = hero && selected && hits[active];
  const showHits = expanded && hits.length > 0;
  useSearchShortcut(field, onReveal);

  // Show the built-in snapshot immediately and refresh it only on a search.
  const searching = expanded && !!query.trim();
  useEffect(() => {
    if (!searching) return;
    let cancelled = false;
    Promise.all([prefetchArchiveIndex(), prefetchDictionaryIndex()]).then(([archive, dictionary]) => {
      if (!cancelled && archive && dictionary) setCatalog({ archive, dictionary });
    });
    return () => { cancelled = true; };
  }, [searching]);

  // A short laptop screen or the on-screen keyboard can leave more room
  // above the input. Keep the side preview aligned with the suggestions.
  useLayoutEffect(() => {
    const form = field.current?.form;
    if (!hero || !expanded || !form) return;
    const viewport = window.visualViewport;
    function position() {
      if (!form) return;
      const bounds = form.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const below = top + (viewport?.height ?? window.innerHeight) - bounds.bottom;
      const above = bounds.top - top - 74;
      const up = below < 170 && above > below;
      form.toggleAttribute("data-pop-up", up);
      form.style.setProperty("--results-room", Math.max(100, (up ? above : below) - 22) + "px");
    }
    position();
    viewport?.addEventListener("resize", position);
    return () => viewport?.removeEventListener("resize", position);
  }, [hero, expanded]);

  function show() {
    setExpanded(true);
    setSelected("");
    related.prepare?.();
    if (!catalog) import("@/lib/localCatalog").then(snapshot => setCatalog(c => c ?? snapshot)).catch(() => {});
  }

  function change(value: string) {
    setQuery(value);
    setExpanded(true);
    setSelected("");
  }

  // The archive keeps its list mounted when a design opens. Merely changing
  // the query on that route won't close the design or restore the list.
  function openList(href: string) {
    if (!navigateArchive || href.split("?")[0] !== "/archives/") return false;
    navigateArchive(siteConfig.basePath + href);
    return true;
  }

  return (
    <form
      role="search" className={hero ? "instant-search front-search" : "instant-search search-box"}
      action={siteConfig.basePath + "/archives/"}
      onClick={event => { if (event.target === event.currentTarget) field.current?.focus(); }}
      onSubmit={event => {
        event.preventDefault();
        const destination = expanded && hits[active]?.href;
        const q = query.trim();
        field.current?.blur();
        const href = destination || (q ? `/archives/?q=${encodeURIComponent(q)}` : "/archives/");
        if (!openList(href)) router.push(href);
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
    >
      <Search className="search-mark" size={hero ? 24 : 19} aria-hidden="true" />
      <input
        ref={field}
        type="search" name="q" id="catalog-search" role="combobox"
        aria-label="Search designs, authors and terms" aria-expanded={showHits}
        aria-autocomplete="list" aria-controls={showHits ? "quick-hits" : undefined}
        aria-activedescendant={showHits && active >= 0 ? `hit-${active}` : undefined}
        aria-keyshortcuts="/ Control+k Meta+k" autoComplete="off" enterKeyHint="search"
        placeholder={hero ? "Search anything" : "Search the catalog"}
        value={query}
        onChange={event => change(event.target.value)}
        onFocus={show} onClick={() => { if (!expanded) show(); }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") {
            event.preventDefault();
            if (expanded) setExpanded(false);
            else event.currentTarget.blur();
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setExpanded(true);
            if (!hits.length) return;
            const down = event.key === "ArrowDown";
            const next = active < 0 || !expanded ? (down ? 0 : hits.length - 1)
              : (active + (down ? 1 : -1) + hits.length) % hits.length;
            setSelected(hits[next].href);
            document.getElementById(`hit-${next}`)?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      {related.loading && <LoaderCircle size={16} className="animate-spin text-current" aria-label="Finding AI matches" />}
      {query ? (
        <button type="button" className="icon-button" aria-label="Clear search"
          onMouseDown={e => e.preventDefault()} onClick={() => { change(""); field.current?.focus(); }}>
          <X size={18} />
        </button>
      ) : <kbd aria-hidden="true">/</kbd>}
      {related.failed && <span className="sr-only" role="status">Showing text matches only. AI search unavailable.</span>}
      {searching && !hits.length && !related.loading && (
        <div className="empty-suggestions" role="status">No matches found. Try a different word.</div>
      )}
      {showHits && (
        <div className="search-results" onPointerLeave={() => setSelected("")}>
          <div role="listbox" aria-label="Search suggestions" id="quick-hits">
            {hits.map(({ href, name, detail, Icon, score, post }, i) => (
              <Link
                key={href} id={`hit-${i}`} href={href}
                role="option" tabIndex={-1} aria-selected={active === i}
                beforePrefetch={() => { if (post) void prefetchPostCardImages([post]); }}
                onMouseDown={event => event.preventDefault()}
                onPointerEnter={event => { if (event.pointerType !== "touch") setSelected(href); }}
                onClick={event => {
                  if (isPlainLeftClick(event) && openList(href)) event.preventDefault();
                  setExpanded(false);
                  field.current?.blur();
                }}
              >
                <Icon size={17} /><span>{name}</span>
                {score !== undefined && <small className="ai-hit" title="Related AI result">AI</small>}
                {detail ? <small>{detail}</small> : <ArrowRight size={16} />}
              </Link>
            ))}
          </div>
          {preview && (preview.post || preview.term) && (
            <div className="preview-bridge">
              <div className="search-preview"
                onMouseDown={event => event.preventDefault()} onClick={() => field.current?.blur()}>
                <ResultPreview href={preview.href} post={preview.post} term={preview.term} globalTags={catalog?.archive.config.globalTags} />
              </div>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
