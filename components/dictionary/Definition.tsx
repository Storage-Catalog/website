"use client";

import { useEffect, useMemo, useState, type MouseEventHandler } from "react";
import { ArrowUpRight, BookOpen, X } from "lucide-react";
import {
  getCachedArchiveIndex, prefetchArchiveEntryWithMainImage, prefetchArchiveIndex, prefetchDictionaryEntryData,
  type ArchiveListItem,
} from "@/lib/archive";
import { buildDictionarySlug } from "@/lib/dictionary";
import { getPostPreview } from "@/lib/previews";
import { disableLiveFetch } from "@/lib/runtimeFlags";
import type { DictionaryEntry, IndexedDictionaryEntry } from "@/lib/types";
import { transformOutputWithReferencesForWebsite } from "@/lib/utils/references";
import { channelLabel } from "@/lib/utils/strings";
import { ForesightPrefetchLink } from "../ui/ForesightPrefetchLink";
import { MarkdownText } from "../ui/LinkHelpers";
import { LoadingImage } from "../ui/LoadingImage";
import { RelativeTime } from "../ui/RelativeTime";

export type DefinitionProps = {
  entry: IndexedDictionaryEntry;
  dictionaryTooltips?: Record<string, string>;
  onLinkClick?: MouseEventHandler<HTMLAnchorElement>;
  currentPost?: ArchiveListItem | null;
  preview?: boolean;
  onClose?(): void;
};

type ReferenceProps = Pick<DefinitionProps, "currentPost" | "onLinkClick"> & { codes: string[] };

function DesignReferences({ codes, currentPost, onLinkClick }: ReferenceProps) {
  const [posts, setPosts] = useState(() => getCachedArchiveIndex()?.index.posts);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const index = !disableLiveFetch && await prefetchArchiveIndex();
      const next = index || (await import("@/lib/localCatalog")).archive;
      if (!cancelled) setPosts(next.posts);
    }
    load().catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // A design can have several codes if it belongs to more than one channel.
  const byCode = useMemo(() => {
    const map = new Map<string, ArchiveListItem>();
    for (const post of posts ?? []) {
      for (const code of post.entry.codes) map.set(code, post);
    }
    return map;
  }, [posts]);

  return (
    <section className="term-designs">
      <h2>Used in {codes.length} {codes.length === 1 ? "design" : "designs"}</h2>
      <ul className="term-design-list">
        {codes.map(code => {
          const post = byCode.get(code);
          if (!post) return (
            <li key={code}>
              <ForesightPrefetchLink className="term-design" href={`/archives/?q=${encodeURIComponent(code)}`}>
                <strong>{code}</strong>
                <small>{posts ? "Search the archive" : "Loading design…"}</small>
              </ForesightPrefetchLink>
            </li>
          );
          const viewing = currentPost?.slug === post.slug;
          const src = getPostPreview(post);
          const content = (
            <>
              <span className="term-thumbnail grid-paper">
                {src && <LoadingImage src={src} alt="" fill unoptimized />}
              </span>
              <span>
                <strong>{post.entry.name}</strong>
                <small><b>{code}</b> {viewing ? "Viewing" : channelLabel(post.channel.name)}</small>
              </span>
            </>
          );
          return (
            <li key={code}>
              {viewing ? (
                <div aria-current="page" className="term-design">{content}</div>
              ) : (
                <ForesightPrefetchLink
                  className="term-design" href={`/archives/${post.slug}/`} onClick={onLinkClick}
                  beforePrefetch={() => prefetchArchiveEntryWithMainImage(post)}
                >
                  {content}
                </ForesightPrefetchLink>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Definition({ entry, dictionaryTooltips, onLinkClick, currentPost, onClose, preview }: DefinitionProps) {
  const { index } = entry;
  const [detail, setDetail] = useState<DictionaryEntry | null>();
  const [attempt, setAttempt] = useState(0);
  const data = entry.data ?? detail;
  useEffect(() => {
    if (entry.data || disableLiveFetch) return;
    let cancelled = false;
    // The first search match can change on every keystroke. Only load its
    // full text once typing pauses, or immediately on explicit selection.
    const timer = setTimeout(async () => {
      const next = await prefetchDictionaryEntryData(index.id);
      if (!cancelled) setDetail(next);
    }, preview ? 180 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [index.id, entry.data, attempt, preview]);

  const [name, ...aliases] = data?.terms ?? index.terms;
  const updated = data?.updatedAt ?? index.updatedAt;
  const decorated = useMemo(() => data ? transformOutputWithReferencesForWebsite(
    data.definition, data.references ?? [], id => dictionaryTooltips?.[id],
  ) : "", [data, dictionaryTooltips]);

  return (
    <article className="definition">
      <header className="definition-heading">
        <div>
          <h1>{name || "Dictionary entry"}</h1>
          {!!aliases.length && <p className="term-aliases">{aliases.join(" · ")}</p>}
        </div>
        {onClose && (
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close definition"><X size={20} /></button>
        )}
      </header>
      <div className="reading-text definition-body">
        {decorated ? <MarkdownText text={decorated} onLinkClick={onLinkClick} /> : <p>{index.summary}</p>}
        {!data && (
          <div className="definition-status" role="status">
            {disableLiveFetch ? "Only a summary is available." : detail === null ? (
              <>Full definition unavailable. <button className="text-button" onClick={() => {
                setDetail(undefined);
                setAttempt(n => n + 1);
              }}>Try again</button></>
            ) : "Loading definition…"}
          </div>
        )}
      </div>
      <div className="definition-meta">
        {!!updated && <RelativeTime prefix="Updated" ts={updated} />}
        {data?.statusURL && (
          <a href={data.statusURL} target="_blank" rel="noreferrer">Discord thread <ArrowUpRight size={14} /></a>
        )}
        {onClose && (
          <ForesightPrefetchLink href={`/dictionary/${encodeURIComponent(buildDictionarySlug(data ?? index))}/`}>
            <BookOpen size={15} /> View in dictionary
          </ForesightPrefetchLink>
        )}
      </div>
      {!!data?.referencedBy?.length && (
        <DesignReferences codes={data.referencedBy} currentPost={currentPost} onLinkClick={onLinkClick} />
      )}
    </article>
  );
}
