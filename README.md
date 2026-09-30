# FitMimic

A virtual try-on prototype built with Next.js 14 and TypeScript. It integrates the third-party FASHN API through server-side routes and asynchronous job polling. Image generation is provided by FASHN, not an original model trained in this repository.

## How it works

- Upload images and submit avatar or try-on requests through the application.
- Server-side code submits prediction jobs to FASHN and retrieves their status.
- The interface polls job status using SWR and displays returned images.
- An avatar image URL is retained in browser local storage for reuse.

The active API client requires a FASHN key. There is no working no-key demo path in the inspected application flow; existing mock-related flags should not be treated as one.

## Local setup

```bash
npm install
```

Create `.env.local` in the repository root:

```dotenv
FASHN_API_KEY=replace_with_your_key
BLOB_READ_WRITE_TOKEN=replace_with_your_blob_token
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- `FASHN_API_KEY` is required for avatar creation, try-on submission, and status requests. Keep it server-side; do not commit credentials.
- `BLOB_READ_WRITE_TOKEN` enables public Vercel Blob uploads and is required by the upload implementation in production. For local development only, omit it to use `public/uploads` on disk.
- `NEXT_PUBLIC_SITE_URL` supplies the base URL for local-file upload URLs. Its default is `http://localhost:3000`. An external provider cannot retrieve images from your localhost; use provider-accessible image URLs or public Blob storage for live requests.
- `FASHN_BASE_URL` optionally overrides the REST API base; the code defaults to `https://api.fashn.ai`.

```bash
npm run dev
```

Open `http://localhost:3000`. Restart the development server after changing environment variables. Live calls require a configured provider account and may incur provider charges.

## Available checks

```bash
npm run lint
npm run typecheck
npm run build
```

These are the declared checks, not a report of passing results. No automated test script is declared in `package.json`. Live provider calls and deployment have not been verified as part of this documentation update.

## Limitations and deployment considerations

This is a prototype and is not production-hardened. Before a public deployment, review authentication, rate limits, user-supplied URL fetching, upload validation, and error handling. Define consent, retention, deletion, and access controls for uploaded photos and generated images. The Blob upload path uses public access, and development uploads are served from `public/uploads`; do not use sensitive photos while evaluating the prototype.

This description was checked against public commit `f3b4bf5adf223dea6ea82a3632a8c92b0518df32`. Provider compatibility and behaviour must be tested separately before relying on the integration.
