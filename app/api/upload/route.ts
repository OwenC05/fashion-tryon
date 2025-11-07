import { NextResponse } from "next/server";
import { put } from "@vercel/blob";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }

  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
  }
  if (file.size > 8 * 1024 * 1024) {
    return NextResponse.json({ error: "Max 8MB" }, { status: 413 });
  }

  try {
    const filename = buildFilename(file);
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (token) {
      const blob = await put(`uploads/${filename}`, buffer, {
        access: "public",
        contentType: file.type,
        token,
      });
      return NextResponse.json({ url: blob.url, kind: "blob" });
    }

    const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
    return NextResponse.json({ url: dataUri, kind: "data-uri" });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}

function buildFilename(file: File) {
  const fallback = file.type?.split("/")[1] || "png";
  const ext = (file.name?.split(".").pop() || fallback).toLowerCase();
  return `${crypto.randomUUID()}.${ext}`;
}
