import React, { useState, useEffect } from 'react';
import { ShieldCheck, MapPin, Briefcase, Search, X, CheckCircle2 } from 'lucide-react';
import { getInitials, resolveAssetUrl } from '../utils/helpers';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Seo from '../components/Seo';
import { CompanyGridSkeleton } from '../components/PageLoader';
import { subscribeLiveSync } from '../utils/liveSync';
import { buildBreadcrumbSchema } from '../utils/seoSchemas';

const CompanyCard = ({ company, onClick }) => {
  const activeCount = typeof company.activeJobsCount === 'number' ? company.activeJobsCount : null;
  return (
    <div
      onClick={onClick}
      className="card p-5 sm:p-6 flex flex-col cursor-pointer bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 transition-all active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-2 mb-4">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center font-bold text-xl sm:text-2xl text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm flex-shrink-0">
          {company.profilePicUrl ? (
            <img
              src={resolveAssetUrl(company.profilePicUrl)}
              alt={`${company.companyName || company.name || 'Hiring partner'} company logo`}
              width="64"
              height="64"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          ) : (
            getInitials(company.companyName || company.name || 'C')
          )}
        </div>
        <div className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50 px-2.5 py-1 rounded-lg text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          {company.verified === false ? 'Employer' : 'Verified Employer'}
        </div>
      </div>
      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2 capitalize line-clamp-1">
        {company.companyName || company.name || 'Unknown Company'}
      </h2>
      <p className="text-slate-500 dark:text-slate-400 text-sm mb-5 flex-1 line-clamp-3">
        {company.companyDescription || 'Verified hiring partner recruiting skilled talent directly on Shivani Technologies.'}
      </p>

      <div className="space-y-2 mb-5">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="truncate capitalize">{company.location || 'Chennai, India'}</span>
        </div>
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <Briefcase className="w-4 h-4 text-blue-500 shrink-0" />
          <span>
            {activeCount !== null
              ? `${activeCount} Active ${activeCount === 1 ? 'Opening' : 'Openings'}`
              : 'Active Hiring Partner'}
          </span>
        </div>
      </div>

      <button type="button" className="w-full py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl transition-colors border border-slate-200 dark:border-slate-600 text-xs sm:text-sm">
        View Open Jobs
      </button>
    </div>
  );
};

const CompaniesPage = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const res = await axios.get('/api/public/employers');
        setCompanies(res.data || []);
      } catch {
        console.error('Failed to load companies');
      } finally {
        setLoading(false);
      }
    };
    fetchCompanies();
    return subscribeLiveSync(fetchCompanies, { intervalMs: 30000, minGapMs: 1500 });
  }, []);

  const filteredCompanies = companies.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.companyName || '').toLowerCase().includes(q) ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.location || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] pt-6 sm:pt-12 pb-16 sm:pb-20 px-4 min-h-[calc(100vh-80px)] transition-colors duration-300">
      <Seo
        title="Top Hiring Companies &amp; Employers in India | Shivani Technologies"
        description="Explore admin-verified IT companies, startups, and corporate employers actively hiring tech talent on Shivani Technologies Job Portal."
        path="/companies"
        jsonLd={buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Hiring Companies', path: '/companies' },
        ])}
      />
      <div className="max-w-7xl mx-auto">
        <div className="text-center space-y-2.5 sm:space-y-4 mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
            Top Companies Hiring on <span className="text-blue-600 dark:text-blue-400">Shivani Technologies</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-lg max-w-2xl mx-auto">
            Discover admin-verified employers and open job opportunities across Chennai and India on shivanitech.in.
          </p>
        </div>

        {/* Employer Verification & Trust Signals Strip */}
        <div className="max-w-4xl mx-auto mb-6 sm:mb-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Admin-Verified Employers</span>
          </div>
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium">
            <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
            <span>Direct Recruiter Applications</span>
          </div>
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium">
            <Briefcase className="w-4 h-4 text-purple-500 shrink-0" />
            <span>Zero Candidate Fees Guaranteed</span>
          </div>
        </div>

        <div className="max-w-xl mx-auto mb-6 sm:mb-10 flex items-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-0.5 shadow-sm focus-within:ring-2 focus-within:ring-blue-500">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-3 shrink-0" />
          <input
            type="text"
            placeholder="Search companies or locations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 min-w-0 py-3 outline-none bg-transparent text-slate-800 dark:text-white placeholder:text-slate-400 text-sm sm:text-base"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 w-9 h-9 -mr-1.5 flex items-center justify-center rounded-xl">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {loading ? (
          <CompanyGridSkeleton count={8} />
        ) : filteredCompanies.length === 0 ? (
          <div className="text-center text-slate-500 dark:text-slate-400 py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
            No companies found.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {filteredCompanies.map((company, index) => (
              <CompanyCard
                key={company.id || index}
                company={company}
                onClick={() => navigate('/jobs?company=' + encodeURIComponent(company.companyName || company.name))}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CompaniesPage;
