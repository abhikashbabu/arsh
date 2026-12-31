# English / Hindi frontend integration

The Next.js frontend now shares one language preference across its header, mobile menu, pages and API requests. English is the default. The `arsh-language` cookie supports the first server render; local storage persists/synchronizes the choice across tabs. The provider updates the document language and refreshes server content without reloading the browser.

The EN / हिन्दी control is a fixed toggle on the right edge, below the header and above the side Book Appointment tab. It remains visible while scrolling on desktop and mobile. It is rendered once in the root layout, outside the header and mobile drawer. Placement and switching were checked at desktop and 390px mobile widths.

Local English/Hindi dictionaries cover navigation, static page copy, buttons, forms, validation, loading/empty states, footer and static metadata. Noto Sans Devanagari supports Hindi labels. API titles, descriptions, HTML, FAQs and SEO continue to use the backend response.

## Requests and caches

- `lib/public-api.ts` centralizes server public JSON GETs. `public/page-scripts/localized-api.js` centralizes browser JSON GETs, including legacy page scripts and the doctor-directory route.
- Existing query/search/filter/page parameters are retained and every JSON GET adds `lang=en` or `lang=hi`. Cookie-selected server requests and explicit API query parameters are supported.
- Server success/list fallbacks, browser header menus and the doctor directory use separate language keys. Browser GETs share cancellation state across Next bundles and legacy modules; switching languages aborts pending requests and rejects late responses.
- Doctor search retains an original English index from the English public APIs alongside localized display fields. English queries continue to work in Hindi. This is ordinary public-data fetching, not another translation service.
- `response.language` is read centrally. Partial/fallback content remains visible without a frontend availability notice. There are no automatic translation/error retry loops. Existing normal cache refresh intervals remain in place.
- An offline Hindi request can use the existing English published snapshot with explicit fallback metadata. Availability and POST submissions never use snapshot fallbacks.
- Media URLs and POST endpoints stay unchanged. No Google translation key or browser translation API was added.

## Form values

- Speciality concern selects display `concern_options[].label` and submit `concern_options[].value`.
- Career positions display `position` and retain `position_value`. An opening with an ID submits `job_id` and omits `position`.
- Career configuration `options` and `option_values` are paired by index.
- Blog/patient-story category filters retain `category_value` or stable department IDs.
- Visible option text can change language without changing input names, enum codes, IDs, slugs or option values. Legacy options without a value are pinned to their original text before display translation.
- POST success/error UI uses local dictionary messages. Validation failures preserve typed fields. Tests mock successful POSTs; no real application, appointment or enquiry was created during verification.

## Backend observations

Live Hindi GET checks returned HTTP 200. Most content feeds currently return:

```json
{"requested":"hi","content":"en","status":"fallback","reason":"not_configured"}
```

This occurred for Home, Specialities, speciality 24 concerns, Facilities, Doctors, Blogs, Patient Stories, News & Media, Careers and Popups. Their available English content is rendered while local UI is Hindi. Backend owners still need to verify deployment of the translation package, SQL and server-side Google configuration; the frontend cannot determine which configuration item is missing from this response alone.

Sliders and `news-media/photo-gallery` returned `status: complete`, `content: hi`, with zero pending segments. Partial, budget and service-error responses are covered with mocked tests because the live backend did not produce those states during this check.

Some upstream doctor photo requests timed out during local browser checks; the existing local image fallback remains available. The referenced `examples/localized-api.mjs` was not present in this checkout, so the shared GET helper was implemented in the existing request flow.

## Verification

- TypeScript check passed.
- 29 automated tests passed: localization/cancellation/cache isolation, original concern/job values, existing public fallbacks, directory behavior, popup rendering and mocked appointment POST normalization.
- 144 English/Hindi server page renders passed with every CMS request disconnected; shared chrome and 521 local image/icon backups were also checked.
- All 20 browser page scripts passed syntax checking.
- Browser checks covered language switching without reload or duplicate pages, persisted Hindi, navigation, English doctor search, 1300px header layout, 390px Hindi mobile menu and appointment/careers forms. Hindi empty-form validation displayed correctly without a POST. No horizontal overflow was found on the checked layouts.
- Production build passed. The installed Next.js command also emitted a dependency security-upgrade warning; dependency versions were left unchanged in this frontend localization change.

## Changed files


### Pages, layout and route handlers

- [app/[slug]/page.tsx](../app/[slug]/page.tsx)
- [app/api/ci4/[...path]/route.ts](../app/api/ci4/[...path]/route.ts)
- [app/api/doctors-directory/route.ts](../app/api/doctors-directory/route.ts)
- [app/blog/page.tsx](../app/blog/page.tsx)
- [app/careers/page.tsx](../app/careers/page.tsx)
- [app/doctors/page.tsx](../app/doctors/page.tsx)
- [app/facilities/page.tsx](../app/facilities/page.tsx)
- [app/layout.tsx](../app/layout.tsx)
- [app/news-media/page.tsx](../app/news-media/page.tsx)
- [app/page.tsx](../app/page.tsx)
- [app/patient-stories/page.tsx](../app/patient-stories/page.tsx)
- [app/search/page.tsx](../app/search/page.tsx)
- [app/specialities/page.tsx](../app/specialities/page.tsx)

### Shared components

- [components/ApiDetailPage.tsx](../components/ApiDetailPage.tsx)
- [components/BackToTop.tsx](../components/BackToTop.tsx)
- [components/CareerApplicationForm.tsx](../components/CareerApplicationForm.tsx)
- [components/DoctorProfile.tsx](../components/DoctorProfile.tsx)
- [components/InlinePatientStories.tsx](../components/InlinePatientStories.tsx)
- [components/LanguageProvider.tsx](../components/LanguageProvider.tsx)
- [components/MobileBottomBar.tsx](../components/MobileBottomBar.tsx)
- [components/PageBehavior.tsx](../components/PageBehavior.tsx)
- [components/SharedSiteHeader.tsx](../components/SharedSiteHeader.tsx)
- [components/SiteFooter.tsx](../components/SiteFooter.tsx)
- [components/SiteHeader.tsx](../components/SiteHeader.tsx)
- [components/SourcePage.tsx](../components/SourcePage.tsx)

### Language, API, cache and form helpers

- [lib/careers.ts](../lib/careers.ts)
- [lib/doctor-directory.ts](../lib/doctor-directory.ts)
- [lib/doctor-profile.ts](../lib/doctor-profile.ts)
- [lib/header-menu-cache.ts](../lib/header-menu-cache.ts)
- [lib/language.ts](../lib/language.ts)
- [lib/locales/en.json](../lib/locales/en.json)
- [lib/locales/hi.json](../lib/locales/hi.json)
- [lib/localize-react.tsx](../lib/localize-react.tsx)
- [lib/localized-metadata.ts](../lib/localized-metadata.ts)
- [lib/public-api-snapshot.ts](../lib/public-api-snapshot.ts)
- [lib/public-api.ts](../lib/public-api.ts)
- [lib/request-language.ts](../lib/request-language.ts)
- [lib/speciality-page.ts](../lib/speciality-page.ts)

### Browser page modules

- [public/page-scripts/blog-detail.js](../public/page-scripts/blog-detail.js)
- [public/page-scripts/blog.js](../public/page-scripts/blog.js)
- [public/page-scripts/book-appointment.js](../public/page-scripts/book-appointment.js)
- [public/page-scripts/contact.js](../public/page-scripts/contact.js)
- [public/page-scripts/doctor-directory.js](../public/page-scripts/doctor-directory.js)
- [public/page-scripts/doctors.js](../public/page-scripts/doctors.js)
- [public/page-scripts/home-v2.js](../public/page-scripts/home-v2.js)
- [public/page-scripts/information-page.js](../public/page-scripts/information-page.js)
- [public/page-scripts/localized-api.js](../public/page-scripts/localized-api.js)
- [public/page-scripts/news-media.js](../public/page-scripts/news-media.js)
- [public/page-scripts/orthopedic-doctor-in-gaya-bihar.js](../public/page-scripts/orthopedic-doctor-in-gaya-bihar.js)
- [public/page-scripts/patient-stories.js](../public/page-scripts/patient-stories.js)

### Verification

- [tests/appointment-request.test.mjs](../tests/appointment-request.test.mjs)
- [tests/localization.test.mjs](../tests/localization.test.mjs)
- [tests/offline-render-smoke.mjs](../tests/offline-render-smoke.mjs)
- [tests/public-api-fallback.test.mjs](../tests/public-api-fallback.test.mjs)

### Integration report

- [docs/localization.md](../docs/localization.md)
