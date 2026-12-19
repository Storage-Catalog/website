export type CreaViewerKind = "litematic" | "schematic" | "wdl" | "crea" | "zip";
export type ViewerKind = CreaViewerKind | "pdf" | "csv";
export type AttachmentKind = ViewerKind | "youtube" | "video" | "image" | "other";
export interface CatalogViewer {
  mode?: "builtin" | "parent" | "hidden";
  label?: string;
  /** Sent as CatalogAction.actionId in parent mode. */
  actionId?: string;
}
export interface CatalogEmbedConfig {
  actions?: Array<{ id: string; label: string; kinds: AttachmentKind[] }>;
  download?: Partial<Record<AttachmentKind, "keep" | "replace" | "hide">>;
  /** Shared defaults for litematic and schematic. Per-kind viewers take precedence. */
  viewSchematic?: Omit<CatalogViewer, "actionId">;
  viewers?: Partial<Record<ViewerKind, CatalogViewer>>;
  appearance?: { compact?: boolean; hideNavigation?: boolean; hideFooter?: boolean; theme?: "light" | "dark" | "system" };
  actionTimeoutMs?: number;
}
export type ResolvedCatalogEmbedConfig = {
  actions: NonNullable<CatalogEmbedConfig["actions"]>;
  download: Required<NonNullable<CatalogEmbedConfig["download"]>>;
  viewSchematic: Required<NonNullable<CatalogEmbedConfig["viewSchematic"]>>;
  viewers: Record<ViewerKind, Required<CatalogViewer>>;
  appearance: Required<NonNullable<CatalogEmbedConfig["appearance"]>>;
  actionTimeoutMs: number;
};
export interface CatalogFilters {
  q?: string;
  channels?: string[];
  authors?: string[];
  tags?: string[];
  excludeTags?: string[];
  tagMode?: "AND" | "OR";
  sort?: "newest" | "oldest" | "archived" | "archivedOldest" | "az";
}
export interface CatalogPost { id: string; code: string; title: string; url: string }
export interface WorldMetadata {
  path: string;
  levelName?: string;
  version?: string;
  error?: string;
}
export interface CreaSessionMetadata {
  /** Relative folder inside the ZIP, or "." for a stand-alone session. */
  path: string;
  containerVersion: number;
  inputVersion?: number;
  appVersion?: string;
  shape: "Light" | "Sparse" | "Full";
  timelines: number;
  maxTick: number;
  scriptFiles: number;
  schematics: number;
  tests?: {
    batches: number;
    fixtures: number;
    unfinishedBatches: number;
    results?: { passed: number; failed: number; errors: number; cancelled: number; incomplete: number };
  };
}
export interface CatalogAttachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  downloadUrl: string | null;
  sourceUrl: string;
  canDownload: boolean;
  contentType: string;
  sizeBytes?: number;
  image?: { width: number; height: number };
  litematic?: { version?: string; size?: string; error?: string };
  schematic?: { version?: string; size?: string; error?: string };
  wdl?: { version?: string; error?: string; optimized?: boolean };
  wdls?: WorldMetadata[];
  /** Saved sessions in this file, independent of any shared Test with Crea record. */
  creaSessions?: CreaSessionMetadata[];
}
interface Envelope { namespace: string; version: 1; sessionId: string }
export interface CatalogReady extends Envelope { type: "ready"; capabilities: string[] }
export interface CatalogConnected extends Envelope { type: "connected"; capabilities: string[] }
export interface CatalogPostChanged extends Envelope {
  type: "postChanged";
  post: CatalogPost | null;
  attachments: CatalogAttachment[];
  loading: boolean;
}
export interface CatalogAction extends Envelope {
  type: "action";
  requestId: string;
  actionId: string;
  post: CatalogPost;
  attachment: CatalogAttachment;
  context: { location: "post" | "comment"; commentId?: string };
}
export interface CatalogState {
  url: string;
  post: CatalogPost | null;
  attachments: CatalogAttachment[];
  loading: boolean;
  filters: Required<CatalogFilters>;
}
export class CatalogEmbedError extends Error { code: string; constructor(code: string, message: string) }
export interface CatalogEmbedClient {
  readonly ready: Promise<CatalogReady>;
  on(type: "connected", handler: (event: CatalogConnected) => void): () => void;
  on(type: "postChanged", handler: (event: CatalogPostChanged) => void): () => void;
  on(type: "action", handler: (event: CatalogAction) => void): () => void;
  on(type: "error", handler: (error: CatalogEmbedError) => void): () => void;
  configure(config: CatalogEmbedConfig): Promise<ResolvedCatalogEmbedConfig>;
  getState(): Promise<CatalogState>;
  openPost(selector: { id: string; code?: never } | { code: string; id?: never }): Promise<{ accepted: true; href: string }>;
  showArchive(filters?: CatalogFilters): Promise<{ accepted: true; href: string; filters: Required<CatalogFilters> }>;
  setFilters(filters: CatalogFilters): Promise<{ accepted: true; href: string; filters: Required<CatalogFilters> }>;
  reportAction(actionRequestId: string, status: "pending" | "success" | "failure", message?: string): Promise<null>;
  reconnect(): void;
  destroy(): void;
}
export function createCatalogEmbed(iframe: HTMLIFrameElement, options?: {
  origin?: string;
  /** Must match the site's embed namespace (siteConfig.embedNamespace). */
  namespace?: string;
  config?: CatalogEmbedConfig;
  timeoutMs?: number;
  connectTimeoutMs?: number;
}): CatalogEmbedClient;
