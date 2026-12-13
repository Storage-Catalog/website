'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { HeaderBar } from "../layout/HeaderBar";
import { CatalogSearch } from "../ui/CatalogSearch";
import { ArchivePostView } from "./ArchivePostView";
import { ArchiveListView } from "./ArchiveListView";
import { useArchiveData } from "@/hooks/useArchiveData";
import { useArchiveFilters } from "@/hooks/useArchiveFilters";
import { useArchivePostShell } from "@/hooks/useArchivePostShell";
import { type ArchiveIndex } from "@/lib/archive";
import { DEFAULT_GLOBAL_TAGS, type GlobalTag } from "@/lib/types";
import { siteConfig } from "@/lib/siteConfig";
import { Footer } from "@/components/layout/Footer";
import { getArchiveSlugInfo } from "@/lib/utils/urls";
import { useEmbed } from "../embed/EmbedProvider";
import { ArchiveNavigation } from "../ui/ArchiveFilterLink";
import { buildHistoryState } from "@/lib/urlState";

type Props = {
  initialArchive: ArchiveIndex;
  pageNumber: number;
  pageSize: number;
  pageCount?: number;
};

let hasHydratedArchiveShell = false;

export function ArchiveShell({
  initialArchive,
  pageNumber = 0,
  pageSize,
  pageCount,
}: Props) {
  const router = useRouter();
  const { registerNavigation } = useEmbed();
  const navigate = useCallback((href: string) => {
    // Paginated routes need new server props when returning to the root list.
    if (pageNumber > 0) {
      router.push(href);
      return;
    }
    if (new URL(href, window.location.href).href !== window.location.href) {
      if (getArchiveSlugInfo(new URL(window.location.href)).isArchiveRoot) {
        window.history.replaceState({ ...window.history.state, archiveScrollY: window.scrollY }, "");
      }
      window.history.pushState({ ...buildHistoryState({}), archiveScrollY: 0 }, "", href);
    }
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo(0, 0);
  }, [pageNumber, router]);
  useEffect(() => registerNavigation(navigate), [registerNavigation, navigate]);

  const [hydrated, setHydrated] = useState(hasHydratedArchiveShell);
  const [isArchivePostURL, setIsArchivePostURL] = useState(false);
  useEffect(() => {
    hasHydratedArchiveShell = true;

    const canSetScroll = typeof window !== "undefined" && "scrollRestoration" in window.history;
    const previousScrollRestoration = canSetScroll ? window.history.scrollRestoration : null;
    if (canSetScroll) {
      window.history.scrollRestoration = "manual";
    }

    const url = new URL(window.location.href);
    const slug = getArchiveSlugInfo(url)?.slug;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsArchivePostURL(!!slug);

    setHydrated(true);
    return () => {
      if (canSetScroll && previousScrollRestoration) {
        window.history.scrollRestoration = previousScrollRestoration;
      }
    };
  }, []);

  const { posts, channels, error, config, refreshArchiveIndex } = useArchiveData({ initial: initialArchive });
  const archiveConfig = config ?? initialArchive.config;
  const globalTags = useMemo<GlobalTag[]>(
    () => archiveConfig.globalTags?.length ? archiveConfig.globalTags : DEFAULT_GLOBAL_TAGS,
    [archiveConfig.globalTags],
  );
  const archiveRootHref = `${siteConfig.basePath || ""}/archives/`;


  const {
    openPost,
    openData,
    openDictionaryTooltips,
    openError,
    isPostOpen,
    openPostFromList,
    onLinkClick,
    goHome,
  } = useArchivePostShell({ posts, archiveRootHref, setIsArchivePostURL });

  const filters = useArchiveFilters({
    posts,
    channels,
    globalTags,
    pageNumber,
    pageSize,
    pageCount,
    isPostOpen,
    isArchivePostURL,
    hydrated,
  });

  const handleArchiveHomeClick = (e: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => {
    e.preventDefault();
    filters.reset();
    refreshArchiveIndex();
    window.scrollTo(0, 0);
  };

  const visible = !isPostOpen && !isArchivePostURL;
  return (
    <ArchiveNavigation.Provider value={pageNumber === 0 ? navigate : null}>
      <HeaderBar
        fadeOnScroll={isPostOpen}
        search={visible && (
          <CatalogSearch
            placeholder="Search designs, codes or authors"
            value={filters.search.q}
            onChange={filters.search.setQ}
            onCommit={filters.search.commitSearch}
            related={filters.semantic}
          />
        )}
        onArchiveClick={isPostOpen ? (event) => { event.preventDefault(); goHome(); } : pageNumber === 0 ? handleArchiveHomeClick : undefined}
      />

      {isPostOpen ? (
        <ArchivePostView
          post={openPost}
          data={openData}
          dictionaryTooltips={openDictionaryTooltips}
          error={openError}
          globalTags={globalTags}
          archiveConfig={archiveConfig}
          onLinkClick={onLinkClick}
        />
      ) : null}

      <ArchiveListView
        visible={visible}
        channelsList={channels}
        filters={filters}
        error={error}
        globalTags={globalTags}
        pageSize={pageSize}
        pageNumber={pageNumber}
        hydrated={hydrated}
        onNavigate={(post, event) => {
          filters.search.commitSearch();
          return openPostFromList(post, event);
        }}
      />


      <Footer />
    </ArchiveNavigation.Provider>
  );
}
