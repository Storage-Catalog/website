import type { ArchiveListItem } from "../archive";
import type { Attachment } from "../types";
import { attachmentURL } from "../github";
import { siteConfig } from "../siteConfig";
import { absoluteHttpUrl, CREA_VIEWER_KINDS, type AttachmentKind, type EmbedAttachment, type EmbedPost } from "./protocol";

function creaExtension(name: string) {
  return name.match(/\.(crea\.zip|litematic|schem|schematic|nbt|zip)$/i)?.[1].toLowerCase();
}

/** Classifies an attachment; the attachment card and the embed protocol both use this. */
export function attachmentKind(att: Attachment): AttachmentKind {
  const name = att.name || att.path || "";
  const contentType = att.contentType?.toLowerCase() || "";
  if (att.youtube) return "youtube";
  const extension = creaExtension(name);
  // A ZIP can hold both saved sessions and worlds. Keep both lists in the payload.
  if (att.creaSessions?.length || extension === "crea.zip") return "crea";
  if (att.litematic || extension === "litematic") return "litematic";
  if (att.schematic || extension === "schem" || extension === "schematic" || extension === "nbt") return "schematic";
  if (att.wdl || att.wdls?.length) return "wdl";
  // Crea can inspect unclassified ZIPs, but they aren't all world downloads.
  if (extension === "zip") return "zip";
  if (contentType.startsWith("video/") || /\.(mp4|webm|m3u8|mpd)$/i.test(name)) return "video";
  if (att.image || contentType.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name)) return "image";
  if (contentType.includes("pdf") || /\.pdf$/i.test(name)) return "pdf";
  if (contentType.includes("csv") || /\.(csv|tsv)$/i.test(name)) return "csv";
  return "other";
}

/** Use the same direct file URL as the parent API, including Git LFS downloads. */
export function creaViewerURL(file: EmbedAttachment): string | null {
  if (!file.downloadUrl || !CREA_VIEWER_KINDS.some(kind => kind === file.kind)) return null;
  const viewer = new URL("https://crea.llamamc.org/");
  viewer.searchParams.set("url", file.downloadUrl);
  // Crea infers the format from the URL, which can be a nameless download endpoint.
  const extension = creaExtension(file.name);
  if (extension && extension !== creaExtension(new URL(file.downloadUrl).pathname)) {
    viewer.searchParams.set("name", file.name);
  }
  return viewer.href;
}

export function embedPost(post: ArchiveListItem): EmbedPost {
  return { id: post.entry.id, code: post.entry.codes[0], title: post.entry.name, url: `${siteConfig.siteUrl}/archives/${encodeURIComponent(post.slug)}/` };
}
export function embedAttachment(att: Attachment, post: ArchiveListItem): EmbedAttachment {
  const url = absoluteHttpUrl(attachmentURL(post.channel.path, post.entry.path, att), siteConfig.siteUrl);
  return {
    id: att.id, kind: attachmentKind(att), name: att.name,
    downloadUrl: att.canDownload ? url : null, sourceUrl: att.url, canDownload: att.canDownload && !!url,
    contentType: att.contentType, sizeBytes: att.size, image: att.image,
    litematic: att.litematic, schematic: att.schematic, wdl: att.wdl, wdls: att.wdls, creaSessions: att.creaSessions,
  };
}
