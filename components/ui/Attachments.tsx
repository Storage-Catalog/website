"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Download, FileText, Play, Sheet } from "lucide-react";
import { getYouTubeEmbedURL } from "@/lib/utils/media";
import type { Attachment, Image as ArchiveImage } from "@/lib/types";
import type { ArchiveListItem } from "@/lib/archive";
import { isViewerKind, type AttachmentContext } from "@/lib/embed/protocol";
import { creaViewerURL, embedAttachment, embedPost } from "@/lib/embed/attachments";
import { useEmbed } from "../embed/EmbedProvider";
import { AttachmentAction } from "../embed/AttachmentAction";

type PreviewRequest = { src: string; title?: string; description?: string };

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${+(bytes / 1024).toFixed(1)} KB`;
  return `${+(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Keep third-party players out of the page until somebody presses Play.
function Video({ att, title, url }: { att: Attachment; title: string; url: string }) {
  const [playing, setPlaying] = useState(false);
  const video = att.youtube;
  const src = video ? getYouTubeEmbedURL(att.url) : `https://faststream.online/player/#${url}`;
  const poster = video && (
    <Image src={video.thumbnail_url} alt="" width={video.thumbnail_width} height={video.thumbnail_height} unoptimized />
  );
  if (!src) return <a className="file-media" href={att.url} target="_blank" rel="noreferrer" aria-label={title}>{poster}</a>;
  if (!playing) return (
    <button type="button" className="file-media" aria-label={`Play ${title}`} onClick={() => setPlaying(true)}>
      {poster}
      <span><Play size={22} fill="currentColor" /></span>
    </button>
  );
  return (
    <iframe
      className="file-media"
      src={video ? src + (src.includes("?") ? "&" : "?") + "autoplay=1" : src}
      title={title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
}

export function AttachmentCard({
  att,
  post,
  context = { location: "post" },
  onView,
  onViewPdf,
  onViewCsv,
}: {
  att: Attachment;
  post: ArchiveListItem;
  context?: AttachmentContext;
  onView?(img: ArchiveImage): void;
  onViewPdf?(pdf: PreviewRequest): void;
  onViewCsv?(csv: PreviewRequest): void;
}) {
  const { connected, config } = useEmbed();
  const file = embedAttachment(att, post);
  const postInfo = embedPost(post);
  const sourceURL = file.downloadUrl ?? file.sourceUrl;
  const viewer = isViewerKind(file.kind) ? config.viewers[file.kind] : null;
  const creaURL = viewer?.mode === "builtin" ? creaViewerURL(file) : null;
  const customActions = connected ? config.actions.filter(action => action.kinds.includes(file.kind)) : [];
  const downloadMode = connected ? config.download[file.kind] : "keep";
  const title = att.youtube?.title || att.name;
  const info = file.kind === "schematic" ? file.schematic : file.kind === "litematic" ? file.litematic : undefined;
  const worlds = file.wdls ?? [];
  const sessions = file.creaSessions ?? [];
  const session = sessions.length === 1 ? sessions[0] : undefined;
  const world = file.kind === "wdl" ? (worlds.length === 1 ? worlds[0] : file.wdl) : undefined;
  const version = info?.version ?? world?.version;
  const error = info?.error || world?.error;
  const extension = att.name.match(/\.([a-z0-9]{1,10})$/i)?.[1]?.toUpperCase();
  const kind = {
    litematic: "Litematic", schematic: "Schematic",
    wdl: worlds.length > 1 ? `${worlds.length} worlds` : "World download",
    crea: sessions.length > 1 ? `${sessions.length} Crea sessions` : "Crea session",
    zip: "ZIP archive",
    youtube: "YouTube", video: "Video", pdf: "PDF", csv: extension || "CSV",
    image: extension || "Image", other: extension || att.contentType || "File",
  }[file.kind];
  const preview = { src: sourceURL, title, description: att.description };
  const isVideo = file.kind === "video" || file.kind === "youtube";

  return (
    <article className="file" data-kind={file.kind}>
      {isVideo && <Video att={att} title={title} url={sourceURL} />}
      {file.kind === "image" && onView && file.canDownload && (
        <button type="button" className="file-media" aria-label={`View ${title}`}
          onClick={() => onView({ ...att, path: sourceURL })}>
          <Image src={sourceURL} alt={att.description || title}
            width={file.image?.width || 640} height={file.image?.height || 360} unoptimized />
        </button>
      )}
      <div className="file-content">
        <div className="file-meta">
          <strong>{kind}</strong>
          {file.kind === "crea" && worlds.length > 0 && <span>{worlds.length} {worlds.length === 1 ? "world" : "worlds"}</span>}
          {session && <span>{session.shape}</span>}
          {session && <span>{session.timelines} {session.timelines === 1 ? "timeline" : "timelines"}</span>}
          {session && session.scriptFiles > 0 && <span>{session.scriptFiles} {session.scriptFiles === 1 ? "script" : "scripts"}</span>}
          {version && <span>Minecraft {version}</span>}
          {info?.size && <span>{info.size.replace(/(\d)x(?=\d)/gi, "$1×")}</span>}
          {!!att.size && <span>{fileSize(att.size)}</span>}
        </div>
        <h3>{title}</h3>
        {att.youtube?.author_name && (
          <p>{att.youtube.author_url
            ? <a href={att.youtube.author_url} target="_blank" rel="noreferrer">{att.youtube.author_name}</a>
            : att.youtube.author_name}</p>
        )}
        {att.description && <p>{att.description}</p>}
        {error && <p className="file-error">{error}</p>}

        <div className="file-actions">
          {downloadMode === "keep" && file.downloadUrl && (
            <a href={file.downloadUrl} download><Download size={16} /> Download</a>
          )}
          {viewer?.mode === "parent" && (
            <AttachmentAction key={`viewer-${JSON.stringify(config)}`} id={viewer.actionId} label={viewer.label}
              post={postInfo} attachment={file} context={context} />
          )}
          {viewer && creaURL && (
            <a href={creaURL} target="_blank" rel="noreferrer">{viewer.label} <ArrowUpRight size={16} /></a>
          )}
          {viewer?.mode === "builtin" && file.kind === "pdf" && sourceURL && onViewPdf && (
            <button type="button" onClick={() => onViewPdf(preview)}><FileText size={16} /> {viewer.label}</button>
          )}
          {viewer?.mode === "builtin" && file.kind === "csv" && sourceURL && onViewCsv && (
            <button type="button" onClick={() => onViewCsv(preview)}><Sheet size={16} /> {viewer.label}</button>
          )}
          {customActions.map(action => (
            <AttachmentAction key={`${action.id}-${JSON.stringify(config)}`} id={action.id} label={action.label}
              post={postInfo} attachment={file} context={context} />
          ))}
          {downloadMode === "keep" && !file.canDownload && att.url && (
            <a href={att.url} target="_blank" rel="noreferrer">Open{att.youtube && " on YouTube"} <ArrowUpRight size={16} /></a>
          )}
        </div>
      </div>
    </article>
  );
}
