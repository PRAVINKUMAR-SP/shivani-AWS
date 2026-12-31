import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, Briefcase, Building2, Wrench, ArrowLeft } from 'lucide-react';
import Seo from '../components/Seo';

export default function NotFoundPage() {
  return (
    <div className="min-h-[calc(100dvh-120px)] bg-slate-50 dark:bg-[#0f172a] flex items-center justify-center px-4 py-14 transition-colors duration-300">
      <Seo
        title="Page Not Found (404) | Shivani Technologies"
        description="The requested page could not be found on Shivani Technologies. Browse verified IT jobs, companies, skill assessments, and career services."
        path="/404"
        noindex={true}
      />
      <div className="max-w-xl w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-7 sm:p-10 text-center shadow-sm space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            Error 404
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed">
            The link may be outdated or the vacancy may have closed. Explore active opportunities on Shivani Technologies below.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-primary py-3 px-6 inline-flex items-center justify-center gap-2 text-sm">
            <Home className="w-4 h-4" /> Back to Home
          </Link>
          <Link
            to="/jobs"
            className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:border-blue-400 transition-colors"
          >
            <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Browse All Jobs
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex flex-wrap justify-center gap-4 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400">
          <Link to="/jobs/chennai" className="hover:underline inline-flex items-center gap-1">
            Chennai IT Jobs
          </Link>
          <Link to="/jobs/fresher" className="hover:underline inline-flex items-center gap-1">
            Fresher Openings
          </Link>
          <Link to="/companies" className="hover:underline inline-flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5" /> Companies
          </Link>
          <Link to="/services" className="hover:underline inline-flex items-center gap-1">
            <Wrench className="w-3.5 h-3.5" /> IT Services
          </Link>
          <Link to="/contact" className="hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
