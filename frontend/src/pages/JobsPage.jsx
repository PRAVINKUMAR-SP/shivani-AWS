import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, MapPin, X } from 'lucide-react';
import axios from 'axios';
import Seo from '../components/Seo';
import JobCard from '../components/JobCard';
import { JobGridSkeleton } from '../components/PageLoader';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { subscribeLiveSync } from '../utils/liveSync';
import { trackEvent } from '../utils/analytics';
import { buildBreadcrumbSchema, buildJobListSchema } from '../utils/seoSchemas';

const JobsPage = ({ onLoginClick }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [appliedJobStatuses, setAppliedJobStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('company') || searchParams.get('q') || '');
  const [locationTerm, setLocationTerm] = useState(() => searchParams.get('location') || '');
  const [freshnessFilter, setFreshnessFilter] = useState('all');

  useEffect(() => {
    const q = searchParams.get('company') || searchParams.get('q') || '';
    const loc = searchParams.get('location') || '';
    setSearchTerm(q);
    setLocationTerm(loc);
  }, [searchParams]);

  const fetchJobs = async () => {
    try {
      const res = await axios.get('/api/jobs');
      setJobs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch jobs', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserJobState = () => {
    if (user && (user.role === 'SEEKER' || user.role === 'ADMIN')) {
      Promise.all([
        axios.get('/api/seeker/saved-jobs').catch(() => ({ data: [] })),
        axios.get('/api/applications/seeker').catch(() => ({ data: [] }))
      ]).then(([savedRes, appsRes]) => {
        setSavedJobIds((savedRes.data || []).map(sj => sj.job?.id).filter(Boolean));
        const map = {};
        (appsRes.data || []).forEach(app => {
          if (app.job?.id) map[app.job.id] = app.status || 'PENDING';
        });
        setAppliedJobStatuses(map);
      });
    } else {
      setSavedJobIds([]);
      setAppliedJobStatuses({});
    }
  };

  useEffect(() => {
    fetchJobs();
    fetchUserJobState();
    return subscribeLiveSync(() => {
      fetchJobs();
      fetchUserJobState();
    }, { intervalMs: 25000, minGapMs: 1200 });
  }, [user]);

  const handleToggleSave = async (jobId) => {
    if (!user) {
      if (onLoginClick) onLoginClick();
      else toast.info('Please sign in to save jobs');
      return;
    }
    if (user.role !== 'SEEKER' && user.role !== 'ADMIN') {
      toast.warning('Only Job Seekers can bookmark jobs');
      return;
    }
    try {
      await axios.post(`/api/seeker/save-job/${jobId}`);
      const alreadySaved = savedJobIds.includes(jobId);
      setSavedJobIds(prev => alreadySaved ? prev.filter(id => id !== jobId) : [...prev, jobId]);
      toast.success(alreadySaved ? 'Removed from saved jobs' : 'Job saved!');
    } catch {
      toast.error('Failed to update saved jobs');
    }
  };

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
      setAppliedJobStatuses(prev => ({ ...prev, [jobId]: 'PENDING' }));
      trackEvent('apply_job', { job_id: String(jobId), source: 'jobs_list' });
      toast.success('Application submitted successfully!');
    } catch (err) {
      const msg = typeof err?.response?.data === 'string'
        ? err.response.data
        : err?.response?.data?.message || 'Failed to apply for this job';
      toast.error(msg);
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setLocationTerm('');
    setFreshnessFilter('all');
    setSearchParams({});
    toast.info('Filters cleared');
  };

  const filteredJobs = jobs.filter(job => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q ||
      job.title?.toLowerCase().includes(q) ||
      job.company?.toLowerCase().includes(q) ||
      job.description?.toLowerCase().includes(q) ||
      job.tags?.some(t => t.toLowerCase().includes(q));

    const loc = locationTerm.trim().toLowerCase();
    const matchesLocation = !loc ||
      job.location?.toLowerCase().includes(loc);

    let matchesFreshness = true;
    if (freshnessFilter !== 'all' && job.postedAt) {
      const diff = Math.floor((new Date() - new Date(job.postedAt)) / (1000 * 60 * 60 * 24));
      if (freshnessFilter === '1' && diff > 1) matchesFreshness = false;
      if (freshnessFilter === '3' && diff > 3) matchesFreshness = false;
      if (freshnessFilter === '7' && diff > 7) matchesFreshness = false;
      if (freshnessFilter === '14' && diff > 14) matchesFreshness = false;
    }

    return matchesSearch && matchesLocation && matchesFreshness;
  });

  const hasActiveFilters = Boolean(searchTerm || locationTerm || freshnessFilter !== 'all');

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] pt-6 sm:pt-12 pb-16 sm:pb-20 px-4 min-h-[calc(100vh-80px)] transition-colors duration-300">
      <Seo
        title="Latest IT &amp; Tech Jobs in Chennai &amp; India | Shivani Technologies"
        description="Browse active Java Developer, React Developer, Full Stack, Remote, and Fresher IT job vacancies on Shivani Technologies Job Portal."
        keywords="IT jobs Chennai, software developer jobs India, Java developer vacancy, React jobs, fresher hiring, remote tech jobs, Shivani Technologies"
        path="/jobs"
        jsonLd={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Explore Jobs', path: '/jobs' },
          ]),
          buildJobListSchema(filteredJobs, 'Active Jobs on Shivani Technologies', '/jobs'),
        ]}
      />
      <div className="max-w-7xl mx-auto">
        <div className="text-center space-y-2.5 sm:space-y-4 mb-6 sm:mb-10">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
            Explore Top Roles on <span className="text-blue-600 dark:text-blue-400">Shivani Technologies</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-lg max-w-2xl mx-auto">
            Discover verified career opportunities on shivanitech that match your skills and aspirations.
          </p>
        </div>

        {/* Search Bar Area */}
        <div className="max-w-5xl mx-auto mb-6 sm:mb-10 bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-3 sm:p-4 shadow-sm">
          <div className="flex flex-col md:flex-row gap-2.5 sm:gap-3">
            <div className="flex-1 flex items-center bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-0.5 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-2.5 shrink-0" />
              <input
                type="text"
                placeholder="Job title, skills, or company"
                className="flex-1 min-w-0 py-3 outline-none text-slate-800 dark:text-white placeholder:text-slate-400 bg-transparent text-sm sm:text-base"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear search" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 -mr-1.5 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex-1 flex items-center bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-0.5 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-2.5 shrink-0" />
              <input
                type="text"
                placeholder="Location or 'remote'"
                className="flex-1 min-w-0 py-3 outline-none text-slate-800 dark:text-white placeholder:text-slate-400 bg-transparent text-sm sm:text-base"
                value={locationTerm}
                onChange={(e) => setLocationTerm(e.target.value)}
              />
              {locationTerm && (
                <button type="button" onClick={() => setLocationTerm('')} aria-label="Clear location" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 -mr-1.5 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex items-center bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-0.5 focus-within:ring-2 focus-within:ring-blue-500">
              <select
                value={freshnessFilter}
                onChange={(e) => setFreshnessFilter(e.target.value)}
                aria-label="Filter by posted date"
                className="py-3 outline-none text-slate-700 dark:text-slate-200 bg-transparent cursor-pointer font-medium text-sm sm:text-base w-full"
              >
                <option value="all" className="dark:bg-slate-800">Any time</option>
                <option value="1" className="dark:bg-slate-800">Past 24 hours</option>
                <option value="3" className="dark:bg-slate-800">Past 3 days</option>
                <option value="7" className="dark:bg-slate-800">Past 7 days</option>
                <option value="14" className="dark:bg-slate-800">Past 14 days</option>
              </select>
            </div>
          </div>

          {/* Quick-tap Mobile & Location Hub Filter Chips */}
          <div className="flex flex-wrap gap-2 mt-3">
            {[
              { label: 'Remote', type: 'loc', value: 'Remote' },
              { label: 'Chennai', type: 'loc', value: 'Chennai' },
              { label: 'OMR', type: 'q', value: 'OMR' },
              { label: 'Guindy', type: 'q', value: 'Guindy' },
              { label: 'Velachery', type: 'q', value: 'Velachery' },
              { label: 'Tambaram', type: 'q', value: 'Tambaram' },
              { label: 'Java', type: 'q', value: 'Java' },
              { label: 'React', type: 'q', value: 'React' },
              { label: 'Fresher', type: 'q', value: 'Fresher' },
            ].map((chip) => {
              const active = chip.type === 'loc'
                ? locationTerm.toLowerCase() === chip.value.toLowerCase()
                : searchTerm.toLowerCase() === chip.value.toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    if (chip.type === 'loc') {
                      setLocationTerm(active ? '' : chip.value);
                    } else {
                      setSearchTerm(active ? '' : chip.value);
                    }
                  }}
                  className={`px-3 py-1.5 min-h-[38px] rounded-full text-xs font-semibold border transition-colors ${active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                    }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/60 text-xs sm:text-sm">
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              Showing <strong className="text-slate-900 dark:text-white">{filteredJobs.length}</strong> {filteredJobs.length === 1 ? 'role' : 'roles'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline inline-flex items-center gap-1 min-h-[38px] px-2 -my-1"
              >
                <X className="w-3.5 h-3.5" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <JobGridSkeleton count={6} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
            {filteredJobs.length === 0 ? (
              <div className="col-span-full text-center py-16 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 p-6">
                <p className="text-slate-600 dark:text-slate-300 font-semibold mb-2">No jobs match your filters.</p>
                <p className="text-slate-400 text-sm mb-4">Try clearing your search terms or checking other locations.</p>
                {hasActiveFilters && (
                  <button type="button" onClick={clearFilters} className="btn-primary py-2.5 px-6 text-sm inline-flex">
                    Show All Jobs
                  </button>
                )}
              </div>
            ) : (
              filteredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  {...job}
                  isSaved={savedJobIds.includes(job.id)}
                  onToggleSave={handleToggleSave}
                  applied={Object.prototype.hasOwnProperty.call(appliedJobStatuses, job.id)}
                  appStatus={appliedJobStatuses[job.id]}
                  onApply={handleApply}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobsPage;
