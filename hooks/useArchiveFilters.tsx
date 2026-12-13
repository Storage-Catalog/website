'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { computeAuthorCounts, computeChannelCounts, computeTagCounts, filterByFacets, searchDesigns } from "@/lib/filtering";
import { type ArchiveListItem } from "@/lib/archive";
import { DEFAULT_GLOBAL_TAGS, type ChannelRef, type GlobalTag, type SortKey, type Tag } from "@/lib/types";
import { normalize } from "@/lib/utils/strings";
import { sortTagObjectsForDisplay } from "@/lib/utils/tagDisplay";
import { disablePagination } from "@/lib/runtimeFlags";
import {
  getArchiveFiltersFromUrl,
  readArchiveSession,
  replaceArchiveFiltersInHistory,
  writeArchiveSession,
  type ArchiveFilterState,
} from "@/lib/urlState";
import { useRelatedSearch } from "./useRelatedSearch";
import { getArchiveSlugInfo } from "@/lib/utils/urls";

type AuthorOption = {
  name: string;
  norm: string;
  count: number;
};

type Options = {
  posts: ArchiveListItem[];
  channels: ChannelRef[];
  globalTags: GlobalTag[];
  pageNumber: number;
  pageSize: number;
  pageCount?: number;
  isPostOpen: boolean;
  isArchivePostURL: boolean;
  hydrated: boolean;
};

const defaults: ArchiveFilterState = {
  q: "", committedQ: "", selectedChannels: [], selectedAuthors: [],
  tagMode: "AND", tagState: {}, sortKey: "newest",
};

const normalizeSelectedChannelCodes = (channels: ChannelRef[], selectedChannels: string[]) => {
  if (!selectedChannels.length) return [];
  const codeByName = new Map(channels.map((ch) => [normalize(ch.name), ch.code] as const));
  const validCodes = new Set(channels.map((ch) => ch.code));
  const normalizedCodes = new Set<string>();
  selectedChannels.forEach((value) => {
    if (validCodes.has(value)) {
      normalizedCodes.add(value);
      return;
    }
    const mappedCode = codeByName.get(normalize(value));
    if (mappedCode) normalizedCodes.add(mappedCode);
  });
  return Array.from(normalizedCodes);
};

export function useArchiveFilters({
  posts,
  channels,
  globalTags,
  pageNumber,
  pageSize,
  pageCount,
  isPostOpen,
  isArchivePostURL,
  hydrated,
}: Options) {
  const [state, setState] = useState<ArchiveFilterState | null>(null);
  const [channelQuery, setChannelQuery] = useState("");
  const [tagQuery, setTagQuery] = useState("");
  const [excluding, setExcluding] = useState(false);
  const [authorQuery, setAuthorQuery] = useState("");
  const { q, committedQ, selectedChannels, selectedAuthors, sortKey, tagMode, tagState } = state ?? defaults;
  const semanticSearch = useRelatedSearch("archive", q);
  const pendingScroll = useRef<number | null>(null);
  const visible = !isArchivePostURL && !isPostOpen;
  const scrollToTop = () => window.scrollTo(0, 0);

  const channelCodes = useMemo(() => normalizeSelectedChannelCodes(channels, selectedChannels), [channels, selectedChannels]);
  const restore = useEffectEvent(() => {
    const url = new URL(window.location.href);
    if (getArchiveSlugInfo(url).slug) return;
    const params = getArchiveFiltersFromUrl();
    const saved = readArchiveSession();
    // A new topic or search always starts at the top. Only restore the
    // previous scroll position when returning to that particular list.
    pendingScroll.current = saved?.listHref === url.pathname + url.search
      ? saved.scrollY ?? null : window.history.state?.archiveScrollY ?? null;
    semanticSearch.setEnabled(params.ai !== false);
    setState(params);
  });

  useLayoutEffect(() => {
    if (!visible) return;
    restore();
    const onBack = () => restore();
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [visible]);

  const settings = useMemo<ArchiveFilterState>(() => ({
    q, committedQ, selectedChannels: channelCodes, selectedAuthors, sortKey, tagMode, tagState, ai: semanticSearch.enabled,
  }), [q, committedQ, channelCodes, selectedAuthors, sortKey, tagMode, tagState, semanticSearch.enabled]);

  function save(filters: ArchiveFilterState) {
    if (!visible || getArchiveSlugInfo(new URL(window.location.href)).slug) return;
    replaceArchiveFiltersInHistory(filters);
    writeArchiveSession({ ...filters, listHref: window.location.pathname + window.location.search, scrollY: window.scrollY });
  }

  const saveCurrent = useEffectEvent(() => save(settings));
  useEffect(() => {
    if (!visible || !state) return;
    saveCurrent();
    let timer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => saveCurrent(), 100);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, [settings, visible, state]);

  function update(values: Partial<ArchiveFilterState>) {
    setState(previous => ({ ...(previous ?? defaults), ...values }));
  }

  function commitSearch(value = q) {
    if (!visible) return;
    update({ q: value, committedQ: value });
    // An entry can open before the effect runs. Save its return location now.
    save({ ...settings, q: value, committedQ: value });
  }

  const includeTags = useMemo(
    () => (isArchivePostURL ? [] : Object.keys(tagState).filter((k) => tagState[k] === 1).map(normalize)),
    [isArchivePostURL, tagState],
  );
  const excludeTags = useMemo(
    () => (isArchivePostURL ? [] : Object.keys(tagState).filter((k) => tagState[k] === -1).map(normalize)),
    [isArchivePostURL, tagState],
  );
  const activeTagNames = useMemo(
    () => (isArchivePostURL ? [] : Object.keys(tagState).filter((k) => tagState[k] !== 0)),
    [isArchivePostURL, tagState],
  );
  const normalizedSelectedAuthors = useMemo(
    () => (isArchivePostURL ? [] : selectedAuthors.map(normalize)),
    [isArchivePostURL, selectedAuthors],
  );

  const availableAuthors = useMemo(() => {
    if (isArchivePostURL) return [] as string[];
    const map = new Map<string, string>();
    posts.forEach((p) => {
      (p.entry.authors || []).forEach((name) => {
        const norm = normalize(name);
        if (!map.has(norm)) map.set(norm, name);
      });
    });
    selectedAuthors.forEach((name) => {
      const norm = normalize(name);
      if (!map.has(norm)) map.set(norm, name);
    });
    return Array.from(map.values());
  }, [posts, selectedAuthors, isArchivePostURL]);

  const authorSearchTerm = useMemo(
    () => (isArchivePostURL ? "" : authorQuery.trim().toLowerCase()),
    [authorQuery, isArchivePostURL],
  );
  const { matches, related } = useMemo(
    () => searchDesigns(isArchivePostURL ? [] : posts, q, semanticSearch.scoreById, sortKey),
    [posts, isArchivePostURL, q, semanticSearch.scoreById, sortKey],
  );
  const criteria = useMemo(() => ({
    includeTags, excludeTags, selectedChannels: channelCodes, selectedAuthors, tagMode,
  }), [includeTags, excludeTags, channelCodes, selectedAuthors, tagMode]);
  const filteredPosts = useMemo(() => filterByFacets(matches, criteria), [matches, criteria]);

  // Counts use the same text + AI result set as the cards. Leave the facet
  // being edited out of its own totals so its choices don't move on click.
  const authorCounts = useMemo(
    () => computeAuthorCounts(criteria.selectedAuthors.length
      ? filterByFacets(matches, { ...criteria, selectedAuthors: [] }) : filteredPosts),
    [matches, criteria, filteredPosts],
  );
  const channelCounts = useMemo(
    () => computeChannelCounts(criteria.selectedChannels.length
      ? filterByFacets(matches, { ...criteria, selectedChannels: [] }) : filteredPosts),
    [matches, criteria, filteredPosts],
  );
  const tagCounts = useMemo(
    () => computeTagCounts(criteria.includeTags.length || criteria.excludeTags.length
      ? filterByFacets(matches, { ...criteria, includeTags: [], excludeTags: [] }) : filteredPosts),
    [matches, criteria, filteredPosts],
  );

  const authorOptions = useMemo<AuthorOption[]>(() => {
    if (isArchivePostURL || !authorSearchTerm) return [];
    const selectedSet = new Set(normalizedSelectedAuthors);
    return availableAuthors
      .map((name) => {
        const norm = normalize(name);
        return {
          name,
          norm,
          count: authorCounts[norm] || 0,
        };
      })
      .filter(opt => opt.count && !selectedSet.has(opt.norm) && opt.norm.includes(authorSearchTerm))
      .sort((a, b) => {
        const prefix = Number(b.norm.startsWith(authorSearchTerm)) - Number(a.norm.startsWith(authorSearchTerm));
        if (prefix) return prefix;
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name);
      });
  }, [availableAuthors, authorCounts, normalizedSelectedAuthors, authorSearchTerm, isArchivePostURL]);

  const pageTotal = pageCount ?? 1;
  const filtering = !!(q.trim() || activeTagNames.length || channelCodes.length || selectedAuthors.length);
  // A filtered result set may have far fewer pages than the source list.
  // Show all matches, even when the user started on a later numbered page.
  const showPagination = !disablePagination && pageTotal > 1 && !filtering && (pageNumber > 0 || !hydrated);
  const start = showPagination ? Math.max(0, pageNumber - 1) * pageSize : 0;
  const pagedPosts = filteredPosts.slice(start, start + pageSize);

  useLayoutEffect(() => {
    if (!state || !hydrated || !visible || pendingScroll.current === null) return;
    const frame = requestAnimationFrame(() => {
      if (pendingScroll.current === null) return;
      window.scrollTo(0, pendingScroll.current);
      if (!semanticSearch.loading) pendingScroll.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [state, hydrated, visible, filteredPosts.length, semanticSearch.loading]);

  const page = pageNumber || 1;
  const pagination = showPagination ? (
    <nav className="catalog-pages" aria-label="Archive pages">
      {page > 1 && <a href={`/archives/page/${page - 1}/`} rel="prev">Previous</a>}
      {Array.from({ length: pageTotal }, (_, i) => i + 1).map(n => n === page ? (
        <span key={n} aria-current="page">{n}</span>
      ) : (
        <a key={n} href={`/archives/page/${n}/`}>{n}</a>
      ))}
      {page < pageTotal && <a href={`/archives/page/${page + 1}/`} rel="next">Next</a>}
    </nav>
  ) : null;

  const allTags = useMemo<Tag[]>(() => {
    if (isArchivePostURL) return [];
    const names = new Set([
      ...(globalTags.length ? globalTags : DEFAULT_GLOBAL_TAGS).map(tag => tag.name),
      ...channels.flatMap(channel => channel.availableTags ?? []),
      ...posts.flatMap(post => post.entry.tags),
      ...activeTagNames,
    ]);
    return sortTagObjectsForDisplay(Array.from(names, name => ({ id: name, name })), globalTags);
  }, [activeTagNames, channels, posts, globalTags, isArchivePostURL]);

  function toggleTag(tagName: string, exclude: boolean) {
    scrollToTop();
    const value = exclude ? -1 : 1;
    const next = { ...tagState };
    if (next[tagName] === value) delete next[tagName];
    else next[tagName] = value;
    update({ tagState: next });
  }

  function toggleAuthor(name: string) {
    scrollToTop();
    const norm = normalize(name);
    const next = normalizedSelectedAuthors.includes(norm)
      ? selectedAuthors.filter(author => normalize(author) !== norm) : [...selectedAuthors, name];
    update({ selectedAuthors: next });
  }

  function resetFilters() {
    scrollToTop();
    setState(defaults);
    setAuthorQuery("");
    setTagQuery("");
    setChannelQuery("");
    setExcluding(false);
    semanticSearch.setEnabled(true);
  }

  return {
    search: {
      q,
      setQ: (text: string) => update({ q: text }),
      commitSearch,
    },
    tags: {
      query: tagQuery,
      setQuery: setTagQuery,
      excluding,
      setExcluding,
      mode: tagMode,
      setMode: (mode: "OR" | "AND") => { scrollToTop(); update({ tagMode: mode }); },
      state: tagState,
      active: activeTagNames,
      all: allTags,
      counts: tagCounts,
      toggle: toggleTag,
    },
    channels: {
      query: channelQuery,
      setQuery: setChannelQuery,
      selected: channelCodes,
      counts: channelCounts,
      toggle: (code: string) => {
        scrollToTop();
        const next = channelCodes.includes(code)
          ? channelCodes.filter(c => c !== code) : [...channelCodes, code];
        update({ selectedChannels: next });
      },
    },
    authors: {
      query: authorQuery,
      setQuery: setAuthorQuery,
      options: authorOptions,
      toggle: toggleAuthor,
      clear: () => { scrollToTop(); setAuthorQuery(""); update({ selectedAuthors: [] }); },
      selected: selectedAuthors,
    },
    sort: {
      key: sortKey,
      setKey: (key: SortKey) => update({ sortKey: key }),
    },
    results: {
      filtered: filteredPosts,
      paged: pagedPosts,
      aiRecommendedScores: related,
    },
    semantic: semanticSearch,
    pagination: {
      show: showPagination,
      node: pagination,
    },
    reset: resetFilters,
  };
}

export type ArchiveFiltersModel = ReturnType<typeof useArchiveFilters>;
