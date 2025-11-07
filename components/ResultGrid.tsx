'use client';

import { useState } from 'react';
import { toast } from 'sonner';

interface ResultGridProps {
  images: string[];
}

export default function ResultGrid({ images }: ResultGridProps) {
  const [copying, setCopying] = useState<string | null>(null);

  const handleCopy = async (url: string) => {
    try {
      setCopying(url);
      await navigator.clipboard.writeText(url);
      toast.success('Image URL copied to clipboard');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to copy URL';
      toast.error(message);
    } finally {
      setCopying(null);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {images.map((image) => (
        <div key={image} className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Try-on result" className="h-full w-full object-cover" />
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <a
              href={image}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 rounded-lg bg-blue-500 px-3 py-2 text-center font-medium text-white transition hover:bg-blue-400"
            >
              Open image
            </a>
            <a
              href={image}
              download
              className="flex-1 rounded-lg border border-blue-500 px-3 py-2 text-center font-medium text-blue-300 transition hover:bg-blue-500/10"
            >
              Download
            </a>
            <button
              type="button"
              onClick={() => handleCopy(image)}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:border-blue-500"
            >
              {copying === image ? 'Copying...' : 'Copy URL'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
