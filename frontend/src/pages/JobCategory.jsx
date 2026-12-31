import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft, MapPin, Briefcase, IndianRupee, GraduationCap,
  CheckCircle2, Sparkles, Award, FileCheck2, ArrowRight, Train, BookOpen, ShieldCheck
} from 'lucide-react';
import Seo from '../components/Seo';
import JobCard from '../components/JobCard';
import { JobGridSkeleton } from '../components/PageLoader';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { subscribeLiveSync } from '../utils/liveSync';
import { buildBreadcrumbSchema, buildFaqSchema, buildJobListSchema } from '../utils/seoSchemas';
import {
  CHENNAI_SEO_PAGES,
  LOCATION_SEO_PAGES,
  ALL_CHENNAI_SEO_PAGES,
  ADDITIONAL_CATEGORY_PAGES,
  matchesSeoCategory,
  getSkillsForSeoSlug,
  getSalaryTiersForSeoSlug,
} from '../data/seoLandingPages';
import { CAREER_GUIDES } from '../data/careerGuides';

export default function JobCategory({ onLoginClick, presetSlug }) {
  const { category } = useParams();
  const { pathname } = useLocation();
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const rawSlug = (
    presetSlug ||
    category ||
    normalizedPath.replace(/^\/jobs\/(?:category\/)?/, '').replace(/^\//, '') ||
    'jobs-in-chennai'
  ).toLowerCase();

  const displayCategory = rawSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const chennaiConfig = ALL_CHENNAI_SEO_PAGES[rawSlug];
  const extraConfig = ADDITIONAL_CATEGORY_PAGES[rawSlug];

  const config = chennaiConfig || extraConfig || {
    slug: rawSlug,
    title: `${displayCategory} Jobs | Shivani Technologies`,
    heading: `${displayCategory} Jobs`,
    description: `Discover verified ${displayCategory} vacancies and career opportunities on Shivani Technologies.`,
    introText: `Browse verified job openings matching ${displayCategory}.`,
  };

  const canonicalPath = config.slug ? `/${config.slug.replace(/^\//, '')}` : normalizedPath;
  const { user } = useAuth();

  const [matchedJobs, setMatchedJobs] = useState([]);
  const [recentFallbackJobs, setRecentFallbackJobs] = useState([]);
  const [appliedJobStatuses, setAppliedJobStatuses] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const syncCategoryData = async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const isSeeker = Boolean(user && (user.role === 'SEEKER' || user.role === 'ADMIN'));
        const [jobsRes, appsRes] = await Promise.all([
          axios.get('/api/jobs'),
          isSeeker ? axios.get('/api/applications/seeker').catch(() => ({ data: [] })) : Promise.resolve({ data: [] })
        ]);
        const allJobs = Array.isArray(jobsRes.data) ? jobsRes.data : [];
        const filtered = allJobs.filter((job) => matchesSeoCategory(job, rawSlug));

        setMatchedJobs(filtered);
        if (filtered.length === 0) {
          const chennaiWide = allJobs.filter((job) =>
            String(job.location || '').toLowerCase().includes('chennai')
          );
          setRecentFallbackJobs((chennaiWide.length > 0 ? chennaiWide : allJobs).slice(0, 6));
        } else {
          setRecentFallbackJobs([]);
        }

        if (isSeeker) {
          const map = {};
          (appsRes.data || []).forEach((app) => {
            if (app.job?.id) map[app.job.id] = app.status || 'PENDING';
          });
          setAppliedJobStatuses(map);
        } else {
          setAppliedJobStatuses({});
        }
      } catch (e) {
        if (!silent) console.error('Failed to load category jobs', e);
      } finally {
        if (!silent) setLoading(false);
      }
    };
    syncCategoryData(false);
    return subscribeLiveSync(() => syncCategoryData(true), { intervalMs: 25000, minGapMs: 1200 });
  }, [user, rawSlug]);

  const handleApply = async (jobId) => {
    if (!user) {
      if (onLoginClick) onLoginClick();
      else toast.info('Please sign in to apply for jobs');
      return;
    }
    if (user.role !== 'SEEKER' && user.role !== 'ADMIN') {
      toast.warning('Only Job Seekers can apply for jobs');
      return;
    }
    try {
      await axios.post(`/api/applications/${jobId}`);
      setAppliedJobStatuses((prev) => ({ ...prev, [jobId]: 'PENDING' }));
      toast.success('Application submitted successfully!');
    } catch (err) {
      const msg = typeof err?.response?.data === 'string'
        ? err.response.data
        : err?.response?.data?.message || 'Failed to apply for this job';
      toast.error(msg);
    }
  };

  const schemas = [
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Jobs', path: '/jobs' },
      { name: config.heading, path: canonicalPath },
    ]),
    buildJobListSchema(matchedJobs, config.heading, canonicalPath),
  ];
  if (chennaiConfig?.faqs?.length) {
    schemas.push(buildFaqSchema(chennaiConfig.faqs));
  }

  const siblingRolePages = Object.values(CHENNAI_SEO_PAGES).filter((p) => p.slug !== rawSlug);
  const siblingLocationPages = Object.values(LOCATION_SEO_PAGES).filter((p) => p.slug !== rawSlug);
  const topSkills = getSkillsForSeoSlug(rawSlug);
  const salaryTiers = getSalaryTiersForSeoSlug(rawSlug);

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] min-h-[calc(100vh-80px)] py-8 sm:py-10 pb-16 px-4 transition-colors duration-300">
      <Seo
        title={config.title}
        description={config.description}
        keywords={config.keywords}
        path={canonicalPath}
        jsonLd={schemas}
      />

      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <Link to="/" className="hover:text-blue-600 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/jobs" className="hover:text-blue-600 transition-colors">Jobs</Link>
            <span>/</span>
            <span className="text-slate-800 dark:text-slate-200 font-medium truncate max-w-[220px]">
              {chennaiConfig?.shortLabel || config.heading}
            </span>
          </nav>

          <Link to="/jobs" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> View all openings
          </Link>
        </div>

        {/* Hero Section */}
        <section className="text-center max-w-4xl mx-auto space-y-3 sm:space-y-4 mb-8 sm:mb-10">
          {chennaiConfig?.priorityLabel && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200/70 dark:border-blue-800/50 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              {chennaiConfig.priorityLabel}
            </span>
          )}
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
            {config.heading}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-lg max-w-3xl mx-auto leading-relaxed">
            {config.introText}
          </p>
          {chennaiConfig && (
            <div className="space-y-2 pt-2">
              <div className="flex flex-wrap justify-center gap-2">
                {chennaiConfig.chennaiHubs.map((hub) => (
                  <span
                    key={hub}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  >
                    <MapPin className="w-3 h-3 text-blue-500" /> {hub}
                  </span>
                ))}
              </div>
              {chennaiConfig.transitNote && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Train className="w-3.5 h-3.5 text-blue-500" /> {chennaiConfig.transitNote}
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-3 pt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Employers
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Zero Candidate Fees
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active Closing Dates
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Latest Verified Jobs Section */}
        <section className="mb-10 sm:mb-12">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Latest Verified Openings ({matchedJobs.length})
            </h2>
            <div className="flex items-center gap-4">
              <Link to="/career-guides" className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" /> Prep Guides
              </Link>
              <Link to="/test" className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
                Take Skill Assessment <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {loading ? (
            <JobGridSkeleton count={6} />
          ) : matchedJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
              {matchedJobs.map((job) => (
                <JobCard
                  key={job.id}
                  {...job}
                  logo={job.employer?.profilePicUrl}
                  applied={Object.prototype.hasOwnProperty.call(appliedJobStatuses, job.id)}
                  appStatus={appliedJobStatuses[job.id]}
                  onApply={handleApply}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center py-10 px-4 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
                <p className="text-slate-600 dark:text-slate-300 font-medium mb-4">
                  No active openings specifically mention this narrow corridor or role keyword right now. Employers update vacancies daily, and verified Chennai/India roles are shown below.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/jobs" className="btn-primary py-2.5 px-6 text-sm font-semibold inline-flex">
                    Explore All Verified Jobs
                  </Link>
                  <Link to="/jobs-in-chennai" className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400">
                    All Jobs in Chennai
                  </Link>
                </div>
              </div>

              {recentFallbackJobs.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                    Verified Openings Across Chennai &amp; India
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
                    {recentFallbackJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        {...job}
                        logo={job.employer?.profilePicUrl}
                        applied={Object.prototype.hasOwnProperty.call(appliedJobStatuses, job.id)}
                        appStatus={appliedJobStatuses[job.id]}
                        onApply={handleApply}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Rich SEO Details */}
        {chennaiConfig && (
          <div className="space-y-8 sm:space-y-10">
            <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-5">
                Salary Benchmarks, Experience &amp; Eligibility
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1.5">
                    <IndianRupee className="w-4 h-4" /> Typical Salary Range
                  </div>
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{chennaiConfig.salaryRange}</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1.5">
                    <Briefcase className="w-4 h-4" /> Experience Fit
                  </div>
                  <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100">{chennaiConfig.experienceLevels}</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-1.5">
                    <GraduationCap className="w-4 h-4" /> Eligibility Overview
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{chennaiConfig.eligibility}</p>
                </div>
              </div>
              <div className="space-y-2.5">
                {chennaiConfig.highlights.map((point) => (
                  <div key={point} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              {/* Core In-Demand Tech Stacks */}
              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  Core Skills Chennai Employers Filter For
                </h3>
                <div className="flex flex-wrap gap-2">
                  {topSkills.map((skill) => (
                    <Link
                      key={skill}
                      to={`/jobs?q=${encodeURIComponent(skill.split(/[/(]/)[0].trim())}`}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 border border-blue-200/60 dark:border-blue-800/50 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                    >
                      {skill}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Semantic Experience & Salary Table (matches SSR table) */}
              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700 overflow-x-auto">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  Chennai Compensation &amp; Corridor Breakdown
                </h3>
                <table className="w-full text-left text-xs sm:text-sm border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 uppercase text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">Experience Level</th>
                      <th className="px-4 py-2.5">Typical Package</th>
                      <th className="px-4 py-2.5">Key Hiring Hubs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {salaryTiers.map((row) => (
                      <tr key={row.level}>
                        <td className="px-4 py-2.5 font-semibold text-slate-800 dark:text-slate-100">{row.level}</td>
                        <td className="px-4 py-2.5 font-bold text-emerald-600 dark:text-emerald-400">{row.packageRange}</td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{row.hubs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Simple 3-Step Application Process */}
            <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-5">
                Easy Application Process
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                  <FileCheck2 className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-2" />
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">1. Build Free Profile</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    Register as a job seeker in under two minutes and upload your updated PDF resume.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                  <Award className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-2" />
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">2. Verify Domain Skills</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    Complete a 20-question test on Java, React, Python, or Frontend to boost visibility.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-2" />
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">3. Apply &amp; Track Stages</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    Apply directly and track Resume Viewed, Contact Viewed, and Shortlisted updates live.
                  </p>
                </div>
              </div>
            </section>

            {/* FAQs matching FAQPage JSON-LD */}
            <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-5">
                Frequently Asked Questions
              </h2>
              <div className="space-y-4">
                {chennaiConfig.faqs.map((item) => (
                  <div key={item.question} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base mb-1.5">
                      {item.question}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Cross-links: Chennai Roles, Chennai Hiring Locations & Prep Guides */}
            <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Explore Chennai Role Pages
                </h2>
                <div className="flex flex-wrap gap-2">
                  {siblingRolePages.map((page) => (
                    <Link
                      key={page.slug}
                      to={`/${page.slug}`}
                      className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      {page.shortLabel}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Browse Chennai Hiring Locations
                </h2>
                <div className="flex flex-wrap gap-2">
                  {siblingLocationPages.map((locPage) => (
                    <Link
                      key={locPage.slug}
                      to={`/${locPage.slug}`}
                      className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      {locPage.shortLabel}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Interview &amp; Fresher Career Guides
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CAREER_GUIDES.map((guide) => (
                    <Link
                      key={guide.slug}
                      to={`/career-guides/${guide.slug}`}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{guide.h1}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
