import { NextRequest, NextResponse } from "next/server";
import { createAvatar, getJob } from "@/lib/fashn";

function validateImageSource(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed;
  try {
    const url = new URL(trimmed);
    if (!["http:", "https:"].includes(url.protocol)) return "";
    return url.toString();
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  const { imageUrl, prompt, aspect_ratio } = await req.json();
  const normalized = validateImageSource(imageUrl);
  if (!normalized) {
    return NextResponse.json({ error: "Provide a publicly accessible image URL or base64 data URI." }, { status: 400 });
  }

  if (!normalized.startsWith("data:")) {
    try {
      const res = await fetch(normalized, { method: "GET" });
      if (!res.ok) {
        return NextResponse.json(
          { error: "Selfie URL is not reachable (received a non-200 response)." },
          { status: 400 },
        );
      }
      res.body?.cancel();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to reach image URL";
      return NextResponse.json({ error: `Failed to fetch selfie URL: ${message}` }, { status: 400 });
    }
  }

  const { predictionId } = await createAvatar(normalized, { prompt, aspect_ratio });
  const t0 = Date.now();

  while (Date.now() - t0 < 45_000) {
    await new Promise((r) => setTimeout(r, 1200));
    const st = await getJob(predictionId);
    if (st.status === "completed") {
      const arr = Array.isArray(st.output) ? st.output : (st.output?.images ?? []);
      return NextResponse.json({ avatarImageUrl: arr?.[0] ?? null, predictionId });
    }
    if (st.status === "failed") {
      const msg = typeof st.error === "string" ? st.error : st.error?.message || "Avatar failed";
      return NextResponse.json({ error: msg, predictionId }, { status: 500 });
    }
  }
  return NextResponse.json({ error: "Avatar timeout", predictionId }, { status: 504 });
}
