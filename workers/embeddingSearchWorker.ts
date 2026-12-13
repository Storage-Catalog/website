import { env, AutoModel, AutoTokenizer, type Tensor } from "@huggingface/transformers";
import type { EmbeddingsEntryRaw } from "@/lib/semanticSearch";
import { siteConfig } from "@/lib/siteConfig";

const normalizePath = (value: string) => {
    if (!value) return "";
    const trimmed = value.trim();
    if (!trimmed || trimmed === "/") return "";
    const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return withLeading.endsWith("/") ? withLeading.slice(0, -1) : withLeading;
};

const basePath = normalizePath(siteConfig.basePath || "");
const resolvePublicPath = (path: string) => {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${self.location.origin}${basePath}${normalizedPath}`;
};

env.allowLocalModels = true;
env.localModelPath = resolvePublicPath("/models");
env.allowRemoteModels = false;
env.backends.onnx.device = 'wasm';
if (env.backends.onnx.wasm) {
    env.backends.onnx.wasm.wasmPaths = resolvePublicPath("/ort/");
}

const EMBEDDING_DIMENSION = 256;
const RESULT_TOPK = 20;
const MIN_SCORE = 0.25;
const STD_FACTOR = 1.5;

function loadModel() {
    return Promise.all([
        AutoTokenizer.from_pretrained('embeddings'),
        AutoModel.from_pretrained('embeddings', { dtype: 'q8' }),
    ]);
}

let loading: ReturnType<typeof loadModel> | null = null;
const embeddingsCache = new Map<string, { identifier: string; embedding: Int8Array }[]>();

function decodeVector(base64: string): Int8Array {
    const raw = atob(base64);
    if (raw.length !== EMBEDDING_DIMENSION) throw new Error("Invalid embedding size");
    return Int8Array.from(raw, c => c.charCodeAt(0));
}

function getModel() {
    return loading ??= loadModel().catch(error => {
        loading = null;
        throw error;
    });
}

async function getEmbedding(text: string): Promise<Int8Array> {
    const [tokenizer, model] = await getModel();
    const inputs = await tokenizer([text], { padding: true, truncation: true, max_length: 512 });
    const output = await model(inputs);
    const embedding = output.sentence_embedding as Tensor;
    // Use the archive's normalized 256-dimensional int8 representation.
    const data = embedding.data.slice(0, EMBEDDING_DIMENSION) as Float32Array;
    const norm = Math.hypot(...data);
    const step = 0.6 / 255;
    return Int8Array.from(data, value => {
        const scaled = Math.round((value / norm + 0.3) / step - 128);
        return Math.min(127, Math.max(-128, scaled));
    });
}

export function cosineSimilarity(vecA: Int8Array, vecB: Int8Array, length: number): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) {
        return 0;
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

function selectSemanticScores(scored: Array<{ identifier: string; score: number }>) {
    if (!scored.length) return [] as Array<{ identifier: string; score: number }>;
    const scores = scored.map((item) => item.score);
    const mean = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    const variance = scores.reduce((sum, s) => sum + (s - mean) ** 2, 0) / scores.length;
    const std = Math.sqrt(variance);
    const sortedScores = [...scores].sort((a, b) => a - b);
    const p90Index = Math.max(0, Math.floor(0.9 * (sortedScores.length - 1)));
    const p90 = sortedScores[p90Index];
    const threshold = Math.max(p90, mean + STD_FACTOR * std, MIN_SCORE);

    const ranked = scored.slice().sort((a, b) => b.score - a.score);
    let selected = ranked.filter((item) => item.score >= threshold);
    if (!selected.length) {
        selected = ranked.slice(0, RESULT_TOPK);
    } else if (selected.length > RESULT_TOPK) {
        selected = selected.slice(0, RESULT_TOPK);
    }
    return selected;
}

type Request = {
    requestId: number;
} & (
    | { type: "warm" }
    | { type: "setEmbeddings"; source: string; entries: EmbeddingsEntryRaw[] }
    | { type: "getScores"; sources: string[]; query: string }
);

addEventListener("message", async ({ data }: MessageEvent<Request>) => {
    const { requestId } = data;
    try {
        if (data.type === "warm") {
            await getModel();
            postMessage({ requestId });
            return;
        }
        if (data.type === "setEmbeddings") {
            embeddingsCache.set(data.source, data.entries.map(({ identifier, embedding }) => ({
                identifier, embedding: decodeVector(embedding),
            })));
            postMessage({ requestId });
            return;
        }

        // One inference for a query, separate thresholds for designs and terms.
        const query = await getEmbedding("Represent this sentence for searching relevant passages: " + data.query);
        const scores = data.sources.flatMap(source => {
            const entries = embeddingsCache.get(source);
            if (!entries) throw new Error(`Missing ${source} embeddings`);
            return selectSemanticScores(entries.map(({ identifier, embedding }) => ({
                identifier, score: cosineSimilarity(query, embedding, EMBEDDING_DIMENSION),
            })));
        });
        postMessage({ requestId, scores });
    } catch (error) {
        postMessage({ requestId, error: (error as Error).message });
    }
});
