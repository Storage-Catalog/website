"use client";

import { memo, type MouseEvent } from "react";
import { Box } from "lucide-react";
import { RelativeTime } from "../ui/RelativeTime";
import { prefetchArchiveEntryWithMainImage, type ArchiveListItem } from "@/lib/archive";
import { getEntryArchivedAt, getEntryUpdatedAt, type GlobalTag, type SortKey } from "@/lib/types";
import { getPostPreview } from "@/lib/previews";
import { channelLabel } from "@/lib/utils/strings";
import { sortTagsForDisplay } from "@/lib/utils/tagDisplay";
import { ForesightPrefetchLink } from "../ui/ForesightPrefetchLink";
import { AuthorNames } from "../ui/ArchiveFilterLink";
import { TagPill } from "../ui/Tags";
import { LoadingImage } from "../ui/LoadingImage";

type Props = {
  post: ArchiveListItem;
  sortKey: SortKey;
  globalTags?: GlobalTag[];
  aiScore?: number;
  onNavigate?(post: ArchiveListItem, event: MouseEvent<HTMLAnchorElement>): boolean | void;
};

export const PostCard = memo(function PostCard({ post, sortKey, onNavigate, globalTags, aiScore }: Props) {
  const { entry, slug, channel } = post;
  const displaySrc = getPostPreview(post);
  const archived = sortKey === "archived" || sortKey === "archivedOldest";
  const timestamp = archived ? getEntryArchivedAt(entry) : getEntryUpdatedAt(entry);
  const authors = entry.authors.join(", ");
  const shorten = entry.authors.length > 1 && authors.length > 26;
  const tags = sortTagsForDisplay(entry.tags, globalTags);
  const category = channelLabel(channel.name);
  return (
    <article className="design-card">
      <ForesightPrefetchLink
        className="design-open"
        aria-label={`${entry.codes[0]} · ${entry.name}`}
        href={`/archives/${slug}/`}
        onClick={(event) => { if (onNavigate?.(post, event)) event.preventDefault(); }}
        beforePrefetch={event => {
          void prefetchArchiveEntryWithMainImage(post);
          if (onNavigate) event.cancel();
        }}
      >
        <div className="design-thumb grid-paper">
          {displaySrc ? (
            <LoadingImage src={displaySrc} alt="" fill unoptimized />
          ) : <Box size={32} strokeWidth={1} aria-label="No preview" />}
          <span className="entry-code">{entry.codes[0]}</span>
          {aiScore !== undefined && <span className="semantic-label" title="Related AI result">AI</span>}
        </div>
      </ForesightPrefetchLink>
      <div className="design-info">
        <h2 title={entry.name}>{entry.name}</h2>
        {authors && (
          <p className="byline" title={authors}>
            <span className="truncate"><AuthorNames names={shorten ? entry.authors.slice(0, 1) : entry.authors} /></span>
            {shorten && <span>+{entry.authors.length - 1}</span>}
          </p>
        )}
        <div className="design-meta">
          <span title={category}>{category}</span>
          {timestamp !== undefined && <RelativeTime ts={timestamp} />}
        </div>
        {!!tags.length && (
          <div className="tag-list" title={tags.join(", ")}>
            {tags.slice(0, 2).map(name => <TagPill key={name} name={name} globalTags={globalTags} link />)}
            {tags.length > 2 && <small>+{tags.length - 2}</small>}
          </div>
        )}
      </div>
    </article>
  );
});
