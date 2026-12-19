# Shivani Tech — React Native CLI User App

Mobile user application built with **React Native CLI (`0.89.1`)** connecting directly to the live **Shivani Technologies** backend (`https://shivanitech.in`) with the same design language, colors, and light/dark theme toggle.

## Scope
- **User Portals Included:**
  - **Public Discovery (Guest):** Home hero & category search, Featured Opportunities, Explore Jobs (`/api/jobs`), Hiring Companies (`/api/public/employers`), Services, Financial & Payroll, Contact Us (`/api/contact`), Skill Assessments.
  - **Job Seeker (`SEEKER`):** Greeting dashboard, live stats (`Applied`, `Shortlist`, `Matches`), Recommended jobs with search/role-type/salary filters, Job Details & Share, Apply & Bookmark, Track Applications & Employer Invites, Skill Assessments (6 tracks x 20 questions), Notifications, Full Profile & Resume/Photo upload (`/api/upload/resume`, `/api/upload/profile-pic`, `/api/users/profile`).
  - **Employer (`EMPLOYER`):** Dashboard stats (`Active Jobs`, `Applicants`, `Shortlisted`), My Listings management, Create/Edit Job, Applicants filter & status updates + Resume download, Company Logo & Profile editor.
- **No Admin Panel:** Admin accounts are intentionally blocked from mobile sign-in and directed to `https://shivanitech.in`.

## Folder Structure
- `src/config/api.ts` — Production API client (`https://shivanitech.in`)
- `src/theme/colors.ts` & `src/context/ThemeContext.tsx` — Light/Dark theme system persisted in AsyncStorage
- `src/context/AuthContext.tsx` — JWT auth session, role validation, and auto-expiry handling
- `src/context/ToastContext.tsx` — Global floating notifications
- `src/components/` — `AppHeader`, `JobCard`, `AuthModal`, `FormPrimitives`
- `src/screens/public/` — `HomeScreen`, `JobsScreen`, `JobDetailsScreen`, `CategoryJobsScreen`, `CompaniesScreen`, `ServicesScreen`, `FinancialScreen`, `ContactScreen`, `MoreHubScreen`
- `src/screens/seeker/` — `SeekerHomeScreen`, `SeekerApplicationsScreen`, `SeekerSavedScreen`, `SeekerProfileScreen`, `EditSeekerProfileScreen`, `NotificationsScreen`
- `src/screens/employer/` — `EmployerHomeScreen`, `EmployerListingsScreen`, `EmployerPostJobScreen`, `EmployerApplicantsScreen`, `EmployerProfileScreen`
- `src/screens/test/SkillTestScreen.tsx` & `src/data/assessments.ts` — Timed 20-question technical assessments

## Run & Test Commands

```bash
cd mobile-app
npm install

# Start Metro bundler
npm start

# Run on Android emulator / USB device
npm run android

# Verify TypeScript, ESLint, and Jest unit tests
npx tsc --noEmit
npm run lint
npm test
```
