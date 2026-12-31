# Shivani Technologies (`shivanitech.in`) — Complete Keyword SEO, SSR & Growth Plan

This guide covers the **Chennai Keyword-Based SEO Architecture**, **Server-Side HTML & Schema Rendering (`SpaController` + `SeoRenderService`)**, **Automatic Job Expiry & Sitemap Updates**, **Google Search Console**, **Google Tag Manager (`GTM-5S38R4J5`)**, **Competitor & Backlink Strategy**, and **Weekly Keyword Ranking Monitoring**.

---

## 1. Keyword Strategy & Dedicated SEO Landing Pages

Instead of targeting every search term on the homepage (which causes keyword cannibalization), each core Chennai search intent has a dedicated, canonical landing page with unique titles, descriptions, headings, salary benchmarks, eligibility info, live filtered openings, and `FAQPage` JSON-LD:

| Priority | Target Keyword | Canonical URL | Page Title |
| :--- | :--- | :--- | :--- |
| **Primary** | `Jobs in Chennai` | `/jobs-in-chennai` | `Jobs in Chennai – Latest IT & Fresher Jobs \| Shivani Technologies` |
| **High** | `IT Jobs in Chennai` | `/it-jobs-in-chennai` | `IT Jobs in Chennai – Software, Cloud & Tech Careers \| Shivani Technologies` |
| **High** | `Freshers Jobs in Chennai` | `/fresher-jobs-in-chennai` | `Freshers Jobs in Chennai – Entry-Level IT & Graduate Roles \| Shivani Technologies` |
| **High** | `Software Developer Jobs in Chennai` | `/software-developer-jobs-in-chennai` | `Software Developer Jobs in Chennai – Full Stack & Backend \| Shivani Technologies` |
| **Medium** | `React Developer Jobs in Chennai` | `/react-developer-jobs-in-chennai` | `React JS Developer Jobs in Chennai – Frontend Careers \| Shivani Technologies` |
| **Medium** | `Java Developer Jobs in Chennai` | `/java-developer-jobs-in-chennai` | `Java Developer Jobs in Chennai – Spring Boot & Backend \| Shivani Technologies` |
| **Medium** | `Work From Home Jobs in Chennai` | `/work-from-home-jobs-in-chennai` | `Work From Home Jobs in Chennai – Remote & Hybrid IT Roles \| Shivani Technologies` |

Legacy routes (`/jobs/chennai`, `/jobs/fresher`, `/jobs/software-developer`, `/jobs/java-developer`, `/jobs/category/remote`) and trailing-slash variants (`/.../`) automatically issue single-hop **HTTP `301` redirects** (`ApiNoCacheFilter.java`) to these canonical URLs.

---

## 2. React SEO Server-Side HTML Rendering & Dynamic Schema Architecture

### A. Server-Side HTML & `<head>` Rendering (`SpaController.java` + `SeoRenderService.java`)
- Spring Boot renders per-route `<title>`, `<meta name="description">`, `<meta name="keywords">`, `<link rel="canonical">`, `robots`, Open Graph / Twitter cards, Schema.org JSON-LD (`data-ssr-seo="true"`), and semantic `<main>` body HTML directly into the initial HTTP response before React mounts.
- When React mounts `<Seo />` (`frontend/src/components/Seo.jsx`), React cleans up `[data-ssr-seo="true"]` tags synchronously via `useLayoutEffect` so client-side navigation never produces duplicate metadata or duplicate JSON-LD tags.

### B. Dynamic `JobPosting` Schema & Automatic Job Expiry
- Every active job page (`/jobs/{id}-{slug}`) emits Google-compliant `JobPosting` JSON-LD (`SeoRenderService.java` + `seoSchemas.js`) with:
  - Actual employer name & logo (`hiringOrganization`)
  - Actual `jobLocation` (plus `TELECOMMUTE` for remote postings)
  - Parsed numeric `baseSalary` (`INR`, `YEAR`/`MONTH`, single or `minValue`/`maxValue`, omitted automatically if salary text has no numeric amount)
  - `datePosted` and `validThrough` (`expiresAt` date chosen by employer, defaulting to 45 days after posting)
- **Automatic SEO Updates & Expiry Hygiene**:
  - Publishing, updating, or deleting a job in `JobController.java` immediately reflects on `/jobs`, Chennai landing pages, SSR HTML, and `/sitemap.xml` (5-minute cache).
  - Expired or paused jobs automatically drop from `JobRepository.findActiveJobs()`, `SitemapService`, and `PublicController`, are marked inactive hourly by `JobLifecycleScheduler.java`, and return **HTTP `410 Gone`** with `noindex, nofollow` and no `JobPosting` JSON-LD.

---

## 3. Competitor Analysis & Backlink Roadmap

### Competitors vs `shivanitech.in`
- **National Portals (`Naukri.com`, `LinkedIn India`, `Indeed`, `Foundit`)**: High authority on broad national queries (`jobs India`), cluttered with sponsored listings.
- **Fresher Platforms (`Internshala`, `Freshersworld`)**: Popular with campus graduates; limited regional employer verification.
- **How We Win**: Hyper-local Villivakkam/Chennai focus (`EmploymentAgency` schema + 7 dedicated Chennai keyword pages), Google for Jobs `JobPosting` eligibility, integrated domain skill tests (`/test`), native Android app alerts (`shivani-app.apk`), and strict expiry hygiene.

### High-Authority Backlink Plan
1. **Google Business Profile & Local Citations**: Verify **Shivani Technologies** in Villivakkam, Chennai (`600049`) linking to `https://shivanitech.in/jobs-in-chennai` and keep identical NAP across Justdial, Sulekha, IndiaMART, Clutch, GoodFirms, and AmbitionBox.
2. **Chennai Engineering College Placement Cells**: Partner with Anna University affiliated colleges and local academies for fresher drives & practice skill tests (`/test` -> `/fresher-jobs-in-chennai`).
3. **Employer Careers Links**: Registered partner employers link their careers sections directly to their active job listings on `shivanitech.in`.
4. **Tech & App Directories**: Maintain active links on LinkedIn Company Page, GitHub (`PRAVINKUMAR-SP`), Crunchbase, and StartupIndia.

---

## 4. Google Search Console & Google Tag Manager (`GTM-5S38R4J5`)

- **Search Console**: Verification file [googlef152ae70b4d76ae9.html](file:///c:/Users/pravi/OneDrive/Desktop/Shivani-Tech/frontend/public/googlef152ae70b4d76ae9.html) is deployed. Verify domain property `shivanitech.in`, submit `https://shivanitech.in/sitemap.xml`, and inspect `/jobs-in-chennai`, `/react-developer-jobs-in-chennai`, and an active `/jobs/{id}-{slug}` page with Google's Rich Results Test.
- **Google Tag Manager (`GTM-5S38R4J5`)**: Installed in `frontend/index.html`; `frontend/src/utils/analytics.js` pushes `page_view`, `search_jobs`, `apply_job`, `download_app`, `start_skill_test`, `complete_skill_test`, and `submit_contact` events to `window.dataLayer`. Publish a GA4 Google Tag inside `GTM-5S38R4J5` triggered on **Initialization - All Pages** plus any Custom Event tags you want tracked.

---

## 5. Weekly Keyword Ranking Monitoring Routine

Every Monday (15 minutes):
1. Open **Google Search Console -> Performance -> Search Results**.
2. Track clicks, impressions, CTR, and average position specifically for:
   - `jobs in chennai` (`/jobs-in-chennai`)
   - `it jobs in chennai` (`/it-jobs-in-chennai`)
   - `freshers jobs in chennai` (`/fresher-jobs-in-chennai`)
   - `software developer jobs in chennai` (`/software-developer-jobs-in-chennai`)
   - `react developer jobs in chennai` (`/react-developer-jobs-in-chennai`)
   - `java developer jobs in chennai` (`/java-developer-jobs-in-chennai`)
   - `work from home jobs in chennai` (`/work-from-home-jobs-in-chennai`)
3. Check **Enhancements -> Job Postings** and **Indexing -> Pages** for any expired `410` or structured data warnings, and refine titles/FAQs on pages sitting between positions `#5` and `#15` to lift CTR.
