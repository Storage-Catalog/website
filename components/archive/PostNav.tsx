"use client";

import { ArrowLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { prefetchArchiveEntryWithMainImage, prefetchArchiveIndex, prefetchIndexAndLatestPosts, type ArchiveListItem } from "@/lib/archive";
import { getHistoryState } from "@/lib/urlState";
import { isPlainLeftClick } from "@/lib/utils/urls";
import { channelLabel } from "@/lib/utils/strings";
import { ArchiveFilterLink } from "../ui/ArchiveFilterLink";
import { ForesightPrefetchLink } from "../ui/ForesightPrefetchLink";

export function PostNav({ post, fromList }: { post: ArchiveListItem; fromList: boolean }) {
  const [previous, setPrevious] = useState<string>();
  useEffect(() => {
    const frame = requestAnimationFrame(() => setPrevious(getHistoryState().lastPostCode));
    return () => cancelAnimationFrame(frame);
  }, [post]);

  return (
    <nav className="post-nav" data-site-navigation aria-label="Design navigation">
      <ForesightPrefetchLink
        href="/archives/"
        onClick={event => {
          if (!isPlainLeftClick(event)) return;
          const state = getHistoryState();
          if (!state.lastPostCode && !state.archiveListHref) return;
          event.preventDefault();
          const count = (state.backCount || 1) + (state.lastBackCount || 1) - 1;
          window.history.go(-count);
        }}
        beforePrefetch={event => {
          if (fromList) event.cancel();
          if (previous) {
            prefetchArchiveIndex().then(index => {
              const match = index?.posts.find(item => item.entry.codes.includes(previous));
              if (match) prefetchArchiveEntryWithMainImage(match);
            });
          } else if (!fromList) {
            prefetchIndexAndLatestPosts();
          }
        }}
      >
        <ArrowLeft size={16} /> {previous ? `Back to ${previous}` : "Archive"}
      </ForesightPrefetchLink>
      <ChevronRight size={14} />
      <ArchiveFilterLink field="channels" value={post.channel.code} title={post.channel.description}>
        {channelLabel(post.channel.name)}
      </ArchiveFilterLink>
      <ChevronRight size={14} />
      <span aria-current="page">{post.entry.codes[0]}</span>
    </nav>
  );
}
