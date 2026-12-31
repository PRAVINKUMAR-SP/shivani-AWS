import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft, BookOpen, Clock, CheckCircle2, ArrowRight,
  Compass, BarChart3, ShieldCheck, FileText
} from 'lucide-react';
import Seo from '../components/Seo';
import { CAREER_GUIDES, getCareerGuideBySlug } from '../data/careerGuides';
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from '../utils/seoSchemas';

export default function CareerGuideDetails() {
  const { slug } = useParams();
  const staticMatch = getCareerGuideBySlug(slug);
  const [guide, setGuide] = useState(staticMatch);
  const [hiringMetrics, setHiringMetrics] = useState(null);
  const [loading, setLoading] = useState(!staticMatch);

  useEffect(() => {
    let active = true;
    const fallback = getCareerGuideBySlug(slug);
    setGuide(fallback);
    setHiringMetrics(null);
    if (!fallback) setLoading(true);

    axios.get(`/api/public/seo/guides/${encodeURIComponent(slug || '')}`)
      .then((res) => {
        if (!active || !res.data?.article) return;
        const a = res.data.article;
        setGuide({
          slug: a.slug,
          category: a.category || 'Career Guide',
          readTime: a.readTime || '6 min read',
          datePublished: a.publishedAt ? String(a.publishedAt).substring(0, 10) : '2026-12-31',
          title: a.title,
          description: a.description,
          keywords: a.keywords,
          h1: a.h1,
          summary: a.summary,
          methodology: a.methodology,
          dataSources: Array.isArray(a.dataSources) ? a.dataSources : [],
          authorName: a.authorName,
          reviewerName: a.reviewerName,
          relatedLinks: Array.isArray(a.relatedLinks) ? a.relatedLinks : [],
          sections: Array.isArray(a.sections) ? a.sections : [],
          faqs: Array.isArray(a.faqs) ? a.faqs : [],
        });
        if (res.data.hiringMetrics) {
          setHiringMetrics(res.data.hiringMetrics);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 bg-slate-50 dark:bg-[#0f172a]">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 bg-slate-50 dark:bg-[#0f172a] text-center">
        <Seo
          title="Career Guide Not Found | Shivani Technologies"
          description="The requested career guide could not be found."
          path={`/career-guides/${slug || ''}`}
          noindex={true}
        />
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-3">
          Career Guide Not Found
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md text-sm sm:text-base">
          Explore our latest fresher roadmaps, Java &amp; React interview prep, and Chennai hiring hub guides.
        </p>
        <Link to="/career-guides" className="btn-primary py-2.5 px-6 text-sm inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Browse All Career Guides
        </Link>
      </div>
    );
  }

  const canonicalPath = `/career-guides/${guide.slug}`;
  const otherGuides = CAREER_GUIDES.filter((g) => g.slug !== guide.slug);
  const schemas = [
    buildArticleSchema(guide),
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Career Guides', path: '/career-guides' },
      { name: guide.h1, path: canonicalPath },
    ]),
  ];
  if (Array.isArray(guide.faqs) && guide.faqs.length > 0) {
    schemas.push(buildFaqSchema(guide.faqs));
  }

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] min-h-[calc(100vh-80px)] py-8 sm:py-12 pb-16 px-4 transition-colors duration-300">
      <Seo
        title={guide.title}
        description={guide.description}
        keywords={guide.keywords}
        path={canonicalPath}
        ogType="article"
        jsonLd={schemas}
      />

      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <Link to="/" className="hover:text-blue-600 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/career-guides" className="hover:text-blue-600 transition-colors">Career Guides</Link>
            <span>/</span>
            <span className="text-slate-800 dark:text-slate-200 font-medium truncate max-w-[200px] sm:max-w-sm">
              {guide.category}
            </span>
          </nav>

          <Link to="/career-guides" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> All Career Guides
          </Link>
        </div>

        <article className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-10 shadow-sm mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-4 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold">
              <BookOpen className="w-3.5 h-3.5" /> {guide.category}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
              <Clock className="w-3.5 h-3.5" /> {guide.readTime}
            </span>
            <span className="text-slate-400">Published {guide.datePublished}</span>
            {guide.reviewerName && (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Reviewed
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-4">
            {guide.h1}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-lg leading-relaxed pb-6 border-b border-slate-100 dark:border-slate-700/70">
            {guide.summary}
          </p>

          {/* Live Platform Telemetry Snapshot when backed by real DB hiring report */}
          {hiringMetrics && (
            <section className="my-6 p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Live Platform Hiring Data Snapshot
                </h2>
                <span className="text-xs text-slate-400">
                  Sample: {hiringMetrics.activeJobsCount} active openings
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <div className="text-xl font-black text-blue-600 dark:text-blue-400">{hiringMetrics.activeJobsCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Active Jobs</div>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">{hiringMetrics.chennaiJobsCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Chennai Roles</div>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">{hiringMetrics.verifiedEmployersCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Verified Employers</div>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <div className="text-xl font-black text-purple-600 dark:text-purple-400">{hiringMetrics.completedSkillTestsCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Skill Tests Taken</div>
                </div>
              </div>

              {hiringMetrics.salaryBenchmark?.sampleSizeWithSalary > 0 && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  <strong>Observed Annual Salary Range</strong> (from {hiringMetrics.salaryBenchmark.sampleSizeWithSalary} listings disclosing numeric pay):{' '}
                  {hiringMetrics.salaryBenchmark.minLpa} – {hiringMetrics.salaryBenchmark.maxLpa} LPA (Average: {hiringMetrics.salaryBenchmark.averageLpa} LPA).
                </p>
              )}

              {Array.isArray(hiringMetrics.topSkills) && hiringMetrics.topSkills.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Top Requested Skills on Active Listings
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {hiringMetrics.topSkills.map((item) => (
                      <span
                        key={item.skill}
                        className="px-3 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {item.skill} ({item.jobsCount})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <div className="space-y-8 pt-6">
            {Array.isArray(guide.sections) && guide.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white mb-3">
                  {section.heading}
                </h2>
                <ul className="space-y-3">
                  {Array.isArray(section.points) && section.points.map((point) => (
                    <li key={point} className="flex items-start gap-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {(guide.methodology || (Array.isArray(guide.dataSources) && guide.dataSources.length > 0)) && (
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700/70 space-y-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-500" /> Data Sources &amp; Editorial Methodology
              </div>
              {guide.methodology && <p>{guide.methodology}</p>}
              {Array.isArray(guide.dataSources) && guide.dataSources.length > 0 && (
                <ul className="list-disc pl-5 space-y-1">
                  {guide.dataSources.map((src) => <li key={src}>{src}</li>)}
                </ul>
              )}
            </div>
          )}

          {/* Related Job & Test Pages */}
          {Array.isArray(guide.relatedLinks) && guide.relatedLinks.length > 0 && (
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700/70">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Explore Related Openings &amp; Assessments
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {guide.relatedLinks.map((lnk) => (
                  <Link
                    key={lnk.to}
                    to={lnk.to}
                    className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/50 text-xs sm:text-sm font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                  >
                    {lnk.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* FAQs */}
        {Array.isArray(guide.faqs) && guide.faqs.length > 0 && (
          <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-4">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {guide.faqs.map((item) => (
                <div key={item.question} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base mb-1">
                    {item.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* More Guides */}
        <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-4">
            More Career &amp; Interview Guides
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {otherGuides.map((g) => (
              <Link
                key={g.slug}
                to={`/career-guides/${g.slug}`}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700 hover:border-blue-400 transition-colors flex items-center justify-between gap-2"
              >
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-2">{g.h1}</span>
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
