# Infinite Tiling Photo Portfolio

A Vite + React + Tailwind portfolio with an infinite drifting image grid. Links
back to a home page. Photos are managed through a passphrase-gated
admin page backed by a small Vercel serverless API + Upstash Redis.

## Add / manage photos

### The hidden `/admin` page (primary)

Visit `/admin` on the site (it's unlinked — just type the URL) and enter your
passphrase. Add photos with a URL, title, and caption; reorder or delete them;
then click **Save to site**. Changes go to the backend and are live for everyone.

- **External hosting (recommended):** upload your image anywhere (your own CDN,
  S3, Cloudinary, imgur, etc.) and paste its direct image URL.
- **Local file:** drop the image into `public/photos/` and use `/photos/file.jpg`.

The grid repeats your photos to fill the screen, so even a few look full.

### Static fallback — `src/photos.ts`

If the backend is ever unavailable, the gallery falls back to the list in
[`src/photos.ts`](src/photos.ts). You can regenerate that file from the current
photos with the **Copy photos.ts** button on `/admin`.

## Backend setup (one time, in Vercel)

The app reads photos publicly from `/api/photos` and writes them only when a
request carries the correct passphrase. To enable it:

1. **Add Upstash Redis:** in the Vercel dashboard → your project → **Storage** →
   add **Upstash Redis** (Marketplace). This injects the connection env vars
   automatically (`KV_REST_API_URL` + `KV_REST_API_TOKEN`, or the `UPSTASH_*`
   equivalents — the API accepts either).
2. **Set the passphrase:** Project → **Settings → Environment Variables** → add
   `ADMIN_PASSWORD` = your chosen passphrase. ⚠️ Do **not** prefix it with
   `VITE_` — that would bundle it into the client. It must stay server-only.
3. **Optional AI Feature:** add a Google AI Studio key to auto-generate captions from time-to-time if you want. 
4. **Redeploy.**

How auth works: the passphrase is sent over HTTPS in an `Authorization: Bearer`
header and compared on the server (constant-time) against `ADMIN_PASSWORD`. It is
never stored in the browser or shipped in the JS bundle. `GET /api/photos` is
public (the gallery needs it); `PUT /api/photos`, `POST /api/verify` and
`POST /api/generate` require the passphrase.

## Where things live

```
index.html, src/main.tsx   the page: shows the gallery, or the admin page at /admin
src/
  types.ts                 what a photo is
  photos.ts                the fallback photos
  photoApi.ts              every call the site makes to its own backend
  gallery/                 the public site
    Gallery.tsx            start here: puts the header, grid, list and opened photo together
    header/                the name, the view button and the categories panel
    grid/                  the endless grid
      gridLayout.ts        which photo goes in which square
      usePanning.ts        dragging, scrolling and drifting
      useVisibleTiles.ts   which squares are drawn right now
    photo/                 an opened photo and its camera details
  admin/                   the admin page: Login first, then Editor
  styles/                  colours and fonts
api/                       the backend: one file per address, helpers start with _
```

To run it on your computer: `pnpm install`, then `pnpm dev`. The `api/` functions only
run on Vercel, so locally the gallery shows the fallback photos.

## Deployment Steps

1. Fork this repo.
2. In Vercel, **New Project → Import** the repo (Vercel auto-detects Vite and
   builds the `api/` functions).
3. Complete **Backend setup** above, then redeploy.

## Questions?

Please direct them to [Claude](https://claude.ai).
