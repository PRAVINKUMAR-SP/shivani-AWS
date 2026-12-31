import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, Clock, ArrowRight, Sparkles, Compass, Award } from 'lucide-react';
import Seo from '../components/Seo';
import { CAREER_GUIDES } from '../data/careerGuides';
import { buildBreadcrumbSchema } from '../utils/seoSchemas';

export default function CareerGuidesPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [guides, setGuides] = useState(CAREER_GUIDES);

  useEffect(() => {
    let active = true;
    axios.get('/api/public/seo/guides')
      .then((res) => {
        if (!active || !Array.isArray(res.data) || res.data.length === 0) return;
        const normalizedDb = res.data.map((a) => ({
          slug: a.slug,
          category: a.category || 'Career Guide',
          readTime: a.readTime || '6 min read',
          datePublished: a.publishedAt ? String(a.publishedAt).substring(0, 10) : '2026-12-31',
          title: a.title,
          description: a.description,
          keywords: a.keywords,
          h1: a.h1,
          summary: a.summary,
          relatedLinks: Array.isArray(a.relatedLinks) ? a.relatedLinks : [],
          sections: Array.isArray(a.sections) ? a.sections : [],
          faqs: Array.isArray(a.faqs) ? a.faqs : [],
        }));
        const bySlug = new Map(normalizedDb.map((g) => [g.slug, g]));
        CAREER_GUIDES.forEach((g) => {
          if (!bySlug.has(g.slug)) bySlug.set(g.slug, g);
        });
        setGuides(Array.from(bySlug.values()));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const categories = ['All', ...Array.from(new Set(guides.map((g) => g.category).filter(Boolean)))];

  const filteredGuides =
    selectedCategory === 'All'
      ? guides
      : guides.filter((g) => g.category === selectedCategory);

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Chennai Career Guides & Interview Preparation',
    url: 'https://shivanitech.in/career-guides',
    numberOfItems: guides.length,
    itemListElement: guides.map((g, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: g.h1,
      url: `https://shivanitech.in/career-guides/${g.slug}`,
    })),
  };

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] min-h-[calc(100vh-80px)] py-8 sm:py-12 pb-16 px-4 transition-colors duration-300">
      <Seo
        title="Chennai Career Guides &amp; IT Interview Prep | Shivani Technologies"
        description="Actionable fresher guides, Java &amp; React interview preparation checklists, and Chennai IT corridor hiring insights on Shivani Technologies."
        keywords="Chennai fresher IT guide, Java interview prep, React interview questions, OMR Guindy salary guide, Shivani Technologies"
        path="/career-guides"
        jsonLd={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Career Guides', path: '/career-guides' },
          ]),
          itemListSchema,
        ]}
      />

      <div className="max-w-6xl mx-auto">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-6">
          <Link to="/" className="hover:text-blue-600 transition-colors">Home</Link>
          <span>/</span>
          <span className="text-slate-800 dark:text-slate-200 font-medium">Career Guides</span>
        </nav>

        <div className="text-center max-w-3xl mx-auto space-y-3 mb-8 sm:mb-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200/70 dark:border-blue-800/50 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5" /> Job Seeker Resource Hub
          </span>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Chennai Career Guides &amp; Interview Prep
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-lg leading-relaxed">
            Practical playbooks and original research written for Chennai software engineers and freshers preparing resumes, Java/React interviews, and local job searches.
          </p>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Guides Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          {filteredGuides.map((guide) => (
            <article
              key={guide.slug}
              className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-7 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                    {guide.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium">
                    <Clock className="w-3.5 h-3.5" /> {guide.readTime}
                  </span>
                </div>
                <Link to={`/career-guides/${guide.slug}`} className="group block">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mb-2 leading-snug">
                    {guide.h1}
                  </h2>
                </Link>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                  {guide.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">Updated {guide.datePublished}</span>
                <Link
                  to={`/career-guides/${guide.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Read Guide <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* Next Step CTAs */}
        <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" /> Turn Preparation into Offers
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Ready to test your skills and apply in Chennai?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Benchmark Java, React, Python, or Frontend skills in 20 questions and browse verified openings across OMR, Guindy, Velachery, Tambaram, and Villivakkam.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/jobs-in-chennai" className="btn-primary py-2.5 px-5 text-sm inline-flex items-center gap-2">
              <Compass className="w-4 h-4" /> Jobs in Chennai
            </Link>
            <Link to="/test" className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-bold text-slate-800 dark:text-white hover:border-blue-400 inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-500" /> Take Skill Test
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
