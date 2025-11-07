"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import clsx from "clsx";
import { Button } from "./ui";

interface Props {
  label: string;
  help?: string;
  multiple?: boolean;
  onPicked: (urls: string[]) => void;
}

async function readJsonResponse<T = any>(response: Response): Promise<T> {
  const raw = await response.text();
  const hasBody = raw.trim().length > 0;
  if (!hasBody) {
    if (response.ok) {
      throw new Error("Upload endpoint returned an empty response.");
    }
    throw new Error(response.statusText || `Upload failed (${response.status})`);
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(raw);
  }
}

export default function ImagePicker({ label, help, multiple, onPicked }: Props) {
  const [uploading, setUploading] = useState(false);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    async (accepted: File[]) => {
      setError(null);
      if (!accepted.length) return;
      setUploading(true);
      try {
        const uploaded: string[] = [];
        for (const file of accepted) {
          const fd = new FormData();
          fd.append("file", file);
          const r = await fetch("/api/upload", { method: "POST", body: fd });
          const payload = await readJsonResponse<{ url?: string; error?: string }>(r);
          if (!r.ok) throw new Error(payload?.error || "Upload failed");
          if (!payload?.url) throw new Error("Upload response missing a file URL.");
          uploaded.push(payload.url);
        }
        setThumbs(uploaded);
        onPicked(uploaded);
      } catch (e: any) {
        setError(e.message || "Upload error");
      } finally {
        setUploading(false);
      }
    },
    [onPicked],
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    multiple: !!multiple,
    noClick: true,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp"] },
    maxSize: 8 * 1024 * 1024,
  });

  return (
    <div className="space-y-2">
      <div className="text-sm opacity-80">{label}</div>
      <div
        {...getRootProps()}
        className={clsx(
          "relative grid place-items-center rounded-xl border border-dashed border-white/15 bg-white/5 p-6 transition",
          isDragActive ? "border-white/40 bg-white/10" : "",
        )}
      >
        <input {...getInputProps()} />
        <div className="text-center space-y-2">
          <div className="text-xs opacity-70">
            Drag & drop images here {multiple ? "(you can add several)" : ""} — or
          </div>
          <Button type="button" onClick={open} disabled={uploading}>
            {uploading ? "Uploading…" : "Choose file"}
          </Button>
          {help && <div className="text-[11px] opacity-60 pt-2">{help}</div>}
        </div>
      </div>

      {error && <div className="text-xs text-red-300">{error}</div>}

      {thumbs.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {thumbs.map((u, i) => (
            <img key={i} src={u} alt="" className="h-24 w-full object-cover rounded-lg border border-white/10" />
          ))}
        </div>
      )}
    </div>
  );
}
