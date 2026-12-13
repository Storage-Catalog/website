import type { ArchiveListItem } from "./archive";
import { assetURL } from "./github";
import previewIndex from "./generated/previews.json";

export type PreviewItem = {
  code: string;
  sourceUrl: string;
  localPath: string;
  width?: number;
  height?: number;
};

export type PreviewIndex = {
  generatedAt: string;
  items: PreviewItem[];
};

const previewIndexTyped: PreviewIndex = previewIndex as PreviewIndex;

const byCode = new Map(previewIndexTyped.items.map((item) => [item.code, item]));

export function getPreviewByCode(code: string) {
  return byCode.get(code);
}

/** Only reuse a build-time thumbnail if the live entry still points at that image. */
export function getPostPreview({ entry, channel }: ArchiveListItem) {
  if (!entry.mainImagePath) return null;
  const source = assetURL(channel.path, entry.path, entry.mainImagePath);
  const preview = getPreviewByCode(entry.codes[0]);
  return preview?.sourceUrl === source ? preview.localPath : source;
}
