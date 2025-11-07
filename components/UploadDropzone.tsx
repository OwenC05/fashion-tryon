'use client';

import { useCallback, useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import { readJsonResponse } from '@/lib/readJsonResponse';
import Spinner from './Spinner';

interface UploadDropzoneProps {
  onUploaded: (urls: string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  acceptedFilesDescription?: string;
  existingUrls?: string[];
}

type UploadItem = {
  name: string;
  url: string;
};

export default function UploadDropzone({
  onUploaded,
  multiple = true,
  disabled = false,
  acceptedFilesDescription = 'PNG, JPG, or WEBP up to 8MB',
  existingUrls = []
}: UploadDropzoneProps) {
  const [items, setItems] = useState<UploadItem[]>(existingUrls.map((url, index) => ({
    name: `Image ${index + 1}`,
    url
  })));
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    setItems(existingUrls.map((url, index) => ({ name: `Image ${index + 1}`, url })));
  }, [existingUrls]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (!acceptedFiles.length) {
        return;
      }

      setIsUploading(true);
      const uploaded: UploadItem[] = [];

      for (const file of acceptedFiles) {
        const body = new FormData();
        body.append('file', file);

        try {
          const response = await fetch('/api/upload', {
            method: 'POST',
            body
          });
          const payload = await readJsonResponse<{ url?: string; error?: string }>(response);
          if (!response.ok) {
            throw new Error(payload?.error || 'Upload failed');
          }
          if (!payload?.url) {
            throw new Error('Upload response missing a file URL.');
          }
          uploaded.push({ name: file.name, url: payload.url });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to upload file';
          toast.error(message);
        }
      }

      if (uploaded.length) {
        const newItems = multiple ? [...items, ...uploaded] : [uploaded[uploaded.length - 1]];
        setItems(newItems);
        onUploaded(newItems.map((item) => item.url));
        const count = multiple ? uploaded.length : 1;
        toast.success(`${count} file${count > 1 ? 's' : ''} uploaded`);
      }

      setIsUploading(false);
    },
    [items, multiple, onUploaded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple,
    disabled: disabled || isUploading,
    accept: {
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/webp': ['.webp']
    },
    maxFiles: multiple ? undefined : 1
  });

  return (
    <div className="space-y-3">
      <div
        {...getRootProps({
          className: `flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
            isDragActive ? 'border-blue-400 bg-slate-900' : 'border-slate-700 bg-slate-900/40'
          } ${disabled ? 'opacity-50' : 'hover:border-blue-400 hover:bg-slate-900'}`
        })}
      >
        <input {...getInputProps()} />
        <p className="font-medium">Drag and drop images here, or click to browse</p>
        <p className="text-sm text-slate-400">{acceptedFilesDescription}</p>
        {isUploading && (
          <div className="mt-3 flex items-center gap-2 text-sm text-blue-300">
            <Spinner className="h-4 w-4" /> Uploading...
          </div>
        )}
      </div>

      {items.length > 0 && (
        <ul className="grid gap-2 text-sm text-slate-300">
          {items.map((item) => (
            <li
              key={item.url}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2"
            >
              <span className="truncate" title={item.name}>
                {item.name}
              </span>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-300 hover:text-blue-200"
              >
                View
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
