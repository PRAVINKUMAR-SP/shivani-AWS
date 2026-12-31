import React, { useState, useEffect } from 'react';
import {
  Home, Building2, BarChart2, Award, User, Settings, Search, GraduationCap, Monitor,
  CheckCircle, ArrowRight, Server, Download, Globe, Smartphone, TrendingUp, Code,
  Briefcase, MapPin, ShieldCheck, FileCheck2, Sparkles, ChevronRight
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { Capacitor } from '@capacitor/core';
import Seo from '../components/Seo';
import JobCard from '../components/JobCard';
import { subscribeLiveSync } from '../utils/liveSync';
import { trackEvent } from '../utils/analytics';
import {
  buildFaqSchema,
  buildOrganizationSchema,
  buildSoftwareAppSchema,
  buildWebsiteSchema,
} from '../utils/seoSchemas';

const HOME_FAQS = [
  {
    question: 'Is registration on Shivani Technologies free for job seekers?',
    answer: 'Yes. Job seekers can create a profile, upload a resume, complete skill assessments, apply directly to verified openings, and track application stages completely free on shivanitech.in and the Android app.',
  },
  {
    question: 'What roles and IT services does Shivani Technologies support?',
    answer: 'We list verified Software Developer, Java Developer, React Developer, Full Stack, Data Science, Internship, Remote, and Fresher IT roles in Chennai and across India, alongside website, mobile app, and SEO engineering services.',
  },
  {
    question: 'How do Skill Assessments and Application Tracking work?',
    answer: 'Candidates take timed 20-question technical assessments to highlight verified skills, and track live recruiter milestones including Resume Viewed, Contact Viewed, and Shortlisted status.',
  },
];

const TRENDING_SEARCHES = [
  { label: 'IT Jobs in Chennai', to: '/it-jobs-in-chennai' },
  { label: 'Jobs in Chennai', to: '/jobs-in-chennai' },
  { label: 'Freshers Jobs in Chennai', to: '/fresher-jobs-in-chennai' },
  { label: 'Software Developer Jobs in Chennai', to: '/software-developer-jobs-in-chennai' },
  { label: 'React Developer Jobs in Chennai', to: '/react-developer-jobs-in-chennai' },
  { label: 'Java Developer Jobs in Chennai', to: '/java-developer-jobs-in-chennai' },
  { label: 'Full Stack Chennai', to: '/full-stack-developer-jobs-in-chennai' },
  { label: 'Python Chennai', to: '/python-developer-jobs-in-chennai' },
  { label: 'QA Testing Chennai', to: '/software-testing-jobs-in-chennai' },
  { label: 'Work From Home Chennai', to: '/work-from-home-jobs-in-chennai' },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Create Profile & Upload CV',
    description: 'Set up your skills, target role, education, and resume in under two minutes.',
    icon: FileCheck2,
    color: 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  },
  {
    step: '02',
    title: 'Verify Your Technical Skills',
    description: 'Take a 20-question domain assessment to stand out directly to verified recruiters.',
    icon: Award,
    color: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
  },
  {
    step: '03',
    title: 'Apply & Track Every Stage',
    description: 'Apply with one tap and monitor resume views, shortlists, and interviews live.',
    icon: ShieldCheck,
    color: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
  },
];

const CategoryChip = ({ icon: Icon, label, to }) => (
  <Link
    to={to}
    className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 min-h-[48px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-blue-300 dark:hover:border-blue-500/60 hover:shadow-sm transition-[border-color,box-shadow,transform] duration-200 ease-out group w-full text-left active:scale-[0.98]"
  >
    <div className="p-2 bg-[#f4f7fa] dark:bg-slate-700/60 rounded-full text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors shrink-0">
      <Icon className="w-4 h-4" />
    </div>
    <span className="font-semibold text-[13px] text-slate-700 dark:text-slate-200 truncate flex-1">{label}</span>
    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors shrink-0" />
  </Link>
);

const FeatureCard = ({ title, description, icon: Icon, colorClass }) => (
  <div className="card p-5 sm:p-8 group bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/50">
    <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 ${colorClass}`}>
      <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
    </div>
    <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2 sm:mb-3">{title}</h3>
    <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed">
      {description}
    </p>
  </div>
);

const ServiceCard = ({ title, description, icon: Icon, colorClass, bgLight, bgDark }) => (
  <Link
    to="/services"
    className="group relative p-5 sm:p-8 rounded-2xl sm:rounded-[2rem] bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 hover:shadow-xl sm:hover:-translate-y-1.5 transition-[transform,box-shadow,border-color] duration-200 ease-out overflow-hidden flex flex-col"
  >
    <div className={`absolute top-0 right-0 w-24 h-24 sm:w-28 sm:h-28 rounded-bl-full opacity-25 dark:opacity-15 transition-transform duration-300 ease-out origin-top-right group-hover:scale-110 pointer-events-none ${bgLight} ${bgDark}`}></div>
    <div className={`relative w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4 sm:mb-8 shadow-sm ${bgLight} ${bgDark} ${colorClass}`}>
      <Icon className="w-6 h-6 sm:w-8 sm:h-8" />
    </div>
    <h3 className="relative text-lg sm:text-2xl font-bold text-slate-900 dark:text-white mb-2 sm:mb-4">{title}</h3>
    <p className="relative text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed font-medium flex-1">
      {description}
    </p>
    <div className="relative mt-5 sm:mt-8 flex items-center text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
      Learn more <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-2 transition-transform" />
    </div>
  </Link>
);

const LandingPage = ({ onLoginClick }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);

  useEffect(() => {
    let active = true;
    const loadFeatured = () => {
      axios.get('/api/jobs')
        .then((res) => {
          if (active && Array.isArray(res.data)) {
            setFeaturedJobs(res.data.slice(0, 3));
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingJobs(false);
        });
    };
    loadFeatured();
    const unsub = subscribeLiveSync(loadFeatured, { intervalMs: 30000, minGapMs: 1500 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  if (user) {
    if (user.role === 'SEEKER') return <Navigate to="/seeker-dashboard" />;
    if (user.role === 'EMPLOYER') return <Navigate to="/employer-dashboard" />;
    if (user.role === 'ADMIN') return <Navigate to="/admin-dashboard" />;
  }

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (locationQuery.trim()) params.set('location', locationQuery.trim());
    const qs = params.toString();
    trackEvent('search_jobs', { query: searchQuery.trim(), location: locationQuery.trim() });
    toast.info(qs ? 'Showing matching job openings' : 'Showing all verified openings');
    navigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  const handleFeaturedAction = (actionType) => {
    toast.info(actionType === 'save' ? 'Please sign in to bookmark jobs' : 'Please sign in to apply for jobs');
    if (onLoginClick) onLoginClick();
  };

  const categories = [
    { icon: Home, label: 'Remote', to: '/work-from-home-jobs-in-chennai' },
    { icon: Building2, label: 'MNC', to: '/jobs/category/mnc' },
    { icon: BarChart2, label: 'Data Science', to: '/jobs/category/data-science' },
    { icon: Award, label: 'Internship', to: '/jobs/category/internship' },
    { icon: User, label: 'HR', to: '/jobs/category/hr' },
    { icon: Settings, label: 'Engineering', to: '/jobs/category/engineering' },
    { icon: Search, label: 'Analytics', to: '/jobs/category/analytics' },
    { icon: GraduationCap, label: 'Fresher', to: '/fresher-jobs-in-chennai' },
    { icon: Monitor, label: 'Software & IT', to: '/software-developer-jobs-in-chennai' },
    { icon: CheckCircle, label: 'Project Mgmt', to: '/jobs/category/project-mgmt' },
  ];

  return (
    <div className="bg-slate-50 dark:bg-[#0f172a] flex flex-col transition-colors duration-300">
      <Seo
        title="IT Jobs in Chennai &amp; Fresher Tech Hiring | Shivani Technologies"
        description="Find verified IT jobs in Chennai, Java, React, Python, Full Stack, QA testing, and fresher developer vacancies. Take skill assessments and apply directly on Shivani Technologies."
        keywords="IT Jobs in Chennai, Jobs in Chennai, Freshers Jobs in Chennai, Software Developer Jobs in Chennai, Java Developer Jobs Chennai, React Developer Jobs Chennai, Full Stack Developer Chennai, Shivani Technologies"
        path="/"
        jsonLd={[
          buildOrganizationSchema(),
          buildWebsiteSchema(),
          buildSoftwareAppSchema(),
          buildFaqSchema(HOME_FAQS),
        ]}
      />

      {/* Hero Section */}
      <section className="pt-6 sm:pt-14 lg:pt-16 pb-10 sm:pb-16 px-4 bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_50%_at_50%_0%,rgba(37,99,235,0.08),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_50%_at_50%_0%,rgba(59,130,246,0.14),transparent_70%)] pointer-events-none" />
        <div className="max-w-5xl mx-auto text-center space-y-5 sm:space-y-7 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/50 text-xs sm:text-sm font-semibold">
            <Briefcase className="w-3.5 h-3.5" />
            Verified Chennai IT &amp; Tech Hiring Platform
          </div>

          <h1 className="text-[1.85rem] sm:text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
            Find <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">IT Jobs in Chennai</span> <br className="hidden md:block" />&amp; Launch Your Tech Career
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed px-1">
            Discover verified IT, Software Developer, Java, React, Python, QA, and Fresher roles in Chennai &amp; across India — showcase technical assessments and apply directly.
          </p>

          {/* Hero Inline Search */}
          <form
            onSubmit={handleHeroSearch}
            className="max-w-3xl mx-auto bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-full p-2 sm:pl-5 shadow-md flex flex-col sm:flex-row sm:items-center gap-2"
          >
            <div className="flex items-center gap-2.5 px-2.5 py-1.5 sm:py-0 border-b sm:border-b-0 sm:border-r border-slate-100 dark:border-slate-700 flex-1 min-w-0">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Role, skill or company (e.g. Java, React)"
                className="w-full min-w-0 py-2 bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none text-sm sm:text-base"
              />
            </div>
            <div className="flex items-center gap-2.5 px-2.5 py-1.5 sm:py-0 flex-1 min-w-0">
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="City or Remote"
                className="w-full min-w-0 py-2 bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none text-sm sm:text-base"
              />
            </div>
            <button type="submit" className="btn-primary py-3 px-6 min-h-[46px] rounded-xl sm:rounded-full w-full sm:w-auto text-sm sm:text-base shrink-0">
              Search Jobs
            </button>
          </form>

          {/* Trending Quick Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl mx-auto pt-0.5">
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 mr-1">Popular:</span>
            {TRENDING_SEARCHES.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="pt-1 flex flex-col sm:flex-row justify-center gap-2.5 sm:gap-4 max-w-md sm:max-w-none mx-auto">
            <button type="button" onClick={onLoginClick} className="btn-primary py-3.5 px-7 text-sm sm:text-base w-full sm:w-auto">
              Sign In / Register
              <ArrowRight className="w-4 h-4 ml-2" />
            </button>
            <Link
              to="/test"
              className="inline-flex items-center justify-center bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 font-bold py-3.5 px-6 min-h-[46px] rounded-xl transition-colors shadow-sm w-full sm:w-auto text-sm sm:text-base"
            >
              <Award className="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400" />
              Take Skill Test
            </Link>
            {!Capacitor.isNativePlatform() && (
              <a
                href="/shivani-app.apk"
                download="ShivaniTech.apk"
                onClick={() => {
                  trackEvent('download_app', { source: 'landing_hero' });
                  toast.info('Downloading latest Shivani Tech Android App...');
                }}
                className="inline-flex items-center justify-center bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold py-3.5 px-6 min-h-[46px] rounded-xl transition-colors w-full sm:w-auto text-sm sm:text-base"
              >
                Get App
                <Download className="w-4 h-4 ml-2" />
              </a>
            )}
          </div>
        </div>

        {/* Categories Grid */}
        <div className="max-w-[1000px] mx-auto mt-9 sm:mt-14 relative z-10">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Explore By Category</span>
            <Link to="/jobs" className="inline-flex items-center px-2 py-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
              View all jobs
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
            {categories.map((category, index) => (
              <CategoryChip key={index} icon={category.icon} label={category.label} to={category.to} />
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1">Chennai Hubs:</span>
            <Link to="/jobs-in-omr-chennai" className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600">OMR</Link>
            <Link to="/jobs-in-guindy-chennai" className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600">Guindy</Link>
            <Link to="/jobs-in-velachery-chennai" className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600">Velachery</Link>
            <Link to="/jobs-in-t-nagar-chennai" className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600">T. Nagar</Link>
            <Link to="/jobs-in-tambaram-chennai" className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600">Tambaram</Link>
            <Link to="/jobs-in-ambattur-villivakkam-chennai" className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600">Ambattur &amp; Villivakkam</Link>
            <Link to="/career-guides" className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800/60 font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100">Career Guides</Link>
          </div>
        </div>
      </section>

      {/* Featured Openings Section */}
      {(loadingJobs || featuredJobs.length > 0) && (
        <section className="py-10 sm:py-16 bg-white dark:bg-slate-900/70 border-y border-slate-100 dark:border-slate-800 px-4 transition-colors duration-300">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-6 sm:mb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Latest Openings
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Featured Opportunities</h2>
              </div>
              <Link
                to="/jobs"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline min-h-[40px]"
              >
                Browse all jobs <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loadingJobs ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="card p-5 space-y-4 animate-pulse">
                    <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/2"></div>
                    <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl w-full mt-4"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {featuredJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    {...job}
                    logo={job.employer?.profilePicUrl}
                    onApply={() => handleFeaturedAction('apply')}
                    onToggleSave={() => handleFeaturedAction('save')}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* How It Works Section */}
      <section className="py-10 sm:py-16 bg-slate-50 dark:bg-[#0f172a] px-4 transition-colors duration-300">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-2.5">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-blue-100/80 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white">Get Hired in 3 Clear Steps</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base">
              Built for faster applications on mobile and transparent tracking at every stage.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {WORKFLOW_STEPS.map(({ step, title, description, icon: Icon, color }) => (
              <div key={step} className="card p-5 sm:p-7 flex flex-col gap-3 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60">
                <div className="flex items-center justify-between">
                  <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center ${color}`}>
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <span className="text-xs font-black tracking-widest text-slate-300 dark:text-slate-600">{step}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-10 sm:py-18 bg-slate-50 dark:bg-[#0f172a] border-t border-slate-100 dark:border-slate-800 px-4 transition-colors duration-200 relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-14 space-y-3">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-bold text-xs sm:text-sm border border-indigo-200 dark:border-indigo-800/50 uppercase tracking-wider">
              Our IT Services
            </div>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
              Transforming Ideas into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400">Digital Reality</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-lg leading-relaxed">
              End-to-end engineering, mobile apps, and cloud solutions tailored for growing businesses.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            <ServiceCard
              title="Website Development"
              description="Responsive, high-performance web applications tailored to your brand and customers."
              icon={Globe}
              bgLight="bg-blue-100"
              bgDark="dark:bg-blue-900/40"
              colorClass="text-blue-600 dark:text-blue-400"
            />
            <ServiceCard
              title="App Development"
              description="Intuitive Android and iOS mobile apps engineered for speed and daily reliability."
              icon={Smartphone}
              bgLight="bg-purple-100"
              bgDark="dark:bg-purple-900/40"
              colorClass="text-purple-600 dark:text-purple-400"
            />
            <ServiceCard
              title="SEO Optimization"
              description="Data-backed search architecture and performance tuning to grow organic reach."
              icon={TrendingUp}
              bgLight="bg-emerald-100"
              bgDark="dark:bg-emerald-900/40"
              colorClass="text-emerald-600 dark:text-emerald-400"
            />
            <ServiceCard
              title="Full Stack Engineering"
              description="Scalable Java, React, and cloud systems designed for modern enterprise workloads."
              icon={Code}
              bgLight="bg-orange-100"
              bgDark="dark:bg-orange-900/40"
              colorClass="text-orange-600 dark:text-orange-400"
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-10 sm:py-16 bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800 px-4 transition-colors duration-300">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-2.5">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">Why Choose Shivani Tech?</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-lg">Built around verified hiring, skill credibility, and direct recruiter access.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8">
            <FeatureCard
              title="Verified Employers"
              description="Every hiring organization is reviewed before publishing roles so seekers apply with confidence."
              icon={CheckCircle}
              colorClass="bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400"
            />
            <FeatureCard
              title="Skill-First Matching"
              description="Pair your technical profile and domain assessment scores with relevant full-time and fresher roles."
              icon={Server}
              colorClass="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
            />
            <FeatureCard
              title="Real-Time Status Tracking"
              description="Follow every application from submission to resume review, contact review, and shortlist."
              icon={User}
              colorClass="bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
            />
          </div>
        </div>
      </section>

      {/* About & CTA Banner */}
      <section className="py-10 sm:py-16 bg-slate-50 dark:bg-[#0f172a] border-t border-slate-100 dark:border-slate-800 px-4 transition-colors duration-300">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-8 sm:gap-12 lg:gap-16">
          <div className="flex-1 space-y-4 sm:space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold text-xs sm:text-sm border border-blue-200 dark:border-blue-800/50">
              About Shivani Technologies
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 dark:text-white leading-tight">
              Empowering careers through <span className="text-blue-600 dark:text-blue-400">innovation</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              From freshers launching their software careers to experienced engineers joining high-growth product teams, Shivani Technologies connects ambition with verified opportunity across India.
            </p>

            <div className="pt-1 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
                <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400">10K+</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-xs font-medium">Career Opportunities</p>
              </div>
              <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
                <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400">95%</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-xs font-medium">Employer Satisfaction</p>
              </div>
              <div className="col-span-2 sm:col-span-1 p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
                <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400">6 Tracks</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-xs font-medium">Skill Assessments</p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button type="button" onClick={onLoginClick} className="btn-primary py-3 px-6 text-sm w-full sm:w-auto">
                Hiring? Post Jobs Free
              </button>
              <Link to="/contact" className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:border-blue-400 transition-colors w-full sm:w-auto">
                Contact Our Team
              </Link>
            </div>
          </div>

          <div className="flex-1 w-full pr-2 pb-2 sm:pr-4 sm:pb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-600 rounded-3xl sm:rounded-[2rem] transform translate-x-2 translate-y-2 sm:translate-x-4 sm:translate-y-4 opacity-20"></div>
              <img
                src="/team-collaboration.webp"
                alt="Software engineers and recruiters collaborating at Shivani Technologies Chennai"
                width="800"
                height="450"
                loading="lazy"
                decoding="async"
                className="rounded-3xl sm:rounded-[2rem] w-full h-56 sm:h-80 md:h-[380px] object-cover relative z-10 shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions (Matches FAQPage JSON-LD) */}
      <section className="py-10 sm:py-16 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-4 transition-colors duration-300">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base mt-2">
              Quick answers for job seekers, freshers, and employers on Shivani Technologies.
            </p>
          </div>
          <div className="space-y-4">
            {HOME_FAQS.map((item) => (
              <div
                key={item.question}
                className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60"
              >
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
                  {item.question}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
