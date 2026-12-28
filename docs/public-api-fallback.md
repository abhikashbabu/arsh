Public page data uses this order:

1. The live public CMS API, through the existing Next.js data cache.
2. The latest successful response available in the running server process.
3. The published API snapshot in `content/api-snapshot/public-data.json`.

Snapshots contain public content only: Home, sliders, departments, facilities, doctor profiles, blogs, patient stories, news and careers configuration. Public GET requests from the browser use the same fallback through `/api/ci4/`. Search and listing filters/pagination also work with saved records.

A valid empty result stays empty. A live 400/401/403/404/410 response is authoritative and does not bring back older records. In the current server process, a record known to have been removed also stays removed during a subsequent outage. Missing sections are not filled with unrelated demo content.

Images and icons from the captured API have local backups under `public/api-fallback-media/`. Offline JSON uses those paths. If a live image request fails, the shared image error handler uses its matching backup. Videos continue to stream from their original source; this snapshot does not copy video files.

Appointment availability and all POST requests remain live. A fallback never fabricates a booking confirmation, saved enquiry, job application or available time slot.

Refresh the baseline deliberately after reviewing new published CMS content:

```powershell
node scripts/capture-api-snapshot.mjs
```

The script validates public list pagination and captures detail/concern endpoints. It honors API rate limits, compresses raster image backups to WebP and preserves SVG icons. If an image download is interrupted, completed files remain available and the media stage can resume:

```powershell
node scripts/capture-api-snapshot.mjs --media-only
```

Review and commit the resulting JSON and media files with the site changes. The deployed application reads these files; it does not write to the deployed filesystem. Runtime successful-response caching is per process and is replaced by fresh API data when available.

Verification:

```powershell
node --test tests/public-api-fallback.test.mjs tests/doctor-directory.test.mjs
node tests/offline-render-smoke.mjs
```

The render smoke check invokes the real server page components with all CMS fetches failing. Client effects and CSS-module class names are stubbed in that Node-only check; interactive layout checks use the existing browser preview separately.
