'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { findPostBySlug, prefetchArchiveEntryData, prefetchArchiveIndex, prefetchDictionaryEntryData } from "@/lib/archive";
import { getDictionaryIdFromSlug } from "@/lib/dictionary";
import { transformOutputWithReferencesForWebsite } from "@/lib/utils/references";
import { postToMarkdown } from "@/lib/utils/markdown";
import { getArchiveSlugInfo, getDictionarySlugInfo, referenceKind } from "@/lib/utils/urls";
import type { Reference, StyleInfo, SubmissionRecords } from "@/lib/types";
import { ForesightPrefetchLink } from "@/components/ui/ForesightPrefetchLink";

type LinkWithTooltipProps = React.ComponentProps<"a">

function prefetchReference(href: string) {
  const url = new URL(href, window.location.href);
  const term = getDictionarySlugInfo(url).slug;
  const id = url.searchParams.get("did") || (term && getDictionaryIdFromSlug(term));
  if (id) {
    prefetchDictionaryEntryData(id);
    return;
  }
  const { slug, isArchiveRoot } = getArchiveSlugInfo(url);
  if (!isArchiveRoot && !slug) return;
  prefetchArchiveIndex().then(index => {
    if (!index || !slug) return;
    const post = findPostBySlug(index.posts, slug);
    if (post) prefetchArchiveEntryData(post);
  });
}

// Position in the top layer so the hint also works inside the definition
// dialog, on wrapped links and near the edges of a narrow viewport.
function ReferenceHint({ id, text, onDismiss }: { id: string; text: string; onDismiss(): void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const hint = ref.current!;
    const link = hint.previousElementSibling!;
    hint.showPopover?.();
    const anchor = link.getBoundingClientRect();
    const width = hint.offsetWidth;
    const height = hint.offsetHeight;
    const left = Math.min(document.documentElement.clientWidth - width - 12, anchor.left + (anchor.width - width) / 2);
    const below = anchor.bottom + height + 20 <= window.innerHeight;
    hint.style.left = Math.max(12, left) + "px";
    hint.style.top = Math.max(10, below ? anchor.bottom + 8 : anchor.top - height - 8) + "px";
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onDismiss();
    }
    document.addEventListener("keydown", dismiss);
    window.addEventListener("resize", onDismiss);
    window.addEventListener("scroll", onDismiss, true);
    return () => {
      document.removeEventListener("keydown", dismiss);
      window.removeEventListener("resize", onDismiss);
      window.removeEventListener("scroll", onDismiss, true);
    };
  }, [onDismiss]);

  return <span id={id} ref={ref} popover="manual" role="tooltip" className="reference-hint">{text}</span>;
}

export function LinkWithTooltip({ title, children, onClick, href }: LinkWithTooltipProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  if (!href) return <>{children}</>;
  const kind = referenceKind(href);
  const internal = kind !== "external" && kind !== "discord";
  return (
    <span
      onPointerEnter={event => { if (title && event.pointerType === "mouse") setVisible(true); }}
      onPointerLeave={() => setVisible(false)}
      onFocus={event => { if (title && event.target.matches(":focus-visible")) setVisible(true); }}
      onBlur={() => setVisible(false)}
    >
      <ForesightPrefetchLink
        href={href}
        data-reference={kind}
        onClick={event => { setVisible(false); onClick?.(event); }}
        beforePrefetch={event => {
          if (internal) prefetchReference(href);
          else event.cancel();
        }}
        target={internal ? undefined : "_blank"}
        rel={internal ? undefined : "noreferrer"}
        aria-describedby={visible ? id : undefined}
      >
        {children}
      </ForesightPrefetchLink>
      {visible && title && <ReferenceHint id={id} text={title} onDismiss={() => setVisible(false)} />}
    </span>
  );
}

export function MarkdownText({ text, onLinkClick }: { text: string; onLinkClick?(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>): void }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h2>{children}</h2>,
        a: ({ href, title, children }) => (
          <LinkWithTooltip href={href} title={title} onClick={onLinkClick}>{children}</LinkWithTooltip>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

export function RecordRenderer({
  records,
  recordStyles,
  schemaStyles,
  references,
  dictionaryTooltips,
  onLinkClick,
}: {
  records: SubmissionRecords;
  recordStyles?: Record<string, StyleInfo>;
  schemaStyles?: Record<string, StyleInfo>;
  references?: Reference[];
  dictionaryTooltips?: Record<string, string>;
  onLinkClick?(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>): void;
}) {
  const markdown = useMemo(() => postToMarkdown(records, recordStyles, schemaStyles), [records, recordStyles, schemaStyles]);
  const decorated = useMemo(
    () => transformOutputWithReferencesForWebsite(markdown, references || [], (id) => dictionaryTooltips?.[id]),
    [markdown, references, dictionaryTooltips],
  );

  if (!decorated) return null;
  return <MarkdownText text={decorated} onLinkClick={onLinkClick} />;
}
