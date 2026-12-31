import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';
import Seo from '../components/Seo';
import JobCard from '../components/JobCard';
import { JobGridSkeleton } from '../components/PageLoader';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { subscribeLiveSync } from '../utils/liveSync';
import { buildBreadcrumbSchema, buildJobListSchema } from '../utils/seoSchemas';

const CATEGORY_CONFIG = {
  'chennai': {
    title: 'IT &amp; Software Jobs in Chennai | Shivani Technologies',
    heading: 'IT & Software Developer Jobs in Chennai',
    description: 'Explore verified IT jobs, fresher vacancies, and software engineering roles in Chennai on Shivani Technologies Job Portal.',
    filterKey: 'location',
    filterValue: 'chennai',
    introText: 'Find verified software development, engineering, and IT careers across Chennai, Tamil Nadu.'
  },
  'fresher': {
    title: 'IT Jobs for Freshers in Chennai &amp; India | Shivani Technologies',
    heading: 'Top IT Jobs for Freshers & Entry-Level Graduates',
    description: 'Kickstart your career with entry-level and fresher IT jobs in software development, QA, testing, and support on Shivani Technologies.',
    filterKey: 'tag',
    filterValue: 'fresher',
    introText: 'Browse entry-level tech openings designed for recent graduates and freshers looking for their first break.'
  },
  'software-developer': {
    title: 'Software Developer Jobs in India | Shivani Technologies',
    heading: 'Software Developer & Engineering Careers',
    description: 'Find verified Software Developer vacancies in frontend, backend, full stack, and mobile app development on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'developer',
    introText: 'High-growth opportunities for software developers across leading product companies and IT enterprises.'
  },
  'java-developer': {
    title: 'Java Developer Jobs in Chennai &amp; India | Shivani Technologies',
    heading: 'Java Developer & Spring Boot Vacancies',
    description: 'Explore Core Java, Spring Boot, Microservices, and Full Stack Java vacancies across Chennai and India on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'java',
    introText: 'Verified openings for Core Java, Spring Boot, and enterprise backend engineers.'
  },
  'remote': {
    title: 'Remote IT &amp; Work-From-Home Tech Jobs | Shivani Technologies',
    heading: 'Remote Software & Tech Job Openings',
    description: 'Apply to verified remote software developer, support, and engineering jobs across India on Shivani Technologies.',
    filterKey: 'location',
    filterValue: 'remote',
    introText: 'Work-from-home and remote-friendly roles with flexible engineering teams across India.'
  },
  'mnc': {
    title: 'MNC IT &amp; Enterprise Careers in India | Shivani Technologies',
    heading: 'MNC & Global Enterprise Hiring Openings',
    description: 'Browse verified multinational company (MNC) IT, software, and analyst positions on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'mnc',
    introText: 'Connect with established enterprise recruiters and multinational IT employers.'
  },
  'data-science': {
    title: 'Data Science &amp; AI Engineer Jobs in India | Shivani Technologies',
    heading: 'Data Science, AI & Machine Learning Roles',
    description: 'Explore Data Scientist, Python ML, and Data Analyst openings across Chennai and India on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'data',
    introText: 'Roles in machine learning, Python analytics, SQL data pipelines, and business intelligence.'
  },
  'internship': {
    title: 'IT &amp; Software Internships for Students | Shivani Technologies',
    heading: 'Paid Tech Internships & Training Roles',
    description: 'Find verified IT, Web Development, and Software Engineering internships on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'intern',
    introText: 'Hands-on software, frontend, and backend internship opportunities for college students and graduates.'
  },
  'hr': {
    title: 'HR &amp; Talent Acquisition Jobs in Chennai | Shivani Technologies',
    heading: 'Human Resources & Recruitment Openings',
    description: 'Apply to verified HR Executive, Technical Recruiter, and Talent Operations jobs on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'hr',
    introText: 'Join growing people-operations, hiring, and HR management teams.'
  },
  'engineering': {
    title: 'Engineering &amp; Technical Roles in India | Shivani Technologies',
    heading: 'Software & Systems Engineering Jobs',
    description: 'Explore Backend, DevOps, QA, Cloud, and Systems Engineering openings on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'engineer',
    introText: 'Opportunities across software engineering, cloud infrastructure, and quality automation.'
  },
  'analytics': {
    title: 'Business &amp; Data Analytics Jobs in India | Shivani Technologies',
    heading: 'Data & Business Analytics Careers',
    description: 'Browse Business Analyst, Data Analyst, and Reporting roles across India on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'analy',
    introText: 'Turn operational and product metrics into growth insights across top employers.'
  },
  'project-mgmt': {
    title: 'IT Project Manager &amp; Scrum Roles | Shivani Technologies',
    heading: 'Project Management & Delivery Leadership Jobs',
    description: 'Discover Technical Project Manager, Product Owner, and Scrum Master vacancies on Shivani Technologies.',
    filterKey: 'title',
    filterValue: 'project',
    introText: 'Lead cross-functional software delivery teams and agile engineering roadmaps.'
  }
};

export default function JobCategory({ onLoginClick }) {
  const { category } = useParams();
  const { pathname } = useLocation();
  const slug = (category || pathname.replace(/^\/jobs\/(?:category\/)?/, '').replace(/\/$/, '') || 'all').toLowerCase();
  const displayCategory = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const { user } = useAuth();
  const config = CATEGORY_CONFIG[slug] || {
    title: `${displayCategory} Jobs | Shivani Technologies`,
    heading: `${displayCategory} Jobs`,
    description: `Discover top ${displayCategory} vacancies and career opportunities on Shivani Technologies.`,
    filterKey: 'title',
    filterValue: displayCategory,
    introText: `Browse matching job openings for ${displayCategory}.`
  };

  const [jobs, setJobs] = useState([]);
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
        const allJobs = jobsRes.data || [];

        const filtered = allJobs.filter(job => {
          const val = config.filterValue.toLowerCase();
          if (config.filterKey === 'location') {
            return job.location?.toLowerCase().includes(val);
          }
          if (config.filterKey === 'tag') {
            return job.tags?.some(t => t.toLowerCase().includes(val)) ||
              job.title?.toLowerCase().includes(val);
          }
          return job.title?.toLowerCase().includes(val) ||
            job.tags?.some(t => t.toLowerCase().includes(val));
        });

        setJobs(filtered.length > 0 ? filtered : allJobs.slice(0, 6));

        if (isSeeker) {
          const map = {};
          (appsRes.data || []).forEach(app => {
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
  }, [user, slug, config.filterKey, config.filterValue]);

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
      toast.success('Application submitted successfully!');
    } catch (err) {
      const msg = typeof err?.response?.data === 'string'
        ? err.response.data
        : err?.response?.data?.message || 'Failed to apply for this job';
      toast.error(msg);
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] min-h-[calc(100vh-80px)] py-8 sm:py-10 pb-16 px-4 transition-colors duration-300">
      <Seo
        title={config.title}
        description={config.description}
        path={pathname}
        jsonLd={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Jobs', path: '/jobs' },
            { name: config.heading, path: pathname },
          ]),
          buildJobListSchema(jobs, config.heading, pathname),
        ]}
      />

      <div className="max-w-6xl mx-auto">
        <Link to="/jobs" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-2 -ml-3 min-h-[40px] rounded-xl hover:bg-white dark:hover:bg-slate-800/70 mb-4 sm:mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to all jobs
        </Link>

        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3 mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {config.heading}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-lg">
            {config.introText}
          </p>
        </div>

        {/* Jobs List */}
        {loading ? (
          <JobGridSkeleton count={6} />
        ) : jobs.length === 0 ? (
          <div className="text-center py-16 px-4 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
            <p className="text-slate-500 dark:text-slate-400 mb-4">No matching vacancies found for this category right now.</p>
            <Link to="/jobs" className="btn-primary py-2.5 px-6 text-sm font-semibold inline-flex">
              Explore All Jobs
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
            {jobs.map((job) => (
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
        )}
      </div>
    </div>
  );
}
