# ARSH Hospital — Next.js

Next.js App Router project converted from the supplied HTML pages. The source HTML is kept in `arshhopital frtonendhtml waale/` for reference. Page markup, custom CSS, metadata and existing interactions are carried into the Next.js routes.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Pages

- `/` — Homepage
- `/blog` and `/blog-detail`
- `/doctors`
- `/news-media`
- `/book-appointment`
- `/facilities` and `/angiography`
- `/international-patients`
- `/patient-stories`
- `/specialities` and `/orthopedic-doctor-in-gaya-bihar`

Bootstrap 5.3.8, Bootstrap Icons and the source Google Fonts are included once in the root layout. The original page-specific CSS and JavaScript remain separated by page under `content/` and `public/page-scripts/`.

## Browser navigation cache

- Public API GET responses (home, sliders, specialities, facilities, doctors, blogs and patient stories) are kept in browser memory for the current document. Concurrent identical requests share one download; failures are not saved.
- Normal internal navigation reuses this data. Public page links, including speciality/facility menu destinations, are prefetched gradually after the page finishes loading. Hover, keyboard focus and touch prioritise the relevant page. Background warming pauses in hidden tabs and is skipped on Save-Data/2G connections.
- Next.js `experimental.staleTimes` keeps visited/prefetched page segments for up to one year, effectively the current browsing session. Browser memory eviction can still require another fetch. This is navigation acceleration, not an offline download of every image or video.
- A full browser reload, including Ctrl+F5, discards both in-memory caches. Server API fetches and API-backed page renders are uncached so the new document receives current upstream data in production too. An ordinary full reload also refreshes the data; browsers do not reliably expose a separate hard-refresh event to application code.
- Appointment availability, search and POST submissions always use the network.

Run the cache behaviour checks with `node --test tests/browser-api-cache.test.cjs`, then `npx tsc --noEmit --incremental false` and `npm run build`.
