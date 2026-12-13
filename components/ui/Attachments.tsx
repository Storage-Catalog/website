"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Box, Download, FileText, Play, Sheet, X } from "lucide-react";
import { getYouTubeEmbedURL } from "@/lib/utils/media";
import type { Attachment, Image as ArchiveImage } from "@/lib/types";
import type { ArchiveListItem } from "@/lib/archive";
import { SCHEMATIC_VIEWER_KINDS, type AttachmentContext, type EmbedConfig } from "@/lib/embed/protocol";
import { attachmentURL } from "@/lib/github";
import { embedAttachment, embedPost } from "@/lib/embed/attachments";
import { useEmbed } from "../embed/EmbedProvider";
import { AttachmentAction } from "../embed/AttachmentAction";
import { Modal } from "./Modal";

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
  const [schematicConfig, setSchematicConfig] = useState<EmbedConfig | null>(null);
  const file = embedAttachment(att, post);
  const postInfo = embedPost(post);
  const sourceURL = attachmentURL(post.channel.path, post.entry.path, att);
  const isSchematic = SCHEMATIC_VIEWER_KINDS.includes(file.kind);
  const schematicURL = isSchematic && sourceURL ? `https://llamamc.org/renderer?url=${encodeURIComponent(sourceURL)}` : null;
  const customActions = connected ? config.actions.filter(action => action.kinds.includes(file.kind)) : [];
  const downloadMode = connected ? config.download[file.kind] : "keep";
  const viewerMode = connected ? config.viewSchematic.mode : "builtin";
  const title = att.youtube?.title || att.name;
  const info = att.schematic ?? att.litematic;
  const version = info?.version ?? att.wdl?.version;
  const error = info?.error || att.wdl?.error;
  const extension = att.name.match(/\.([a-z0-9]{1,10})$/i)?.[1]?.toUpperCase();
  const kind = {
    litematic: "Litematic", schematic: "Schematic", wdl: "World download",
    youtube: "YouTube", video: "Video", pdf: "PDF", csv: extension || "CSV",
    image: extension || "Image", other: extension || att.contentType || "File",
  }[file.kind];
  const preview = { src: sourceURL, title, description: att.description };
  const isVideo = file.kind === "video" || file.kind === "youtube";

  return (
    <>
      <article className="file" data-kind={file.kind}>
        {isVideo && <Video att={att} title={title} url={sourceURL} />}
        {file.kind === "image" && onView && att.canDownload && (
          <button type="button" className="file-media grid-paper" aria-label={`View ${title}`}
            onClick={() => onView({ ...att, path: sourceURL })}>
            <Image src={sourceURL} alt={att.description || title} width={640} height={360} unoptimized />
          </button>
        )}
        <div className="file-content">
          <div className="file-meta">
            <strong>{kind}</strong>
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
            {downloadMode === "keep" && att.canDownload && (
              <a href={sourceURL} download><Download size={16} /> Download</a>
            )}
            {isSchematic && viewerMode === "parent" && (
              <AttachmentAction key={`view-${JSON.stringify(config)}`} id="view-schematic" label={config.viewSchematic.label}
                post={postInfo} attachment={file} context={context} />
            )}
            {isSchematic && viewerMode === "builtin" && (
              <button type="button" onClick={() => schematicURL && setSchematicConfig(config)} disabled={!schematicURL}>
                <Box size={16} /> {connected ? config.viewSchematic.label : "View schematic"}
              </button>
            )}
            {file.kind === "pdf" && sourceURL && onViewPdf && (
              <button type="button" onClick={() => onViewPdf(preview)}><FileText size={16} /> View PDF</button>
            )}
            {file.kind === "csv" && sourceURL && onViewCsv && (
              <button type="button" onClick={() => onViewCsv(preview)}><Sheet size={16} /> View spreadsheet</button>
            )}
            {customActions.map(action => (
              <AttachmentAction key={`${action.id}-${JSON.stringify(config)}`} id={action.id} label={action.label}
                post={postInfo} attachment={file} context={context} />
            ))}
            {downloadMode === "keep" && !att.canDownload && (
              <a href={att.url} target="_blank" rel="noreferrer">Open{att.youtube && " on YouTube"} <ArrowUpRight size={16} /></a>
            )}
          </div>
        </div>
      </article>
      {schematicConfig === config && schematicURL && viewerMode === "builtin" && (
        <Modal label="Schematic viewer" className="schematic-modal" onClose={() => setSchematicConfig(null)}>
          <button type="button" className="gallery-control gallery-close" aria-label="Close schematic"
            onClick={() => setSchematicConfig(null)}><X size={20} /></button>
          <iframe src={schematicURL} title={`${title} schematic`} allowFullScreen />
        </Modal>
      )}
    </>
  );
}
