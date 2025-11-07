import { NextRequest, NextResponse } from "next/server";
import { runTryOn } from "@/lib/fashn";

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

async function assertReachable(url: string, label: string) {
  if (url.startsWith("data:")) return null;
  try {
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      return `${label} URL returned ${res.status}`;
    }
    res.body?.cancel();
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : "network error";
    return `${label} URL could not be reached: ${message}`;
  }
}

export async function POST(req: NextRequest) {
  const { modelImageUrl, garmentImageUrl, options } = await req.json();
  const model = validateImageSource(modelImageUrl);
  const garment = validateImageSource(garmentImageUrl);
  if (!model || !garment) {
    return NextResponse.json(
      { error: "modelImageUrl and garmentImageUrl must be public URLs or base64 data." },
      { status: 400 },
    );
  }

  const reachabilityErrors = await Promise.all([
    assertReachable(model, "Model image"),
    assertReachable(garment, "Garment image"),
  ]);
  const firstError = reachabilityErrors.find(Boolean);
  if (firstError) {
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const { predictionId } = await runTryOn({ modelImageUrl: model, garmentImageUrl: garment, options });
  return NextResponse.json({ jobId: predictionId });
}
