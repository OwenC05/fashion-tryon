import { uploadFile } from "@/lib/storage";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const { url } = await uploadFile(formData);
    return NextResponse.json({ url });
  } catch (error) {
    console.error("Upload error:", error);
    const message = error instanceof Error ? error.message : "Failed to upload file";
    const clientError = /No file provided|Only JPEG|Images must be|file is required|Unsupported file type|Max 8MB|8 MB or smaller/i.test(
      message,
    );
    const status = clientError ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
