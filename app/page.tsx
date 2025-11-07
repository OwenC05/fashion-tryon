"use client";

import { Button, Card, Input, Step } from "@/components/ui";
import { Toaster, toast } from "sonner";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import ImagePicker from "@/components/ImagePicker";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Page() {
  // Avatar state
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [faceUrl, setFaceUrl] = useState<string>(""); // optional direct URL paste
  const [creating, setCreating] = useState(false);

  // Try-on state
  const [garmentUrl, setGarmentUrl] = useState<string>("");
  const [jobId, setJobId] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("fitmimic.avatarUrl");
    if (saved) setAvatarUrl(saved);
  }, []);

  const { data: job } = useSWR(jobId ? `/api/jobs/${jobId}` : null, fetcher, {
    refreshInterval: jobId ? 1500 : 0,
  });

  const outputs: string[] = useMemo(() => {
    if (!job) return [];
    const arr = Array.isArray(job.output) ? job.output : (job.output?.images ?? []);
    return Array.isArray(arr) ? arr : [];
  }, [job]);

  async function onCreateAvatar() {
    try {
      const url = faceUrl || avatarUrl || "";
      if (!url) return toast.error("Add a selfie (upload or paste a URL)");
      setCreating(true);
      const r = await fetch("/api/avatars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: url, aspect_ratio: "2:3" }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Failed to create avatar");
      setAvatarUrl(j.avatarImageUrl);
      localStorage.setItem("fitmimic.avatarUrl", j.avatarImageUrl);
      toast.success("Avatar ready");
    } catch (e: any) {
      toast.error(e.message || "Avatar error");
    } finally {
      setCreating(false);
    }
  }

  async function onRunTryOn() {
    try {
      if (!avatarUrl) return toast.error("Create your avatar first");
      if (!garmentUrl) return toast.error("Add a garment image");
      const r = await fetch("/api/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelImageUrl: avatarUrl,
          garmentImageUrl: garmentUrl,
          options: { garment_photo_type: "auto", num_samples: 2, mode: "balanced" },
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Try-on failed to start");
      setJobId(j.jobId);
      toast.success("Trying on…");
    } catch (e: any) {
      toast.error(e.message || "Try-on error");
    }
  }

  function resetAvatar() {
    localStorage.removeItem("fitmimic.avatarUrl");
    setAvatarUrl(null);
    setFaceUrl("");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      <Toaster richColors />
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">FitMimic — Avatar + Try-On</h1>
      </header>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Step 1: Create avatar */}
        <Step n={1} title="Create your avatar">
          <div className="grid gap-4">
            <ImagePicker
              label="Upload a selfie"
              help="Frontal or 3/4 view, shoulders visible, good lighting."
              onPicked={(urls) => {
                if (urls.length > 0) {
                  setFaceUrl(urls[0]);
                  toast.success("Selfie uploaded");
                }
              }}
            />
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
              <Input
                placeholder="…or paste a selfie image URL"
                value={faceUrl}
                onChange={(e) => setFaceUrl(e.target.value)}
              />
              <Button onClick={onCreateAvatar} disabled={creating || !faceUrl}>
                {creating ? "Creating…" : "Create Avatar"}
              </Button>
            </div>
          </div>
        </Step>

        {/* Avatar preview */}
        <Card className="space-y-3">
          <div className="text-sm opacity-70">Your avatar</div>
          {avatarUrl ? (
            <>
              <img src={avatarUrl} alt="Avatar" className="rounded-xl w-full border border-white/10" />
              <div className="flex gap-3">
                <Button onClick={() => window.open(avatarUrl!, "_blank")}>Open</Button>
                <Button onClick={resetAvatar}>Reset avatar</Button>
              </div>
            </>
          ) : (
            <div className="text-sm opacity-70">No avatar yet.</div>
          )}
        </Card>
      </div>

      {/* Step 2: Try-on */}
      <Step n={2} title="Try a garment on your avatar">
        <div className="grid gap-4">
          <ImagePicker
            label="Upload a garment image"
            help="Flat-lay or on-model images both work."
            onPicked={(urls) => {
              if (urls.length > 0) {
                setGarmentUrl(urls[0]);
                toast.success("Garment uploaded");
              }
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            <Input
              placeholder="…or paste a garment image URL"
              value={garmentUrl}
              onChange={(e) => setGarmentUrl(e.target.value)}
            />
            <Button onClick={onRunTryOn} disabled={!avatarUrl || !garmentUrl}>
              Run Try-On
            </Button>
          </div>
          {jobId && (
            <div className="text-sm opacity-70">
              Job <span className="font-mono">{jobId}</span> — {job?.status ?? "…"}
            </div>
          )}
        </div>
      </Step>

      {/* Results */}
      {outputs.length > 0 && (
        <Step n={3} title="Results">
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {outputs.map((u, i) => (
              <figure key={i} className="rounded-xl border border-white/10 p-2 bg-white/5">
                <img src={u} alt={`Result ${i + 1}`} className="rounded-lg w-full" />
                <div className="flex gap-3 pt-2">
                  <a className="text-xs underline" href={u} target="_blank" rel="noreferrer">
                    Open
                  </a>
                  <a className="text-xs underline" href={u} download>
                    Download
                  </a>
                </div>
              </figure>
            ))}
          </div>
        </Step>
      )}

      <footer className="opacity-50 text-xs pt-8">
        Pro tip: for on-model garment photos, your API route can pass{" "}
        <code>garment_photo_type: &quot;model&quot;</code> for best results.
      </footer>
    </main>
  );
}
