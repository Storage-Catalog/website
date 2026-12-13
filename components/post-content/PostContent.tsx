'use client';

import { useCallback, useEffect, useState } from "react";
import { DictionaryModal } from "../archive/DictionaryModal";
import { formatDate } from "@/lib/utils/dates";
import { fetchCommentsData, getCachedDictionaryIndex, prefetchArchiveEntryData } from "@/lib/archive";
import { getDictionaryIdFromSlug } from "@/lib/dictionary";
import { getArchiveSlugInfo, getDictionarySlugInfo, isPlainLeftClick } from "@/lib/utils/urls";
import { assetURL } from "@/lib/github";
import { useEmbed } from "../embed/EmbedProvider";
import { attachmentKind, embedAttachment, embedPost } from "@/lib/embed/attachments";
import { type ArchiveListItem } from "@/lib/archive";
import { disableLiveFetch } from "@/lib/runtimeFlags";
import { type ArchiveEntryData, type ArchiveComment, type GlobalTag, type IndexedDictionaryEntry, type Reference, type StyleInfo } from "@/lib/types";
import { siteConfig } from "@/lib/siteConfig";
import { AuthorNames } from "../ui/ArchiveFilterLink";
import { AuthorsLine, EndorsersLine } from "../ui/Authors";
import { ArrowDown, ArrowUpRight, Github } from "lucide-react";
import { PostNav } from "../archive/PostNav";
import { LoadingImage } from "../ui/LoadingImage";
import { DiscordIcon } from "../ui/DiscordIcon";
import { getPostPreview } from "@/lib/previews";
import { RecordRenderer } from "../ui/LinkHelpers";
import { TagList } from "../ui/Tags";
import { PostGallery } from "./PostGallery";
import { PostAcknowledgements } from "./PostAcknowledgements";
import { PostAttachmentsSection } from "./PostAttachmentsSection";
import { PostCommentsSection } from "./PostCommentsSection";
import { PostCsvModal, PostPdfModal } from "./AttachmentViewer";
import { PostLightbox } from "./PostLightbox";
import type { CsvViewerState, LightboxState, PdfPageInfo, PdfViewerState } from "./types";
import { applyTempHistoryState, buildHistoryState, getHistoryState, getTempHistoryState, saveTempHistoryState } from "@/lib/urlState";

type Props = {
  post: ArchiveListItem;
  preloadImage?: boolean;
  failed?: boolean;
  data?: ArchiveEntryData;
  schemaStyles?: Record<string, StyleInfo>;
  dictionaryTooltips?: Record<string, string>;
  globalTags?: GlobalTag[];
  onLinkClick?(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>): void;
};

export function PostContent({ post, data, schemaStyles, dictionaryTooltips, globalTags, onLinkClick, preloadImage, failed }: Props) {
  const { publishPost } = useEmbed();
  const [liveState, setLiveState] = useState<ArchiveEntryData | null>(null);
  const currentData = liveState ?? data;
  useEffect(() => {
    publishPost({ post: embedPost(post), attachments: (currentData?.attachments ?? []).map((att) => embedAttachment(att, post)), loading: !currentData });
  }, [post, currentData, publishPost]);
  useEffect(() => () => publishPost(null), [publishPost]);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [pdfViewer, setPdfViewer] = useState<PdfViewerState | null>(null);
  const [csvViewer, setCsvViewer] = useState<CsvViewerState | null>(null);
  const [pdfPageInfo, setPdfPageInfo] = useState<PdfPageInfo>({ page: 1, total: 0 });
  const [activeDictionary, setActiveDictionary] = useState<IndexedDictionaryEntry | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [comments, setComments] = useState<ArchiveComment[] | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const numComments = currentData?.num_comments ?? 0;
  const basePath = siteConfig.basePath || "";
  const expectedPathname = `${basePath}/archives/${encodeURIComponent(post.slug)}/`;
  const githubEntryPath = `${post.channel.path}/${post.entry.path}`
    .split("/")
    .map(encodeURIComponent)
    .join("/");
  const githubEntryURL = siteConfig.repositoryUrl
    ? `${siteConfig.repositoryUrl.replace(/\/+$/, "")}/tree/${encodeURIComponent(siteConfig.archiveRepo.branch)}/${githubEntryPath}#readme`
    : null;

  useEffect(() => {
    if (disableLiveFetch || onLinkClick) return;
    let cancelled = false;
    prefetchArchiveEntryData(post)
      .then((fresh) => {
        if (!cancelled) setLiveState(fresh);
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [post, onLinkClick]);

  useEffect(() => {
    if (disableLiveFetch) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setComments(null);
      setCommentsLoading(false);
      return;
    }
    if (numComments === 0) {
      setComments([]);
      setCommentsLoading(false);
      return;
    }
    let cancelled = false;
    setComments(null);
    setCommentsLoading(true);
    fetchCommentsData(post.channel.path, post.entry)
      .then((items) => {
        if (!cancelled) setComments(items);
      })
      .catch(() => {
        if (!cancelled) setComments([]);
      })
      .finally(() => {
        if (!cancelled) setCommentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [post.channel.path, post.entry, numComments]);

  const handlePdfPageChange = useCallback((page: number, total: number) => {
    setPdfPageInfo((prev) => (prev.page === page && prev.total === total ? prev : { page, total }));
  }, []);

  const closePdfViewer = useCallback(() => {
    setPdfViewer(null);
    setPdfPageInfo({ page: 1, total: 0 });
  }, []);

  const setDidQueryParam = useCallback((did: string | null) => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const currentDid = sp.get("did");
    if (currentDid === did) return;

    if (did) {
      sp.set("did", did);
    } else {
      sp.delete("did");
    }

    const hash = window.location.hash;
    const path = window.location.pathname || expectedPathname;
    const query = sp.toString();
    const next = query ? `${path}?${query}${hash}` : `${path}${hash}`;
    const current = `${window.location.pathname}${window.location.search}${hash}`;
    if (next === current) return;
    // Avoid triggering Next.js navigation on non-prerendered archive pages.
    const currentState = getHistoryState();
    const nextState = buildHistoryState({
      ...currentState,
      lastDictionaryId: currentDid || undefined,
      backCount: currentState.backCount ? currentState.backCount + 1 : 2,
    });
    window.history.pushState(nextState, "", next);
  }, [expectedPathname]);

  const closeDictionaryEntry = useCallback(() => {
    setActiveDictionary(null);
    setDidQueryParam(null);
  }, [setDidQueryParam]);

  const openDictionaryEntry = useCallback((did: string, name?: string) => {
    const id = did.trim();
    if (!id) return;
    const cached = getCachedDictionaryIndex()?.index.entries.find(item => item.index.id === id);
    setActiveDictionary(cached ?? {
      index: { id, terms: name ? [name] : [], summary: dictionaryTooltips?.[id] ?? "", updatedAt: 0 },
    });
    setDidQueryParam(id);
  }, [dictionaryTooltips, setDidQueryParam]);

  const onLinkClickWrapper = useCallback((e: React.MouseEvent<HTMLAnchorElement, MouseEvent>): void => {
    if (!isPlainLeftClick(e)) return;
    const href = e.currentTarget.href;
    if (!href) return;
    let url: URL;
    try {
      url = new URL(href, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;
    let did = url.searchParams.get("did");
    if (!did) {
      const { slug } = getDictionarySlugInfo(url);
      if (slug) did = getDictionaryIdFromSlug(slug);
    }
    if (did) {
      openDictionaryEntry(did, e.currentTarget.textContent ?? undefined);
      e.preventDefault();
      return;
    }
    if (onLinkClick) {
      onLinkClick(e);
    } else {
      // check if archive link and handle internally
      const archiveSlug = getArchiveSlugInfo(url).slug;
      if (!archiveSlug) return;
     

      // set state for temp history
      const currentState = getHistoryState();
      const nextState = buildHistoryState({
        ...currentState,
        lastPostCode: currentData?.code,
        lastDictionaryId: undefined,
        lastBackCount: currentState.backCount,
        backCount: undefined,
      });

      saveTempHistoryState(nextState, url.href);
    }
  }, [currentData, onLinkClick, openDictionaryEntry]);

  // also set session storage on beforeunload to handle hard reloads
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleBeforeUnload = () => {
      const currentTempHistoryState = getTempHistoryState();
      if (currentTempHistoryState) return;
      // check to make sure post matches current url
      const url = new URL(window.location.href);
      const slug = getArchiveSlugInfo(url).slug;
      if (slug !== post.slug) return;
      saveTempHistoryState(getHistoryState(), url.href);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [currentData, post.slug]);

  useEffect(() => {
    if (typeof window === "undefined" || onLinkClick) return;
    applyTempHistoryState();
  },[onLinkClick]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const did = sp.get("did");
    if (did) {
      queueMicrotask(() => openDictionaryEntry(did));
    }
    const normalizePath = (value: string) => (value === "/" ? "/" : value.replace(/\/+$/, ""));

    const handleURLState = () => {
      setTimeout(() => {
        if (normalizePath(window.location.pathname) !== normalizePath(expectedPathname)) return;
        const nextParams = new URLSearchParams(window.location.search);
        const nextDid = nextParams.get("did");
        if (nextDid) {
          openDictionaryEntry(nextDid);
        } else {
          setActiveDictionary(null);
        }
      }, 1)
    };
    window.addEventListener("popstate", handleURLState);
    return () => {
      window.removeEventListener("popstate", handleURLState);
    };
  }, [expectedPathname, openDictionaryEntry, setDidQueryParam]);

  const images = currentData?.images?.map((img) => ({
    ...img,
    path: img.path ? assetURL(post.channel.path, post.entry.path, img.path) : img.url,
  })) ?? [];

  const attachments = currentData?.attachments ?? [];

  const updatedAt = currentData?.updatedAt ?? post.entry.updatedAt;
  const archivedAt = currentData?.archivedAt ?? post.entry.archivedAt;
  const explicitAcknowledgements = currentData?.acknowledgements || [];
  const authorAcknowledgements = currentData?.authors?.filter((author) => author.reason?.trim()) || [];
  const acknowledgements = [...explicitAcknowledgements, ...authorAcknowledgements];
  const authorReferences = currentData
    ? (currentData as { author_references?: Reference[] }).author_references
    : undefined;

  const files = attachments.filter(item => !["video", "youtube"].includes(attachmentKind(item)));
  const videos = attachments.filter(item => ["video", "youtube"].includes(attachmentKind(item)));
  const attachmentProps = {
    post, setLightbox, onViewCsv: setCsvViewer,
    onViewPdf(pdf: PdfViewerState) {
      setPdfPageInfo({ page: 1, total: 0 });
      setPdfViewer(pdf);
    },
  };
  const preview = !currentData ? getPostPreview(post) : undefined;

  return (
    <article data-post-content className="post-detail">
      <div className="post-top">
        <PostNav post={post} fromList={!!onLinkClick} />
        <div className="post-dates">
          {!!archivedAt && <span>Archived <time dateTime={new Date(archivedAt).toISOString()} suppressHydrationWarning>{formatDate(archivedAt)}</time></span>}
          {!!updatedAt && <span>Updated <time dateTime={new Date(updatedAt).toISOString()} suppressHydrationWarning>{formatDate(updatedAt)}</time></span>}
        </div>
      </div>
      <header className="post-heading">
        <h1>{post.entry.name}</h1>
        <div className="post-meta">
          {currentData ? (
            <>
              <AuthorsLine authors={currentData.authors ?? []} />
              <EndorsersLine endorsers={currentData.endorsers ?? []} />
            </>
          ) : <span><AuthorNames names={post.entry.authors} /></span>}
          <TagList tags={post.entry.tags ?? []} globalTags={globalTags} />
          {!!files.length && (
            <a className="jump-to-files" href="#files" onClick={event => {
              if (!isPlainLeftClick(event)) return;
              event.preventDefault();
              const section = document.getElementById("files");
              section?.focus({ preventScroll: true });
              section?.scrollIntoView({ block: "start" });
            }}>Files <ArrowDown size={15} /></a>
          )}
        </div>
      </header>

      <div className="post-layout">
        {preview ? (
          <div className="gallery-frame grid-paper">
            <LoadingImage src={preview} fill alt={post.entry.name} unoptimized />
          </div>
        ) : (
          <PostGallery
            preloadImage={preloadImage}
            images={images}
            activeImageIndex={activeImageIndex}
            setActiveImageIndex={setActiveImageIndex}
            onOpen={() => setLightbox({ mode: "gallery" })}
          />
        )}

        <div className="post-body">
          {currentData?.records ? (
            <div className="reading-text">
              <RecordRenderer
                records={currentData.records}
                recordStyles={currentData.styles}
                schemaStyles={schemaStyles}
                references={currentData.references}
                dictionaryTooltips={dictionaryTooltips}
                onLinkClick={onLinkClickWrapper}
              />
            </div>
          ) : !failed && <p className="post-status" role="status">Loading design…</p>}

          <PostAcknowledgements
            acknowledgements={acknowledgements}
            authorReferences={authorReferences}
            dictionaryTooltips={dictionaryTooltips}
            onLinkClick={onLinkClickWrapper}
          />
          <PostAttachmentsSection {...attachmentProps} attachments={videos} title={videos.length > 1 ? "Videos" : "Video"} />

          <PostAttachmentsSection {...attachmentProps} attachments={files} id="files" />

          <div className="post-sources">
            {githubEntryURL && (
              <a href={githubEntryURL} target="_blank" rel="noreferrer">
                <Github size={16} /> GitHub <ArrowUpRight size={14} />
              </a>
            )}
            {currentData?.post?.threadURL && (
              <a href={currentData.post.threadURL} target="_blank" rel="noreferrer">
                <DiscordIcon size={17} /> Discord thread <ArrowUpRight size={14} />
              </a>
            )}
          </div>

          {commentsLoading ? (
            <div className="post-status" role="status">Loading comments…</div>
          ) : comments?.length ? (
            <PostCommentsSection
              {...attachmentProps}
              comments={comments}
              channelPath={post.channel.path}
              entryPath={post.entry.path}
              onLinkClick={onLinkClickWrapper}
            />
          ) : null}
        </div>
      </div>

      {pdfViewer ? (
        <PostPdfModal
          pdfViewer={pdfViewer}
          pdfPageInfo={pdfPageInfo}
          onClose={closePdfViewer}
          onPageChange={handlePdfPageChange}
        />
      ) : null}

      {csvViewer ? (
        <PostCsvModal
          csvViewer={csvViewer}
          onClose={() => setCsvViewer(null)}
        />
      ) : null}

      {lightbox ? (
        <PostLightbox
          lightbox={lightbox}
          images={images}
          activeImageIndex={activeImageIndex}
          setActiveImageIndex={setActiveImageIndex}
          onClose={() => setLightbox(null)}
        />
      ) : null}

      {activeDictionary ? (
        <DictionaryModal
          entry={activeDictionary}
          onClose={closeDictionaryEntry}
          dictionaryTooltips={dictionaryTooltips}
          onLinkClick={onLinkClickWrapper}
          currentPost={post}
        />
      ) : null}
    </article>
  );
}
