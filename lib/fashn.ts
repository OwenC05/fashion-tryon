import type { RequestInit } from "node-fetch";

export type JobState = "pending" | "running" | "completed" | "failed";
export type FashnJob = {
  id: string;
  status: JobState;
  output?: { images?: string[] } | string[] | null;
  error?: { name?: string; message?: string } | string | null;
};

const API_KEY = process.env.FASHN_API_KEY!;
const API_BASE = process.env.FASHN_BASE_URL || "https://api.fashn.ai";
const HAS_KEY = Boolean(API_KEY);

function normalize(job: any): FashnJob {
  const rawStatus = (job?.status || job?.state || "").toString().toLowerCase();
  const statusMap: Record<string, JobState> = {
    starting: "pending",
    "in_queue": "pending",
    queued: "pending",
    pending: "pending",
    running: "running",
    processing: "running",
    succeeded: "completed",
    completed: "completed",
    failed: "failed",
    error: "failed",
    canceled: "failed",
    "time_out": "failed",
  };
  const status = statusMap[rawStatus] ?? "pending";
  const output = job?.output ?? job?.result ?? null;
  return {
    id: job?.id ?? job?.prediction_id ?? "",
    status,
    output,
    error: job?.error ?? null,
  };
}

// ---- Attempt official SDK, fall back to REST ----
type FetchRequestInit = RequestInit & globalThis.RequestInit;

let sdk: any = null;
try {
  // @ts-ignore
  const Mod = require("fashn").default || require("fashn");
  sdk = new Mod({ apiKey: API_KEY });
} catch {
  /* no-op; use REST */
}

async function rest<T>(path: string, init?: FetchRequestInit): Promise<T> {
  const config: FetchRequestInit = {
    ...init,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  };
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const res = await fetch(url, config as globalThis.RequestInit);
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`FASHN ${path} ${res.status}${detail ? ` — ${detail}` : ""}`);
  }
  return res.json() as Promise<T>;
}

export async function createAvatar(
  imageUrl: string,
  opts?: {
    prompt?: string;
    aspect_ratio?: "1:1" | "4:5" | "3:4" | "2:3" | "9:16";
  },
) {
  if (!HAS_KEY) throw new Error("FASHN_API_KEY missing");
  if (sdk?.predictions?.run) {
    const run = await sdk.predictions.run({
      model_name: "face-to-model",
      inputs: {
        face_image: imageUrl,
        output_format: "png",
        ...(opts?.prompt ? { prompt: opts.prompt } : {}),
        ...(opts?.aspect_ratio ? { aspect_ratio: opts.aspect_ratio } : {}),
      },
    });
    if (run.error) throw new Error(run.error);
    return { predictionId: run.id as string };
  }
  const run = await rest<{ id: string; error?: string | null }>("/v1/run", {
    method: "POST",
    body: JSON.stringify({
      model_name: "face-to-model",
      inputs: {
        face_image: imageUrl,
        output_format: "png",
        ...(opts?.prompt ? { prompt: opts.prompt } : {}),
        ...(opts?.aspect_ratio ? { aspect_ratio: opts.aspect_ratio } : {}),
      },
    }),
  });
  if (run.error) throw new Error(run.error);
  return { predictionId: run.id as string };
}

export async function runTryOn(args: {
  modelImageUrl: string;
  garmentImageUrl: string;
  options?: {
    category?: "auto" | "tops" | "bottoms" | "one-pieces";
    garment_photo_type?: "auto" | "flat-lay" | "model";
    mode?: "performance" | "balanced" | "quality";
    num_samples?: 1 | 2 | 3 | 4;
    segmentation_free?: boolean;
  };
}) {
  if (!HAS_KEY) throw new Error("FASHN_API_KEY missing");
  const inputs = {
    model_image: args.modelImageUrl,
    garment_image: args.garmentImageUrl,
    ...(args.options || {}),
  };
  if (sdk?.predictions?.run) {
    const run = await sdk.predictions.run({ model_name: "tryon-v1.6", inputs });
    if (run.error) throw new Error(run.error);
    return { predictionId: run.id as string };
  }
  const run = await rest<{ id: string; error?: string | null }>("/v1/run", {
    method: "POST",
    body: JSON.stringify({ model_name: "tryon-v1.6", inputs }),
  });
  if (run.error) throw new Error(run.error);
  return { predictionId: run.id as string };
}

export async function getJob(predictionId: string): Promise<FashnJob> {
  if (!HAS_KEY) throw new Error("FASHN_API_KEY missing");
  if (sdk?.predictions?.status) {
    const st = await sdk.predictions.status(predictionId);
    return normalize(st);
  }
  const st = await rest<any>(`/v1/status/${predictionId}`, { method: "GET" });
  return normalize(st);
}
