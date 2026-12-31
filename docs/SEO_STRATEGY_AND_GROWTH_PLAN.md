# Shivani Technologies (`shivanitech.in`) — Complete SEO Strategy & Growth Plan

This guide covers the **4-pillar SEO implementation** across `shivanitech.in`, along with activation steps for **Google Search Console** and **Google Analytics 4 (GA4)**, a **Keyword & Competitor Analysis**, and an actionable **Backlink & Off-Page Authority Roadmap**.

---

## 1. Keyword & Search Intent Analysis

Target clusters map directly to crawlable landing pages implemented in the router (`frontend/src/App.jsx`, `frontend/src/pages/JobCategory.jsx`) and XML sitemap (`SitemapService.java`):

| Cluster | Primary & Long-Tail Target Keywords | Search Intent | Mapped URL |
| :--- | :--- | :--- | :--- |
| **Brand & Android App** | `Shivani Technologies`, `Shivani Tech jobs`, `Shivani Tech APK`, `Shivani Technologies Chennai` | Navigational / Transactional | `/`, `/contact`, `/shivani-app.apk` |
| **Chennai Local Tech Jobs** | `IT jobs in Chennai`, `software developer jobs Chennai`, `Chennai tech openings`, `freshers job in Chennai` | Commercial / Job Search | `/jobs/chennai` |
| **Freshers & Campus Hiring** | `fresher IT jobs India`, `entry level developer jobs`, `off campus drive freshers`, `IT internships India` | High-volume Job Search | `/jobs/fresher`, `/jobs/category/internship` |
| **Role & Stack Verticals** | `Java developer jobs`, `Spring Boot jobs India`, `React developer openings`, `MERN stack jobs` | Role-specific Job Search | `/jobs/java-developer`, `/jobs/software-developer` |
| **Work Mode & Company Tier** | `remote software jobs India`, `work from home tech jobs`, `MNC IT jobs`, `engineering jobs India` | Filtered Discovery | `/jobs/category/remote`, `/jobs/category/mnc`, `/jobs/category/engineering` |
| **Data, HR & Management** | `data science jobs`, `business analytics openings`, `HR recruiter jobs`, `project management jobs` | Domain Discovery | `/jobs/category/data-science`, `/jobs/category/analytics`, `/jobs/category/hr`, `/jobs/category/project-mgmt` |
| **Verified Assessments** | `online coding skill assessment`, `Java skill test`, `React assessment for job seekers` | Interactive Tool / Engagement | `/test` |
| **B2B Services & Solutions** | `enterprise IT solutions Chennai`, `software consulting Shivani Technologies`, `financial technology advisory` | B2B Lead Generation | `/services`, `/financial`, `/contact` |

---

## 2. Competitor Analysis & Differentiation Matrix

### Key Competitors
1. **Tier-1 National Portals (`Naukri.com`, `LinkedIn India`, `Indeed`, `Foundit`)**: Dominate generic national terms (`software jobs India`) with massive domain authority (DR 85+), thousands of paid job slots, and long-standing employer profiles.
2. **Fresher & Early-Career Portals (`Internshala`, `Freshersworld`, `Naukri Campus`)**: Strong with college graduates, internships, and entry-level technical tests.
3. **Regional Chennai Consultancies & Placement Agencies**: Rank for geo-modified queries (`IT placement Chennai`, `Java jobs Villivakkam / Ambattur / Tidel Park`) but often have slow, outdated websites lacking structured `JobPosting` schema or a native mobile app.

### How `shivanitech.in` Wins Rankings & Conversions
- **Hyper-Local Chennai + Villivakkam Authority**: Pairing `EmploymentAgency` local business schema (`seoSchemas.js`) + `/jobs/chennai` + Google Business Profile lets Shivani Technologies capture regional searches where generic portals feel impersonal or cluttered with expired listings.
- **Google for Jobs (`JobPosting` Schema) Parity**: Every active job detail route (`/jobs/:id/:slug`) emits structured `JobPosting` + `BreadcrumbList` JSON-LD so listings can qualify for Google Jobs rich cards without paying aggregator fees.
- **Verified Skill Tests (`/test`) + Android App (`shivani-app.apk`)**: Competitors rarely offer built-in Domain Skill Assessments paired with an installable Android app featuring real-time application status push alerts (`SoftwareApplication` schema).
- **Speed & Clean UX**: WebP assets (`/logo.webp`, `/team-collaboration.webp`, `/icons/*.webp`), chunk-split bundles (`vite.config.js`), and immutable static asset caching (`WebConfig.java`) give fast Core Web Vitals on mobile connections.

### Quick Competitor Gap Actions (Ongoing)
- Audit top 10 organic results monthly for `IT jobs in Chennai`, `fresher software developer jobs Chennai`, and `Java developer jobs Chennai`.
- Keep all active job titles clear, role-specific, and free of spam symbols so `JobPosting` structured data stays eligible in Search Console.
- Remove or mark filled roles quickly so users and Googlebot do not hit stale postings.

---

## 3. Backlink & Off-Page Authority Strategy

Focus on **quality, local relevance, and real candidate/employer ecosystems** rather than automated link schemes:

1. **Google Business Profile (Local Anchor Link & Citations)**
   - Claim and verify the **Shivani Technologies** Google Business Profile centered on **Villivakkam, Chennai, Tamil Nadu**.
   - Link the profile's primary website button to `https://shivanitech.in/` and appointment/contact link to `https://shivanitech.in/contact`.
   - Maintain identical NAP (Name, Address, Phone) across **Justdial, Sulekha, IndiaMART, Clutch, GoodFirms, and AmbitionBox**.
2. **Tamil Nadu College & Training Institute Placement Partnerships**
   - Partner with engineering colleges and coding academies in Chennai (e.g., Anna University affiliated colleges, Tiruvallur/Chennai placement cells) to host curated campus drives or free practice assessments on `https://shivanitech.in/test`.
   - Placement cells routinely publish partner recruiter links (`Placement Partners` pages -> `https://shivanitech.in/jobs/fresher`).
3. **Employer "Hiring on Shivani Tech" Partner Badges & Careers Links**
   - Encourage registered hiring companies (especially Chennai startups and MSMEs listed on `/companies`) to link their company website Careers page directly to their active openings on `shivanitech.in`.
4. **Startup, Software & App Directories**
   - Submit brand profiles linking cleanly back to `https://shivanitech.in` across **LinkedIn Company Page, GitHub Organization (`PRAVINKUMAR-SP`), Crunchbase, Product Hunt / BetaList (mobile app launch), F6S, and YourStory / StartupIndia**.
5. **Android App Distribution (`shivani-app.apk` & Play Store Readiness)**
   - Once ready for Google Play, link Play Store listing <-> `https://shivanitech.in` (`SoftwareApplication` schema). Meanwhile, ensure only trusted official social channels share `https://shivanitech.in` rather than third-party APK scraper mirrors.
6. **Freshers Hiring Guides & Original Content Assets**
   - Publish original resources (e.g., Chennai Fresher Salary Benchmarks, Java/React Interview Preparation Checklist paired with `/test`) to earn organic shares and blog/forum citations.

---

## 4. Google Search Console Activation Checklist

Site verification file is already live at `frontend/public/googlef152ae70b4d76ae9.html` (`https://shivanitech.in/googlef152ae70b4d76ae9.html`).

1. Open [Google Search Console](https://search.google.com/search-console) and add **Domain** property `shivanitech.in` (recommended — covers `https://`, `http://`, and `www.` 301 redirects) or **URL prefix** `https://shivanitech.in/`.
2. Confirm verification succeeds via the existing HTML file (`googlef152ae70b4d76ae9.html`) or DNS TXT record.
3. Go to **Indexing -> Sitemaps** and submit:
   - `https://shivanitech.in/sitemap.xml`
4. Use **URL Inspection** to test live indexing and rich results for:
   - `https://shivanitech.in/`
   - `https://shivanitech.in/jobs`
   - `https://shivanitech.in/jobs/chennai`
   - Any active job URL `/jobs/{id}/{slug}` (confirm `JobPosting` + `BreadcrumbList` are detected with 0 errors).
5. Monitor **Enhancements -> Job Postings**, **Core Web Vitals (Mobile)**, and **Pages -> Why pages aren't indexed** (confirm private dashboards `/seeker`, `/employer`, `/admin`, `/mobile-auth`, `/reset-password` remain excluded via `noindex` / `robots.txt` cleanly without Soft 404 warnings).

---

## 5. Google Tag Manager (`GTM-5S38R4J5`) & GA4 Custom Events

Google Tag Manager (`GTM-5S38R4J5`) is installed directly in `frontend/index.html`, and `frontend/src/utils/analytics.js` pushes SPA route views and conversion events directly into `window.dataLayer` (while still supporting an optional direct `G-...` GA4 Measurement ID via `VITE_GA_MEASUREMENT_ID`).

### Connecting GA4 Inside Google Tag Manager (`GTM-5S38R4J5`)
1. Open [Google Tag Manager](https://tagmanager.google.com/) -> container **`GTM-5S38R4J5`**.
2. Create a **Google Tag** (or GA4 Event Tag) with your GA4 Measurement ID (`G-XXXXXXXXXX`) triggering on **Initialization - All Pages**.
3. Create **Custom Event** triggers in GTM for any conversion events below you want to track separately, and submit/publish the GTM workspace.
4. *(Optional standalone GA4 fallback)* If you ever want direct `gtag.js` loading without GTM, set `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX` in Render environment variables or `<meta name="ga-measurement-id">` in `frontend/index.html`.

### Tracked Key Events (Mark as Key Events in GA4 Admin -> Events)
| Event Name | Trigger Location | Parameters |
| :--- | :--- | :--- |
| `page_view` | `App.jsx` (`ScrollAndTrack`) | `page_path`, `page_title`, `page_location` |
| `search_jobs` | `LandingPage.jsx` hero search submit | `search_term`, `location` |
| `apply_job` | `JobsPage.jsx`, `JobDetails.jsx` | `job_id`, `job_title`, `company` |
| `download_app` | `Header.jsx`, `LandingPage.jsx` | `source` (`header` / `hero_cta`) |
| `start_skill_test` | `TestPage.jsx` (`startTest`) | `category` |
| `complete_skill_test` | `TestPage.jsx` (`handleNextQuestion`) | `category`, `score`, `total_questions` |
| `submit_contact` | `ContactPage.jsx` (`handleSubmit`) | `subject` |
