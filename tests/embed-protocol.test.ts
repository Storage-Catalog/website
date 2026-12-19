import assert from "node:assert/strict";
import test from "node:test";
import {
  absoluteHttpUrl, ATTACHMENT_KINDS, DEFAULT_EMBED_CONFIG, EMBED_CAPABILITIES, filtersSearch, parseConfig, parseFilters, VIEWER_KINDS,
} from "../lib/embed/protocol";
import { creaViewerURL, embedAttachment } from "../lib/embed/attachments";
import type { CatalogAttachment, CatalogEmbedConfig, CreaSessionMetadata, ResolvedCatalogEmbedConfig } from "../public/embed-api";
import { extractFiltersFromSearch } from "../lib/filtering";
import type { ArchiveListItem } from "../lib/archive";
import { AttachmentSource, AuthorType, type Attachment } from "../lib/types";

test("configuration replacements reset omitted fields without mutating defaults", () => {
  const config = parseConfig({ appearance: { theme: "dark", hideNavigation: true } });
  assert.equal(config.appearance.theme, "dark");
  assert.deepEqual(parseConfig({}), DEFAULT_EMBED_CONFIG);
  assert.equal(DEFAULT_EMBED_CONFIG.appearance.theme, "system");
});

test("replacement downloads require a matching registered action", () => {
  assert.throws(() => parseConfig({ download: { wdl: "replace" } }), /requires a matching action/);
  assert.equal(parseConfig({ actions: [{ id: "import", label: "Import", kinds: ["wdl"] }], download: { wdl: "replace" } }).download.wdl, "replace");
});

test("untrusted configuration rejects scripts, invalid types, ambiguous IDs and oversized lists", () => {
  for (const config of [
    { html: "<button>" }, { appearance: { hideFooter: "true" } }, { actionTimeoutMs: 0 },
    { actions: [{ id: "view-schematic", label: "Reserved", kinds: ["litematic"] }] },
    { actions: [{ id: "import", label: "Import", kinds: ["rar"] }] },
    { actions: Array.from({ length: 13 }, (_, i) => ({ id: String(i), label: "Import", kinds: ["wdl"] })) },
    { actions: [{ id: "same", label: "A", kinds: ["wdl"] }, { id: "same", label: "B", kinds: ["wdl"] }] },
  ]) assert.throws(() => parseConfig(config));
});

test("viewer overrides take precedence over shared schematic settings and keep downloads independent", () => {
  const config: CatalogEmbedConfig = {
    viewSchematic: { mode: "parent", label: "Preview" },
    viewers: {
      schematic: { label: "Place build", actionId: "place-component" },
      wdl: { mode: "parent", label: "Choose area" },
      crea: { mode: "hidden" },
      zip: { mode: "parent", actionId: "scan", label: "Inspect ZIP" },
      pdf: { mode: "parent" },
    },
    download: { wdl: "hide" },
  };
  const resolved: ResolvedCatalogEmbedConfig = parseConfig(config);
  assert.ok(EMBED_CAPABILITIES.includes("viewers"));
  assert.deepEqual(resolved.viewers.litematic, { mode: "parent", label: "Preview", actionId: "view-schematic" });
  assert.deepEqual(resolved.viewers.schematic, { mode: "parent", label: "Place build", actionId: "place-component" });
  assert.deepEqual(resolved.viewers.wdl, { mode: "parent", label: "Choose area", actionId: "view-wdl" });
  assert.equal(resolved.download.wdl, "hide");
  assert.equal(resolved.download.crea, "keep");
  assert.equal(resolved.viewers.crea.mode, "hidden");
  assert.equal(resolved.viewers.zip.actionId, "scan");
  assert.equal(resolved.viewers.pdf.mode, "parent");
  assert.equal(resolved.viewers.csv.mode, "builtin");
  assert.deepEqual(parseConfig(resolved), resolved);
  for (const kind of VIEWER_KINDS) assert.equal(parseConfig({}).viewers[kind].mode, "builtin");
});

test("viewer overrides reject invalid kinds, executable options and ambiguous parent events", () => {
  for (const viewers of [
    null, [], { other: {} }, { wdl: "hidden" }, { crea: { mode: "replace" } },
    { pdf: { label: " " } }, { litematic: { label: "x".repeat(81) } },
    { csv: { url: "https://example.org/" } }, { schematic: { actionId: "not an id" } },
    { wdl: { mode: "parent", actionId: "view-schematic" } },
    { crea: { mode: "parent", actionId: "import" } },
  ]) {
    assert.throws(() => parseConfig({
      actions: [{ id: "import", label: "Import", kinds: ["crea"] }], viewers,
    }), { code: "INVALID_ARGUMENT" });
  }
});

test("filter commands round-trip through the existing website URL parser", () => {
  const filters = parseFilters({ q: "hopper & storage", tags: ["Recommended"], excludeTags: ["Broken"], channels: ["US"], authors: ["A B"], tagMode: "OR", sort: "archivedOldest" });
  const parsed = extractFiltersFromSearch(new URLSearchParams(filtersSearch(filters)), ["archivedOldest"]);
  assert.equal(parsed.q, filters.q);
  assert.equal(parsed.tagState.Recommended, 1);
  assert.equal(parsed.tagState.Broken, -1);
  assert.deepEqual(parsed.selectedChannels, ["US"]);
  assert.deepEqual(parsed.selectedAuthors, ["A B"]);
  assert.equal(parsed.sortKey, "archivedOldest");
  assert.equal(parsed.tagMode, "OR");
});

test("filter inputs reject invalid enums and unbounded values", () => {
  for (const value of [{ q: 42 }, { tags: [null] }, { authors: ["comma,name"] }, { sort: "random" }, { query: "misspelling" }, { channels: Array(101).fill("US") }]) assert.throws(() => parseFilters(value));
  assert.equal(filtersSearch(parseFilters({})), "");
});

test("only HTTP(S) file URLs can be exposed as downloadable", () => {
  assert.equal(absoluteHttpUrl("javascript:alert(1)", "https://catalog.example"), null);
  assert.equal(absoluteHttpUrl("file:///tmp/a", "https://catalog.example"), null);
  assert.equal(absoluteHttpUrl("/files/a.litematic", "https://catalog.example"), "https://catalog.example/files/a.litematic");
});

const post = { channel: { path: "Tech" }, entry: { path: "US001" } } as ArchiveListItem;
const attachment: Attachment = {
  id: "a", name: "world.zip", url: "https://source.example/world", description: "", timestamp: 0,
  source: AttachmentSource.DirectUpload, author: { type: AuthorType.Unknown, username: "Author" },
  canDownload: true, contentType: "application/zip", path: "attachments/world.zip", size: 123,
};

test("file payloads resolve explicit, LFS and raw URLs consistently", () => {
  assert.match(embedAttachment(attachment, post).downloadUrl!, /^https:\/\/media\.githubusercontent\.com\/.*Tech\/US001\/attachments\/world\.zip$/);
  assert.match(embedAttachment({ ...attachment, name: "test.litematic", path: "attachments/test.litematic" }, post).downloadUrl!, /^https:\/\/raw\.githubusercontent\.com\//);
  assert.equal(embedAttachment({ ...attachment, path: undefined, downloadUrl: "https://files.example/file?x=1&y=2" }, post).downloadUrl, "https://files.example/file?x=1&y=2");
  assert.equal(embedAttachment({ ...attachment, canDownload: false }, post).downloadUrl, null);
  assert.equal(embedAttachment({ ...attachment, downloadUrl: "javascript:bad" }, post).canDownload, false);
});

test("ZIPs, worlds and Crea sessions are distinct, including when world metadata overlaps", () => {
  assert.equal(embedAttachment(attachment, post).kind, "zip");
  const file = embedAttachment({ ...attachment, wdl: { version: "1.21", error: "Unknown region format" } }, post);
  assert.equal(file.kind, "wdl");
  assert.equal(file.wdl?.error, "Unknown region format");
  assert.equal(file.sizeBytes, 123);
  const wdls = [{ path: "Folder/World", version: "1.21", levelName: "Storage" }];
  const multi: CatalogAttachment = embedAttachment({ ...attachment, wdls }, post);
  assert.equal(multi.kind, "wdl");
  assert.deepEqual(multi.wdls, wdls);
  assert.equal(embedAttachment({ ...attachment, wdls: [] }, post).kind, "zip");
  assert.equal(embedAttachment({ ...attachment, name: "a.CrEa.ZIP", wdl: {}, wdls }, post).kind, "crea");
  assert.equal(embedAttachment({ ...attachment, name: "a.crea.zip.bak" }, post).kind, "other");
});

test("mixed uploads retain per-session saved tests and world metadata without flattening either list", () => {
  const root: CreaSessionMetadata = {
    path: ".", containerVersion: 3, shape: "Light", timelines: 1, maxTick: 0, scriptFiles: 0, schematics: 0,
  };
  const single = embedAttachment({ ...attachment, creaSessions: [root] }, post);
  assert.equal(single.kind, "crea");
  assert.deepEqual(single.creaSessions, [root]);
  const sessions: CreaSessionMetadata[] = [
    {
      ...root, path: "first", shape: "Full", inputVersion: 1, appVersion: "0.0.2", timelines: 2,
      maxTick: 4800, scriptFiles: 1, schematics: 2,
      tests: {
        batches: 3, fixtures: 7, unfinishedBatches: 1,
        results: { passed: 3, failed: 1, errors: 1, cancelled: 1, incomplete: 1 },
      },
    },
    { ...root, path: "second", shape: "Sparse", tests: { batches: 0, fixtures: 0, unfinishedBatches: 0 } },
  ];
  const wdls = [{ path: "world", levelName: "Testing", version: "1.21" }];
  const wdl = { optimized: true, version: "1.21" };
  const mixed: CatalogAttachment = embedAttachment({ ...attachment, wdl, wdls, creaSessions: sessions }, post);
  assert.equal(mixed.kind, "crea");
  assert.deepEqual(mixed.creaSessions, sessions);
  assert.deepEqual(mixed.wdl, wdl);
  assert.deepEqual(mixed.wdls, wdls);
  assert.equal(new URL(creaViewerURL(mixed)!).searchParams.get("url"), mixed.downloadUrl);
  assert.equal(embedAttachment({ ...attachment, wdls, creaSessions: [] }, post).kind, "wdl");
  assert.equal(embedAttachment({ ...attachment, creaSessions: [] }, post).kind, "zip");
});

test("image metadata identifies extensionless image attachments", () => {
  const image = { width: 930, height: 522 };
  const file: CatalogAttachment = embedAttachment({
    ...attachment, name: "preview", path: "attachments/preview", contentType: "unknown", image,
  }, post);
  assert.equal(file.kind, "image");
  assert.deepEqual(file.image, image);
  assert.equal(creaViewerURL(file), null);
});

test("Crea links round-trip the direct raw or Git LFS download for every supported format", () => {
  for (const [name, kind] of [
    ["Build.litematic", "litematic"], ["Build.SCHEM", "schematic"], ["Build.schematic", "schematic"],
    ["Build.nbt", "schematic"], ["World.zip", "wdl"], ["Pack.ZIP", "zip"], ["Session.CREA.zip", "crea"],
  ]) {
    const file = embedAttachment({
      ...attachment, name, path: `attachments/雪 #1 ?& ${name}`, wdl: kind === "wdl" ? { version: "1.21" } : undefined,
    }, post);
    assert.equal(file.kind, kind);
    const url = new URL(creaViewerURL(file)!);
    assert.equal(url.origin + url.pathname, "https://crea.llamamc.org/");
    assert.deepEqual([...url.searchParams], [["url", file.downloadUrl]]);
    const direct = new URL(file.downloadUrl!);
    assert.equal(direct.hostname, /\.zip$/i.test(name) ? "media.githubusercontent.com" : "raw.githubusercontent.com");
    assert.equal(decodeURIComponent(direct.pathname.split("/").at(-1)!), `雪 #1 ?& ${name}`);
    assert.equal(direct.search + direct.hash, "");
  }
});

test("Crea gets a filename hint for opaque URLs and no link for inaccessible or unsupported files", () => {
  const name = "My + first.crea.zip";
  const downloadUrl = "https://files.example/download?id=42&name=a%20b+test#part";
  const file = embedAttachment({ ...attachment, name, downloadUrl }, post);
  const params = new URL(creaViewerURL(file)!).searchParams;
  assert.deepEqual([...params], [["url", downloadUrl], ["name", name]]);
  for (const overrides of [
    { canDownload: false }, { downloadUrl: "javascript:bad" }, { path: undefined, url: "" },
    { downloadUrl: "https://user:pass@files.example/test.zip" },
    { name: "notes.pdf" }, { name: "other.csv" }, { name: "session.rar" }, { name: "picture.png" },
  ]) assert.equal(creaViewerURL(embedAttachment({ ...attachment, ...overrides }, post)), null);
});

test("every attachment kind can be targeted by actions and download policies", () => {
  for (const kind of ATTACHMENT_KINDS) {
    const config = parseConfig({ actions: [{ id: "import", label: "Import", kinds: [kind] }], download: { [kind]: "replace" } });
    assert.equal(config.download[kind], "replace");
    assert.deepEqual(config.actions[0].kinds, [kind]);
  }
  assert.throws(() => parseConfig({ download: { rar: "hide" } }));
});

test("attachments are classified by metadata, extension and content type", () => {
  const kindOf = (overrides: Partial<Attachment>) => embedAttachment({ ...attachment, ...overrides }, post).kind;
  assert.equal(kindOf({ name: "a.litematic", contentType: "" }), "litematic");
  assert.equal(kindOf({ name: "a.schem", contentType: "" }), "schematic");
  assert.equal(kindOf({ name: "a.nbt", contentType: "" }), "schematic");
  assert.equal(kindOf({ name: "a.mp4", contentType: "" }), "video");
  assert.equal(kindOf({ name: "a.png", contentType: "" }), "image");
  assert.equal(kindOf({ name: "a", contentType: "application/pdf" }), "pdf");
  assert.equal(kindOf({ name: "a.tsv", contentType: "" }), "csv");
  assert.equal(kindOf({ name: "watch", contentType: "", youtube: { title: "t", author_name: "a", author_url: "", thumbnail_url: "", thumbnail_width: 1, thumbnail_height: 1, width: 1, height: 1 } }), "youtube");
  const schematic = embedAttachment({ ...attachment, name: "a.schem", schematic: { version: "1.21" } }, post);
  assert.equal(schematic.schematic?.version, "1.21");
});
