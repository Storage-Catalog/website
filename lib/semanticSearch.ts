import { assetURL } from "@/lib/github";

type Index = "archive" | "dictionary";
export type SearchSource = Index | "catalog";
export type EmbeddingsEntryRaw = { identifier: string; embedding: string };
type Score = { identifier: string; score: number };

type PendingRequest = {
  resolve: (scores: Score[]) => void;
  reject: (reason: Error) => void;
};

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, PendingRequest>();
const indexes = new Map<Index, Promise<void>>();

function getWorker() {
  if (worker) return worker;
  const instance = new Worker(new URL("../workers/embeddingSearchWorker", import.meta.url));
  worker = instance;

  instance.addEventListener("message", ({ data }) => {
    const task = pending.get(data.requestId);
    if (!task) return;
    pending.delete(data.requestId);
    if (data.error) task.reject(new Error(data.error));
    else task.resolve(data.scores ?? []);
  });
  instance.addEventListener("error", () => {
    instance.terminate();
    worker = null;
    indexes.clear();
    pending.forEach(task => task.reject(new Error("Embedding worker error")));
    pending.clear();
  });
  return instance;
}

function send(message: Record<string, unknown>): Promise<Score[]> {
  const target = getWorker();
  const requestId = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(requestId, { resolve, reject });
    target.postMessage({ ...message, requestId });
  });
}

// The worker retains one tokenizer and model for all three search fields.
export function warmSearchModel() {
  void send({ type: "warm" }).catch(() => {
    // A failed preload can be retried by the first actual query.
  });
}

function sources(source: SearchSource): Index[] {
  return source === "catalog" ? ["archive", "dictionary"] : [source];
}

// Share each index across queries and client navigation from the homepage.
async function loadIndex(source: Index) {
  const existing = indexes.get(source);
  if (existing) return existing;
  const path = source === "archive" ? "embeddings.json" : "dictionary/embeddings.json";
  const loading = fetch(assetURL("", "", path)).then(async response => {
    if (!response.ok) throw new Error(`Failed to load embeddings: ${response.status}`);
    await send({ type: "setEmbeddings", source, entries: await response.json() });
  }).catch(error => {
    indexes.delete(source);
    throw error;
  });
  indexes.set(source, loading);
  return loading;
}

export async function ensureEmbeddingsLoaded(source: SearchSource) {
  const results = await Promise.allSettled(sources(source).map(loadIndex));
  // An unavailable dictionary shouldn't prevent matches in the design archive.
  const available = sources(source).filter((_, i) => results[i].status === "fulfilled");
  if (!available.length) throw new Error("No search index is available");
  return available;
}

export function getScores(sources: Index[], query: string) {
  return send({ type: "getScores", sources, query });
}
