'use client';

import { PostContent } from "../post-content/PostContent";
import type { ArchiveConfig, ArchiveEntryData, GlobalTag } from "@/lib/types";
import type { ArchiveListItem } from "@/lib/archive";

type Props = {
  post: ArchiveListItem | null;
  data: ArchiveEntryData | null;
  dictionaryTooltips: Record<string, string>;
  error: string | null;
  globalTags: GlobalTag[];
  archiveConfig: ArchiveConfig;
  onLinkClick?(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>): void;
};

export function ArchivePostView({
  post,
  data,
  dictionaryTooltips,
  error,
  globalTags,
  archiveConfig,
  onLinkClick,
}: Props) {
  if (!post) return null;

  return (
    <main id="main" className="post-page">
      {error && <div className="catalog-alert" role="alert">{error} <a href={`/archives/${post.slug}/`}>Reload design</a></div>}
      <PostContent
        key={post.entry.id}
        post={post}
        data={data || undefined}
        schemaStyles={archiveConfig.postStyle}
        dictionaryTooltips={dictionaryTooltips}
        globalTags={globalTags}
        onLinkClick={onLinkClick}
        failed={!!error}
      />
    </main>
  );
}
