import { getEntryArchivedAt, getEntryUpdatedAt, type IndexedDictionaryEntry, type SortKey } from "./types";
import { type ArchiveListItem } from "./archive";
import { unique } from "./utils/arrays";
import { normalize } from "./utils/strings";
import { getPostTagsNormalized } from "./utils/tags";

export type TagMode = "OR" | "AND";

export const parseListParam = (value: string | null) => (value ? value.split(",").map((v) => v.trim()).filter(Boolean) : []);
export const serializeListParam = (values: string[]) => values.filter(Boolean).join(",");

export const buildTagState = (includeTagsRaw: string[], excludeTagsRaw: string[]) => {
  const next: Record<string, -1 | 0 | 1> = {};
  includeTagsRaw.forEach((name) => {
    next[name] = 1;
  });
  excludeTagsRaw.forEach((name) => {
    next[name] = -1;
  });
  return next;
};

export const extractFiltersFromSearch = (sp: URLSearchParams, sortKeys: SortKey[]) => {
  const q = sp.get("q") ?? "";
  const sortParam = sp.get("sort") as SortKey | null;
  const sortKey = sortParam && sortKeys.includes(sortParam) ? sortParam : undefined;
  const tagMode: TagMode = sp.get("tagMode") === "OR" ? "OR" : "AND";
  const includeTagsRaw = parseListParam(sp.get("tags"));
  const excludeTagsRaw = parseListParam(sp.get("xtags"));
  const tagState = buildTagState(includeTagsRaw, excludeTagsRaw);
  const selectedChannels = parseListParam(sp.get("channels"));
  const selectedAuthors = parseListParam(sp.get("authors"));
  return { q, sortKey, tagMode, tagState, selectedChannels, selectedAuthors };
};

export function getPostAuthorsNormalized(p: ArchiveListItem): string[] {
  const entryAuthors = p.entry.authors;
  const normalized = unique([...entryAuthors]).map(normalize).filter(Boolean);
  return Array.from(new Set(normalized));
}

export const computeChannelCounts = (posts: ArchiveListItem[]) => {
  const map: Record<string, number> = {};
  posts.forEach((p) => {
    map[p.channel.code] = (map[p.channel.code] || 0) + 1;
  });
  return map;
};

export const computeTagCounts = (
  posts: ArchiveListItem[],
) => {
  const map: Record<string, number> = {};
  posts.forEach((p) => {
    getPostTagsNormalized(p).forEach((t) => {
      map[t] = (map[t] || 0) + 1;
    });
  });
  return map;
};

export function computeAuthorCounts(posts: ArchiveListItem[]) {
  const counts: Record<string, number> = {};
  posts.forEach((p) => {
    getPostAuthorsNormalized(p).forEach((author) => {
      counts[author] = (counts[author] || 0) + 1;
    });
  });
  return counts;
}

type FilterPostsParams = {
  q: string;
  includeTags: string[];
  excludeTags: string[];
  selectedChannels: string[];
  sortKey: SortKey;
  tagMode: TagMode;
  selectedAuthors: string[];
};

export function filterByFacets(posts: ArchiveListItem[], params: Omit<FilterPostsParams, "q" | "sortKey">) {
  const { includeTags, excludeTags, selectedChannels, tagMode, selectedAuthors } = params;
  let list = posts;

  if (selectedChannels.length) {
    const set = new Set(selectedChannels);
    list = list.filter((p) => set.has(p.channel.code));
  }

  if (includeTags.length || excludeTags.length) {
    list = list.filter((p) => {
      const postTags = getPostTagsNormalized(p);
      if (excludeTags.some((t) => postTags.includes(t))) return false;
      if (!includeTags.length) return true;
      if (tagMode === "OR") return includeTags.some((t) => postTags.includes(t));
      return includeTags.every((t) => postTags.includes(t));
    });
  }

  if (selectedAuthors.length) {
    const set = new Set(selectedAuthors.map(normalize));
    list = list.filter((p) => {
      const postAuthors = getPostAuthorsNormalized(p);
      if (!postAuthors.length) return false;
      return postAuthors.some((a) => set.has(a));
    });
  }

  return list;
}

export const filterPosts = (posts: ArchiveListItem[], params: FilterPostsParams) =>
  matchPosts(filterByFacets(posts, params), params.q, params.sortKey);

function matchPosts(posts: ArchiveListItem[], q: string, sortKey: SortKey) {
  const trimmed = q.trim();
  let list = posts;
  if (trimmed) {
    const terms = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
    list = list.filter((p) => {
      const base = [p.entry.name, ...p.entry.codes, p.channel.code, p.channel.name].join(" ").toLowerCase();
      const extra = [
        p.entry.tags?.join(" ") || "",
        getPostAuthorsNormalized(p).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      const hay = `${base} ${extra}`;
      return terms.every((t) => hay.includes(t));
    });
  }

  return list.slice().sort((a, b) => {
    if (sortKey === "newest") return (getEntryUpdatedAt(b.entry) ?? 0) - (getEntryUpdatedAt(a.entry) ?? 0);
    if (sortKey === "oldest") return (getEntryUpdatedAt(a.entry) ?? 0) - (getEntryUpdatedAt(b.entry) ?? 0);
    if (sortKey === "archived") return (getEntryArchivedAt(b.entry) ?? 0) - (getEntryArchivedAt(a.entry) ?? 0);
    if (sortKey === "archivedOldest") return (getEntryArchivedAt(a.entry) ?? 0) - (getEntryArchivedAt(b.entry) ?? 0);
    return a.entry.name.localeCompare(b.entry.name);
  });
}

/** Rank a direct name, code or alias ahead of mentions in other fields. */
export function nameMatchRank(names: string[], normalizedQuery: string) {
  let rank = 0;
  for (const name of names) {
    const label = normalize(name);
    if (label === normalizedQuery) return 3;
    if (label.startsWith(normalizedQuery)) rank = 2;
    else if (!rank && label.includes(normalizedQuery)) rank = 1;
  }
  return rank;
}

export const filterDictionaryEntries = (dictionaryEntries: IndexedDictionaryEntry[], dictionaryQuery: string, sort: "az" | "updated" = "az") => {
  const term = dictionaryQuery.trim().toLowerCase();
  let list = dictionaryEntries;
  if (term) {
    list = list.filter((entry) => {
      const haystack = [entry.index.summary || "", ...(entry.index.terms || []), entry.data?.definition || ""].join(" ").toLowerCase();
      return haystack.includes(term);
    });
  }
  const sorted = [...list];
  if (sort === "updated") {
    sorted.sort((a, b) => (b.index.updatedAt ?? 0) - (a.index.updatedAt ?? 0));
  } else {
    sorted.sort((a, b) => {
      if (term) {
        const relevance = nameMatchRank(b.index.terms, term) - nameMatchRank(a.index.terms, term);
        if (relevance) return relevance;
      }
      const aTerm = (a.index.terms?.[0] || a.index.id || "").toLowerCase();
      const bTerm = (b.index.terms?.[0] || b.index.id || "").toLowerCase();
      return aTerm.localeCompare(bTerm);
    });
  }
  return sorted;
};

type Scores = Record<string, number>;

// Append semantic matches once, in relevance order. Only those additions carry
// a score in the UI, even when the model also returned a direct text match.
function withRelated<T>(all: T[], direct: T[], scores: Scores | undefined, keys: (item: T) => string[]) {
  const related: Scores = {};
  if (!scores) return { matches: direct, related };
  const seen = new Set(direct);
  const extra: { item: T; score: number }[] = [];
  for (const item of all) {
    if (seen.has(item)) continue;
    const ids = keys(item).map(normalize);
    const score = Math.max(...ids.map(id => scores[id] ?? -Infinity));
    if (!Number.isFinite(score)) continue;
    extra.push({ item, score });
    related[ids[0]] = score;
  }
  extra.sort((a, b) => b.score - a.score);
  return { matches: direct.concat(extra.map(hit => hit.item)), related };
}

export function searchDesigns(posts: ArchiveListItem[], query: string, scores?: Scores, sort: SortKey = "newest") {
  return withRelated(posts, matchPosts(posts, query, sort), scores, post => post.entry.codes);
}

export function searchTerms(entries: IndexedDictionaryEntry[], query: string, scores?: Scores, sort: "az" | "updated" = "az") {
  return withRelated(entries, filterDictionaryEntries(entries, query, sort), scores, entry => [entry.index.id]);
}
