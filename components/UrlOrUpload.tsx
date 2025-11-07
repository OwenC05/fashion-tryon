'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import UploadDropzone from './UploadDropzone';

interface UrlOrUploadProps {
  label: string;
  description?: string;
  multiple?: boolean;
  value: string[];
  onChange: (urls: string[]) => void;
  disabled?: boolean;
}

export default function UrlOrUpload({
  label,
  description,
  multiple = true,
  value,
  onChange,
  disabled = false
}: UrlOrUploadProps) {
  const [urlInput, setUrlInput] = useState('');

  const urls = useMemo(() => value, [value]);

  const handleAddUrl = () => {
    if (!urlInput.trim()) {
      return;
    }

    const rawUrls = multiple ? urlInput.split(/[\n,\s]+/).filter(Boolean) : [urlInput.trim()];
    const validUrls: string[] = [];

    for (const candidate of rawUrls) {
      try {
        const normalized = new URL(candidate).toString();
        validUrls.push(normalized);
      } catch (error) {
        toast.error(`Invalid URL: ${candidate}`);
        return;
      }
    }

    const merged = multiple ? Array.from(new Set([...urls, ...validUrls])) : validUrls.slice(0, 1);
    onChange(merged);
    setUrlInput('');
    toast.success(`${validUrls.length} URL${validUrls.length > 1 ? 's' : ''} added`);
  };

  const handleRemove = (target: string) => {
    onChange(urls.filter((url) => url !== target));
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-200">{label}</label>
          {description && <span className="text-xs text-slate-400">{description}</span>}
        </div>
        <div className="mt-2 flex flex-col gap-2 md:flex-row">
          <input
            type="text"
            value={urlInput}
            onChange={(event) => setUrlInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder={multiple ? 'Paste one or more URLs (separated by space or newline)' : 'Paste image URL'}
            className="flex-1 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            disabled={disabled}
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-400 disabled:opacity-40"
            disabled={disabled || !urlInput.trim()}
          >
            Add URL
          </button>
        </div>
      </div>

      <UploadDropzone
        multiple={multiple}
        onUploaded={onChange}
        disabled={disabled}
        existingUrls={urls}
      />

      {urls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {urls.map((url) => (
            <span
              key={url}
              className="group flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-200"
            >
              <span className="max-w-[12rem] truncate" title={url}>
                {url}
              </span>
              <button
                type="button"
                onClick={() => handleRemove(url)}
                className="text-slate-400 transition group-hover:text-rose-300"
                aria-label={`Remove ${url}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
