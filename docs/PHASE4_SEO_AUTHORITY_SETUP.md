# Phase 4 – Real-World SEO Authority, Off-Page CRM & Search Console Setup

This document summarizes the **Phase 4 architecture, MongoDB collections, APIs, React Admin Dashboard, Google Search Console setup, and verification steps** built for `shivanitech.in`.

---

## 1. Architecture Analysis

- **Strict Compliance**: No auto-generated backlinks, no automated outreach spam, no fake reviews, no incentivized feedback, and no fabricated traffic/clicks.
- **Open-Source Stack Only**: Built purely on existing Java 17 + Spring Boot 4 + MongoDB Atlas + JDK `HttpClient` / `java.security` + React 19 + Tailwind CSS + Lucide icons (`0` paid SEO SaaS dependencies).
- **Zero Impact on Existing Flows**: Existing Job Seeker, Employer, Job Posting, Application, Notification, and Android APK flows continue untouched, with role-based `ROLE_ADMIN` enforcement (`403 Forbidden`) protecting all `/api/admin/seo/**` endpoints.

---

## 2. Database Collections & Startup Index Migration

Registered automatically on boot inside `MongoDatabaseService.java`:

| Collection | Purpose | Indexes |
| :--- | :--- | :--- |
| `seo_prospects` | Outreach CRM for Chennai colleges, companies, communities & publications | `status`, `domain` |
| `seo_feedback_requests` | Genuine review request records & response drafts (`Draft` -> `Requested` -> `Received` -> `Responded`) | `status` |
| `seo_config` | Admin-verified Google Business Profile URL & Google Review URL (`_id = 1`) | Primary `_id` |
| `seo_research_articles` | Editorial CMS workflow (`DRAFT` -> `IN_REVIEW` -> `PUBLISHED`) for research & guides | `slug` (unique), `status` |

---

## 3. Backend API Endpoints

### Admin-Only (`/api/admin/seo/**` — requires `ROLE_ADMIN`)
- `GET /api/admin/seo/overview?days=28` — Combined authority KPIs, live hiring report metrics, and GSC status
- `GET / POST / PUT / DELETE /api/admin/seo/prospects` — Backlink Outreach CRM CRUD
- `POST /api/admin/seo/prospects/{id}/verify-link` — SSRF-protected live HTTP check inspecting target HTML for an anchor link to `shivanitech.in`
- `GET /api/admin/seo/prospects/export` — CSV export of prospects & backlink statuses
- `GET / PUT /api/admin/seo/config` — Configure verified Google Business Profile & Review URL (`https://`)
- `GET / POST / PUT / DELETE /api/admin/seo/feedback` — Genuine feedback tracker & reply drafts
- `POST /api/admin/seo/feedback/{id}/send-request` — Sends single non-incentivized review invitation email via `EmailService` (requires verified Google Review URL)
- `GET / PUT /api/admin/seo/articles` + `POST /api/admin/seo/articles/{slug}/review` + `POST /api/admin/seo/articles/{slug}/publish` — Editorial review/approval pipeline (requires documented methodology & cited sources)
- `GET /api/admin/seo/search-console?days=7|28|90` — Official Search Console API report with date comparisons

### Public Read-Only (`/api/public/seo/**`)
- `GET /api/public/seo/guides` — Lists `PUBLISHED` articles only
- `GET /api/public/seo/guides/{slug}` — Serves a `PUBLISHED` guide (`404` while still `DRAFT` or `IN_REVIEW`), including live MongoDB metrics for `chennai-it-hiring-report-2027`
- `GET /api/public/seo/hiring-report` — Live non-PII Chennai hiring telemetry (`activeJobsCount`, corridor counts, top skills, disclosed numeric salary range)

---

## 4. Google Search Console API Setup (Environment Variables)

Set these **server environment variables** in Render (or `.env`) — **never commit credentials into Git**:

1. In [Google Cloud Console](https://console.cloud.google.com/), enable **Google Search Console API** (`webmasters.readonly` scope).
2. Create a **Service Account** and download its JSON key.
3. In [Google Search Console](https://search.google.com/search-console), open **Settings -> Users and permissions -> Add user** and grant **Restricted** (or **Full**) permission to the Service Account `client_email` on your `shivanitech.in` property.
4. Set environment variables on Render:
   ```env
   GSC_SITE_URL=sc-domain:shivanitech.in
   GSC_SERVICE_ACCOUNT_JSON={...full service account json...}
   ```
   *(Alternatively set `GSC_SITE_URL`, `GSC_CLIENT_EMAIL`, and `GSC_PRIVATE_KEY` separately.)*

Until configured, the Admin Dashboard clearly displays **`Data Unavailable (UNAVAILABLE)`** with zero fabricated numbers. Once connected, zero-traffic periods are distinguished clearly from unavailable states (`status: "CONNECTED"`).

---

## 5. React Admin Dashboard (`SEO Authority`)

Open **Admin Dashboard -> SEO Authority** (`/admin-dashboard?tab=seo`) to access:
1. **Overview**: Referring domains, verified backlinks, follow-ups due, feedback stats, research status, and live hiring report preview.
2. **Search Console**: `7d / 28d / 90d` comparison deltas, Chennai target keyword highlights, top queries, and top landing pages.
3. **Backlink CRM**: Filter/search prospects, check live backlink HTML, update outreach statuses, and export CSV.
4. **Reviews**: Configure verified Google Review URL, send polite non-incentivized review requests, and draft replies.
5. **Research CMS**: Review methodology & live database stats for **`Chennai IT Hiring Report 2027`** (`/career-guides/chennai-it-hiring-report-2027`) and click **Approve & Publish** when ready to expose it publicly and include it in `sitemap.xml` and SSR HTML.
