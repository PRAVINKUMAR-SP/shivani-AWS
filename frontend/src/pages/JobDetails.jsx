import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  MapPin, Briefcase, DollarSign, Calendar, Building2,
  ArrowLeft, Share2, Bookmark, CheckCircle, Send, Clock,
  ShieldCheck, ExternalLink, Sparkles
} from 'lucide-react';
import Seo from '../components/Seo';
import { JobDetailsSkeleton } from '../components/PageLoader';
import { getInitials, resolveAssetUrl, getJobPath } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { subscribeLiveSync } from '../utils/liveSync';
import { trackEvent } from '../utils/analytics';
import { buildBreadcrumbSchema, buildJobPostingSchema } from '../utils/seoSchemas';
import { getRelatedChennaiTracksForJob } from '../data/seoLandingPages';

export default function JobDetails({ onLoginClick }) {
  const { id } = useParams();
  const numericId = id ? id.split('-')[0] : null;
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [relatedJobs, setRelatedJobs] = useState([]);

  useEffect(() => {
    if (!numericId) return;
    let active = true;
    const isSeeker = Boolean(user && (user.role === 'SEEKER' || user.role === 'ADMIN'));

    const fetchAll = async (silent = false) => {
      try {
        if (!silent) {
          setLoading(true);
          setError(null);
        }
        const [detailRes, allRes, appsRes, savedRes] = await Promise.all([
          axios.get(`/api/jobs/${numericId}`),
          axios.get('/api/jobs').catch(() => ({ data: [] })),
          isSeeker ? axios.get('/api/applications/seeker').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
          isSeeker ? axios.get('/api/seeker/saved-jobs').catch(() => ({ data: [] })) : Promise.resolve({ data: [] })
        ]);
        if (!active) return;
        setJob(detailRes.data);
        setRelatedJobs((allRes.data || []).filter(j => j.id !== Number(numericId)).slice(0, 3));
        if (isSeeker) {
          setHasApplied((appsRes.data || []).some(app => app.job?.id === Number(numericId)));
          setIsSaved((savedRes.data || []).some(sj => sj.job?.id === Number(numericId)));
        } else {
          setHasApplied(false);
          setIsSaved(false);
        }
      } catch (err) {
        if (active && !silent) {
          console.error('Error fetching job details', err);
          setError('This job posting could not be found or has expired.');
        }
      } finally {
        if (active && !silent) {
          setLoading(false);
        }
      }
    };

    fetchAll(false);
    const unsub = subscribeLiveSync(() => fetchAll(true), { intervalMs: 25000, minGapMs: 1200 });
    return () => {
      active = false;
      unsub();
    };
  }, [numericId, user]);

  const handleApply = async () => {
    if (!user) {
      if (onLoginClick) onLoginClick();
      else toast.info('Please sign in to apply for this job');
      return;
    }
    if (user.role !== 'SEEKER' && user.role !== 'ADMIN') {
      toast.warning('Only Job Seekers can apply for jobs');
      return;
    }

    try {
      setApplying(true);
      await axios.post(`/api/applications/${numericId}`);
      setHasApplied(true);
      trackEvent('apply_job', { job_id: String(numericId), source: 'job_details' });
      toast.success('Application submitted successfully!');
    } catch (err) {
      const msg = typeof err.response?.data === 'string'
        ? err.response.data
        : err.response?.data?.message || 'Failed to submit application';
      toast.error(msg);
    } finally {
      setApplying(false);
    }
  };

  const handleSaveToggle = async () => {
    if (!user) {
      if (onLoginClick) onLoginClick();
      else toast.info('Please sign in to save this job');
      return;
    }
    if (user.role !== 'SEEKER' && user.role !== 'ADMIN') {
      toast.warning('Only Job Seekers can save jobs');
      return;
    }
    try {
      await axios.post(`/api/seeker/save-job/${numericId}`);
      const next = !isSaved;
      setIsSaved(next);
      toast[next ? 'success' : 'info'](next ? 'Job saved successfully!' : 'Job removed from saved list');
    } catch {
      toast.error('Failed to update saved jobs');
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `${job.title} at ${job.company}`,
        text: `Check out this job opening on Shivani Technologies: ${job.title}`,
        url: window.location.href,
      }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Job link copied to clipboard!');
    }
  };

  if (loading) {
    return <JobDetailsSkeleton />;
  }

  if (error || !job) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 bg-slate-50 dark:bg-[#0f172a] text-center">
        <Seo title="Job Not Found | Shivani Technologies" description="This vacancy may have expired or is no longer accepting applications." noindex={true} />
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white mb-3">Job Listing Expired or Unavailable</h1>
        <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md">{error || 'The requested job posting is no longer available.'}</p>
        <Link to="/jobs" className="btn-primary py-2.5 px-6 text-sm font-semibold inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Browse Active Jobs
        </Link>
      </div>
    );
  }

  const datePostedStr = job.postedAt ? String(job.postedAt).substring(0, 10) : new Date().toISOString().substring(0, 10);
  const expiresAtStr = job.expiresAt
    ? String(job.expiresAt).substring(0, 10)
    : new Date(new Date(datePostedStr).getTime() + 45 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10);
  const canonicalJobPath = getJobPath(job);
  const jobPostingSchema = buildJobPostingSchema(job);
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Jobs', path: '/jobs' },
    { name: job.title, path: canonicalJobPath },
  ]);

  const seoTitle = `${job.title} at ${job.company} - ${job.location || 'Chennai'} | Shivani Technologies`;
  const seoDesc = `Apply for ${job.title} vacancy at ${job.company} in ${job.location || 'Chennai, India'}. Salary: ${job.salary || 'Competitive'}. Employment Type: ${job.type || 'Full-time'}. Apply now on Shivani Technologies.`;

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] min-h-[calc(100vh-80px)] py-6 sm:py-12 pb-24 lg:pb-12 px-4 transition-colors duration-300">
      <Seo
        title={seoTitle}
        description={seoDesc}
        keywords={`${job.title}, ${job.company}, jobs in ${job.location || 'Chennai'}, Shivani Technologies, ${Array.isArray(job.tags) ? job.tags.join(', ') : 'IT jobs'}`}
        path={canonicalJobPath}
        jsonLd={[jobPostingSchema, breadcrumbSchema]}
      />

      <div className="max-w-5xl mx-auto">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-3 sm:mb-6">
          <Link to="/" className="hover:text-blue-600 transition-colors inline-flex items-center min-h-[38px] px-1.5 -ml-1.5 rounded-lg">Home</Link>
          <span>/</span>
          <Link to="/jobs" className="hover:text-blue-600 transition-colors inline-flex items-center min-h-[38px] px-1.5 rounded-lg">Jobs</Link>
          <span>/</span>
          <span className="text-slate-800 dark:text-slate-200 font-medium truncate max-w-[160px] sm:max-w-xs pl-1">{job.title}</span>
        </nav>

        {/* Main Job Header Card */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 sm:p-10 shadow-sm mb-6 sm:mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 pb-6 sm:pb-8 border-b border-slate-100 dark:border-slate-700/60">
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-6 min-w-0">
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-700 dark:to-slate-600 border border-slate-200 dark:border-slate-600 flex items-center justify-center font-extrabold text-xl sm:text-3xl text-blue-600 dark:text-blue-400 shrink-0 shadow-sm overflow-hidden">
                {job.employer?.profilePicUrl ? (
                  <img src={resolveAssetUrl(job.employer.profilePicUrl)} alt={`${job.company} company logo`} width="80" height="80" decoding="async" className="w-full h-full object-cover" />
                ) : (
                  getInitials(job.company) || 'C'
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Employer
                  </span>
                  <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {datePostedStr}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words leading-snug">
                  {job.title}
                </h1>
                <p className="text-sm sm:text-lg font-medium text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="capitalize truncate">{job.company}</span>
                </p>
              </div>
            </div>

            {/* Actions: Desktop & Tablet */}
            <div className="hidden lg:flex items-center gap-2.5 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={handleSaveToggle}
                className={`p-3 rounded-xl border transition-colors ${
                  isSaved
                    ? 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-900/40 dark:border-blue-700 dark:text-blue-400'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 dark:hover:text-white'
                }`}
                title={isSaved ? "Saved" : "Save Job"}
              >
                <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 dark:hover:text-white transition-colors"
                title="Share Job"
              >
                <Share2 className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleApply}
                disabled={hasApplied || applying}
                className={`inline-flex items-center justify-center gap-2 py-3.5 px-8 rounded-xl font-bold text-base shadow-md transition-all ${
                  hasApplied
                    ? 'bg-emerald-600 text-white cursor-default'
                    : 'btn-primary'
                }`}
              >
                {hasApplied ? (
                  <>
                    <CheckCircle className="w-5 h-5" /> Applied
                  </>
                ) : applying ? (
                  'Submitting...'
                ) : (
                  <>
                    Apply Now <Send className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Key Job Attributes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-5 sm:pt-8 text-sm">
            <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700">
              <span className="text-xs text-slate-400 font-medium mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-500" /> Location
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100 capitalize block truncate">{job.location || 'Multiple Locations'}</span>
            </div>

            <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700">
              <span className="text-xs text-slate-400 font-medium mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-emerald-500" /> Salary
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100 block truncate">{job.salary || 'Not Disclosed'}</span>
            </div>

            <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700">
              <span className="text-xs text-slate-400 font-medium mb-1 flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-purple-500" /> Job Type
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100 block truncate">{job.type || 'Full-time'}</span>
            </div>

            <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700">
              <span className="text-xs text-slate-400 font-medium mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-orange-500" /> Apply Before
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100 block truncate">{expiresAtStr}</span>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          <div className="lg:col-span-2 space-y-6 sm:space-y-8">
            <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 sm:p-8 shadow-sm">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Job Description
              </h2>
              <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base space-y-4">
                {job.description ? (
                  <p className="whitespace-pre-line">{job.description}</p>
                ) : (
                  <>
                    <p>
                      <strong>{job.company}</strong> is currently looking for an energetic and qualified <strong>{job.title}</strong> to join their team in <strong>{job.location || 'India'}</strong>.
                    </p>
                    <p>
                      In this position, you will collaborate with cross-functional teams, contribute to high-impact projects, and help build world-class products. We are looking for candidates who are passionate about learning, problem-solving, and driving organizational success.
                    </p>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white pt-2">Key Responsibilities</h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>Deliver reliable and maintainable solutions aligned with business standards.</li>
                      <li>Collaborate effectively with team members and key stakeholders.</li>
                      <li>Participate in code reviews, technical planning, and continuous improvement.</li>
                      <li>Troubleshoot, debug, and optimize performance for existing systems.</li>
                    </ul>
                  </>
                )}
              </div>

              {job.tags && job.tags.length > 0 && (
                <div className="mt-6 sm:mt-8 pt-6 border-t border-slate-100 dark:border-slate-700">
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">Required Skills &amp; Competencies</h3>
                  <div className="flex flex-wrap gap-2">
                    {job.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50 text-xs sm:text-sm font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">About {job.company}</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
                  <ShieldCheck className="w-3 h-3" /> Verified Partner
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                {job.employer?.companyDescription || `${job.company} is an admin-verified employer recruiting directly on Shivani Technologies.`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-4">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="capitalize">{job.employer?.location || job.location || 'Chennai, India'}</span>
              </p>
              <div className="flex flex-col gap-2">
                <Link
                  to={`/jobs?company=${encodeURIComponent(job.company)}`}
                  className="w-full sm:w-auto min-h-[40px] px-4 py-2 sm:px-0 sm:py-1 rounded-xl bg-slate-50 dark:bg-slate-700/50 sm:bg-transparent sm:dark:bg-transparent text-blue-600 dark:text-blue-400 font-semibold text-sm inline-flex items-center justify-center sm:justify-start hover:underline"
                >
                  View all jobs at {job.company} <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                </Link>
                <Link
                  to="/companies"
                  className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center gap-1"
                >
                  Browse Verified Companies Directory
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 sm:p-6 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Safe Hiring Standards
              </h2>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Direct application to verified employer HR queue</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Zero placement charges or hidden fees for seekers</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Active deadline tracking (Closes {expiresAtStr})</span>
                </li>
              </ul>
            </div>

            {relatedJobs.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 sm:p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">Similar Opportunities</h2>
                <div className="space-y-3">
                  {relatedJobs.map((rj) => (
                    <Link
                      key={rj.id}
                      to={getJobPath(rj)}
                      className="block p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors border border-slate-100 dark:border-slate-700/60 hover:border-slate-200 dark:hover:border-slate-600"
                    >
                      <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm line-clamp-1">{rj.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">{rj.company} • {rj.location}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 sm:p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                Explore Chennai Career Tracks
              </h2>
              <div className="flex flex-wrap gap-2">
                {getRelatedChennaiTracksForJob(job).map((track) => (
                  <Link
                    key={track.to}
                    to={track.to}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {track.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
        <div className="max-w-5xl mx-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveToggle}
            aria-label={isSaved ? "Saved" : "Save Job"}
            className={`p-3 rounded-xl border transition-colors min-w-[46px] min-h-[46px] flex items-center justify-center ${
              isSaved
                ? 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-900/40 dark:border-blue-700 dark:text-blue-400'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share Job"
            className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 min-w-[46px] min-h-[46px] flex items-center justify-center"
          >
            <Share2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={hasApplied || applying}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 min-h-[46px] rounded-xl font-bold text-sm shadow-md transition-all ${
              hasApplied
                ? 'bg-emerald-600 text-white cursor-default'
                : 'btn-primary'
            }`}
          >
            {hasApplied ? (
              <>
                <CheckCircle className="w-5 h-5" /> Applied
              </>
            ) : applying ? (
              'Submitting...'
            ) : (
              <>
                Apply Now <Send className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
