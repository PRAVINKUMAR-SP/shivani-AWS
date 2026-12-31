import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Home, Users, Briefcase, Settings, CheckCircle, Plus, Edit, Trash2, Download, Star, Mail, Phone, MapPin, Clock, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import CustomDropdown from '../components/CustomDropdown';
import DashboardSidebar from '../components/DashboardSidebar';
import Seo from '../components/Seo';
import PhoneInputWithCountry from '../components/PhoneInputWithCountry';
import { DashboardSkeleton } from '../components/PageLoader';
import { toast } from 'react-toastify';
import { getInitials, resolveAssetUrl, formatSalaryDisplay, formatPostedDate } from '../utils/helpers';
import { subscribeLiveSync } from '../utils/liveSync';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
      active
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 font-semibold'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
    }`}
  >
    <Icon className="w-5 h-5 shrink-0" />
    <span>{label}</span>
  </button>
);

const StatCard = ({ title, count, icon: Icon, iconColor, bgColor }) => (
  <div className="card p-3 sm:p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between group relative overflow-hidden gap-1.5 sm:gap-2 md:gap-6 text-center md:text-left">
    <div className={`absolute right-0 top-0 w-16 h-16 sm:w-20 sm:h-20 rounded-bl-full ${bgColor} opacity-25 group-hover:scale-125 transition-transform duration-500 origin-top-right pointer-events-none`}></div>
    <div className="relative z-10 w-full order-2 md:order-1">
      <h3 className="text-[11px] sm:text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium mb-0.5 leading-tight">{title}</h3>
      <div className="text-lg sm:text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">{count}</div>
    </div>
    <div className={`relative z-10 w-9 h-9 sm:w-12 sm:h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl flex items-center justify-center shrink-0 mx-auto md:mx-0 order-1 md:order-2 ${bgColor} ${iconColor} shadow-sm`}>
      <Icon className="w-4 h-4 sm:w-6 sm:h-6 md:w-8 md:h-8" />
    </div>
  </div>
);

const getDefaultDeadlineDate = () =>
  new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10);

const EmployerDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'Dashboard');
  const [jobs, setJobs] = useState(() => JSON.parse(sessionStorage.getItem('emp_jobs')) || []);
  const [applications, setApplications] = useState(() => JSON.parse(sessionStorage.getItem('emp_apps')) || []);
  const [stats, setStats] = useState(() => JSON.parse(sessionStorage.getItem('emp_stats')) || { activeListings: 0, totalApplications: 0 });
  const [filterJob, setFilterJob] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [editingJobId, setEditingJobId] = useState(null);
  const [newJob, setNewJob] = useState({
    title: '', company: user?.companyName || '', location: 'Chennai', salaryAmount: '', salaryType: 'LPA', type: 'Full-time', tags: '', expiresAt: getDefaultDeadlineDate()
  });
  const [isLoading, setIsLoading] = useState(() => !sessionStorage.getItem('emp_jobs'));
  const [profile, setProfile] = useState({
    name: '', companyName: '', email: '', phoneNo: '', location: '', companyDescription: '', profilePicUrl: ''
  });
  const [profileMessage, setProfileMessage] = useState('');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('dashboard-sidebar-state', { detail: { open: isSidebarOpen } }));
  }, [isSidebarOpen]);

  useEffect(() => {
    const loadData = async (silent = false) => {
      if (!silent && !sessionStorage.getItem('emp_jobs')) setIsLoading(true);
      await Promise.all([
        fetchJobs(),
        fetchStats(),
        fetchApplications(),
        fetchProfile()
      ]);
      if (!silent) setIsLoading(false);
    };
    loadData(false);
    return subscribeLiveSync(() => loadData(true), { intervalMs: 25000, minGapMs: 1200 });
  }, []);

  useEffect(() => {
    const handleToggle = () => setIsSidebarOpen(prev => !prev);
    const handleNotifications = () => setActiveTab('Applicants');
    window.addEventListener('toggle-dashboard-sidebar', handleToggle);
    window.addEventListener('open-notifications', handleNotifications);
    return () => {
      window.removeEventListener('toggle-dashboard-sidebar', handleToggle);
      window.removeEventListener('open-notifications', handleNotifications);
    };
  }, []);

  useEffect(() => {
    if (window.scrollY > 40) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab]);

  const selectTab = (tab) => {
    setActiveTab(tab);
    setIsSidebarOpen(false);
    if (searchParams.get('tab')) {
      setSearchParams({});
    }
  };

  const openNewJobForm = () => {
    setEditingJobId(null);
    setNewJob({ title: '', company: user?.companyName || '', location: 'Chennai', salaryAmount: '', salaryType: 'LPA', type: 'Full-time', tags: '', expiresAt: getDefaultDeadlineDate() });
    selectTab('Post a Job');
  };

  const fetchApplications = async () => {
    try {
      const res = await axios.get('/api/applications/employer');
      setApplications(res.data);
      sessionStorage.setItem('emp_apps', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching applications:", err);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await axios.get('/api/users/profile');
      if (res.data) setProfile(res.data);
    } catch (err) {
      console.error("Error fetching profile:", err);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await axios.get('/api/jobs/employer');
      setJobs(res.data);
      sessionStorage.setItem('emp_jobs', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching jobs:", err);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/jobs/employer/stats');
      setStats(res.data);
      sessionStorage.setItem('emp_stats', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    try {
      const jobData = {
        title: newJob.title,
        company: newJob.company || user?.companyName || 'Unknown',
        location: newJob.location,
        salary: `${newJob.salaryAmount} ${newJob.salaryType}`,
        type: newJob.type,
        tags: newJob.tags ? newJob.tags.split(',').map(tag => tag.trim()) : [],
        expiresAt: newJob.expiresAt ? `${newJob.expiresAt}T23:59:59` : null,
        active: true
      };

      if (editingJobId) {
        await axios.put(`/api/jobs/${editingJobId}`, jobData);
        toast.success('Job updated successfully!');
      } else {
        await axios.post('/api/jobs', jobData);
        toast.success('Job published successfully!');
      }

      setEditingJobId(null);
      setNewJob({ title: '', company: user?.companyName || '', location: 'Chennai', salaryAmount: '', salaryType: 'LPA', type: 'Full-time', tags: '', expiresAt: getDefaultDeadlineDate() });
      fetchJobs();
      fetchStats();
      selectTab('My Listings');
    } catch {
      toast.error('Failed to post/update job. Make sure you are logged in as an Employer.');
    }
  };

  const handleEditJob = (job) => {
    const salaryParts = job.salary ? job.salary.split(' ') : [];
    const amount = salaryParts[0] || '';
    const type = salaryParts[1] || 'LPA';

    setNewJob({
      title: job.title,
      company: job.company,
      location: job.location,
      salaryAmount: amount,
      salaryType: type,
      type: job.type,
      tags: job.tags ? job.tags.join(', ') : '',
      expiresAt: job.expiresAt ? String(job.expiresAt).substring(0, 10) : getDefaultDeadlineDate()
    });
    setEditingJobId(job.id);
    selectTab('Post a Job');
  };

  const handleDeleteJob = async (id) => {
    if (!window.confirm("Are you sure you want to delete this job?")) return;
    try {
      await axios.delete(`/api/jobs/${id}`);
      toast.success("Job deleted.");
      fetchJobs();
      fetchStats();
    } catch (err) {
      console.error("Failed to delete job", err);
      toast.error("Failed to delete job.");
    }
  };

  const handleUpdateStatus = async (appId, status) => {
    try {
      await axios.put(`/api/applications/${appId}/status?status=${status}`);
      fetchApplications();
      fetchStats();
      toast.success(`Applicant marked as ${status}`);
    } catch (err) {
      console.error("Error updating status:", err);
      toast.error("Failed to update status");
    }
  };

  const exportToExcel = () => {
    if (applications.length === 0) {
      toast.info('No applicants available to export.');
      return;
    }
    const headers = ['NO', 'Name', 'Email', 'Mobile No', 'Place', 'Job Title', 'Resume Link'];
    const csvRows = [headers.join(',')];

    applications.forEach((app, index) => {
      const row = [
        index + 1,
        `"${app.seeker?.name || ''}"`,
        `"${app.seeker?.email || ''}"`,
        `"${app.seeker?.phoneNo || ''}"`,
        `"${app.seeker?.location || ''}"`,
        `"${app.job?.title || ''}"`,
        `"${app.seeker?.resumeUrl ? app.seeker.resumeUrl : ''}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvData = csvRows.join('\n');
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employer_applicants.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Applicants exported to CSV!');
  };

  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  return (
    <div className="flex min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300 pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0">
      <Seo
        title="Employer Dashboard | Shivani Technologies"
        description="Manage job postings, review applicants, and hire candidates on Shivani Technologies."
        path="/employer"
        noindex={true}
      />
      <DashboardSidebar
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
        title="Employer Menu"
        onLogout={logout}
      >
        <div className="space-y-1 mb-6">
          <SidebarItem icon={Home} label="Dashboard" active={activeTab === 'Dashboard'} onClick={() => selectTab('Dashboard')} />
          <SidebarItem icon={Plus} label="Post a Job" active={activeTab === 'Post a Job'} onClick={openNewJobForm} />
          <SidebarItem icon={Briefcase} label="My Listings" active={activeTab === 'My Listings'} onClick={() => selectTab('My Listings')} />
          <SidebarItem icon={Users} label="Applicants" active={activeTab === 'Applicants'} onClick={() => selectTab('Applicants')} />
          <SidebarItem icon={Settings} label="Profile" active={activeTab === 'Profile'} onClick={() => selectTab('Profile')} />
        </div>

      </DashboardSidebar>

      {/* Main Content */}
      <main className="flex-1 min-w-0 w-full lg:ml-64 p-4 md:p-8 overflow-x-hidden">
        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <div key={activeTab} className="animate-page-enter">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 sm:mb-8 gap-3 sm:gap-4">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <CheckCircle className="w-6 h-6 md:w-8 md:h-8 text-blue-600 dark:text-blue-400 shrink-0" />
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">Employer Dashboard</h1>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm md:text-base">
                  Welcome back, <span className="capitalize font-medium">{user?.name || user?.email?.split('@')[0]}</span>. Manage your job listings.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewJobForm}
                className="btn-primary whitespace-nowrap text-sm px-4 py-2.5 md:px-6 md:py-3 w-full sm:w-auto"
              >
                <Plus className="w-4 h-4 md:w-5 md:h-5 mr-1.5" />
                Post Job
              </button>
            </div>

            {activeTab === 'Dashboard' && (
              <>
                {/* Stats Grid (3 columns compact on mobile) */}
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
                  <StatCard title="Active Jobs" count={stats.activeListings} icon={Briefcase} bgColor="bg-purple-50 dark:bg-purple-900/30" iconColor="text-purple-600 dark:text-purple-400" />
                  <StatCard title="Applicants" count={stats.totalApplications} icon={Users} bgColor="bg-blue-50 dark:bg-blue-900/30" iconColor="text-blue-600 dark:text-blue-400" />
                  <StatCard title="Shortlisted" count={stats.shortlistedCount || 0} icon={Star} bgColor="bg-orange-50 dark:bg-orange-900/30" iconColor="text-orange-600 dark:text-orange-400" />
                </div>

                {jobs.length === 0 ? (
                  <div className="card p-8 sm:p-12 flex flex-col items-center justify-center text-center mt-4">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Ready to hire?</h3>
                    <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md text-sm sm:text-base">You haven't posted any jobs yet. Create your first listing to start receiving applications.</p>
                    <button
                      type="button"
                      onClick={openNewJobForm}
                      className="btn-primary py-2.5 px-6 inline-flex items-center gap-2 text-sm"
                    >
                      <Plus className="w-5 h-5" />
                      Create Job Listing
                    </button>
                  </div>
                ) : (
                  <div className="card overflow-hidden">
                    <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Recent Job Listings</h2>
                      <button type="button" onClick={() => selectTab('My Listings')} className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline px-3 py-1.5 min-h-[38px] inline-flex items-center rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20">
                        View all
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-700/80">
                      {jobs.slice(0, 5).map(job => (
                        <div key={job.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">{job.title}</h3>
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-600">
                                {job.type || 'Full-time'}
                              </span>
                            </div>
                            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span className="inline-flex items-center gap-1 capitalize"><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {job.location}</span>
                              <span className="font-semibold text-slate-800 dark:text-slate-200">{formatSalaryDisplay(job.salary)}</span>
                              <span className="inline-flex items-center gap-1 text-slate-400 text-xs"><Clock className="w-3 h-3" /> {formatPostedDate(job.postedAt)}</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-2.5 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-700/60 shrink-0">
                            <button type="button" onClick={() => handleEditJob(job)} aria-label="Edit Job" className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-xl transition-colors" title="Edit Job"><Edit className="w-4 h-4" /></button>
                            <button type="button" onClick={() => handleDeleteJob(job.id)} aria-label="Delete Job" className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-xl transition-colors" title="Delete Job"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'Post a Job' && (
              <div className="card p-4 sm:p-8 mb-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-5 sm:mb-6">
                  {editingJobId ? 'Edit Job Listing' : 'Create a New Job Listing'}
                </h2>
                <form onSubmit={handlePostJob} className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Job Title</label>
                    <input type="text" required value={newJob.title} onChange={e => setNewJob({ ...newJob, title: e.target.value })} className="input-field" placeholder="e.g. React Developer" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Company Name</label>
                    <input type="text" required value={newJob.company} onChange={e => setNewJob({ ...newJob, company: e.target.value })} className="input-field" placeholder="Your Company Name" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Location</label>
                    <CustomDropdown
                      value={newJob.location}
                      onChange={val => setNewJob({ ...newJob, location: val })}
                      options={[
                        { value: 'Chennai', label: 'Chennai (All Locations)' },
                        { value: 'OMR, Chennai', label: 'OMR & Sholinganallur, Chennai' },
                        { value: 'Guindy, Chennai', label: 'Guindy & Ekkatuthangal, Chennai' },
                        { value: 'Velachery, Chennai', label: 'Velachery & Taramani, Chennai' },
                        { value: 'T. Nagar, Chennai', label: 'T. Nagar & Central Chennai' },
                        { value: 'Tambaram, Chennai', label: 'Tambaram & MEPZ SEZ, Chennai' },
                        { value: 'Ambattur, Chennai', label: 'Ambattur IT Park, Chennai' },
                        { value: 'Villivakkam, Chennai', label: 'Villivakkam & Padi, Chennai' },
                        { value: 'Coimbatore', label: 'Coimbatore (Tamil Nadu)' },
                        { value: 'Madurai', label: 'Madurai (Tamil Nadu)' },
                        { value: 'Trichy', label: 'Trichy (Tamil Nadu)' },
                        { value: 'Bangalore', label: 'Bangalore (IT Hub)' },
                        { value: 'Hyderabad', label: 'Hyderabad (IT Hub)' },
                        { value: 'Pune', label: 'Pune (IT Hub)' },
                        { value: 'Mumbai', label: 'Mumbai (IT Hub)' },
                        { value: 'Noida', label: 'Noida (IT Hub)' },
                        { value: 'Gurgaon', label: 'Gurgaon (IT Hub)' },
                        { value: 'Remote', label: 'Remote' }
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Salary Range</label>
                    <div className="flex gap-2">
                      <input type="number" required value={newJob.salaryAmount} onChange={e => setNewJob({ ...newJob, salaryAmount: e.target.value })} className="input-field min-w-0 flex-1" placeholder="e.g. 5" />
                      <div className="w-28 sm:w-32 shrink-0">
                        <CustomDropdown
                          value={newJob.salaryType}
                          onChange={val => setNewJob({ ...newJob, salaryType: val })}
                          options={[
                            { value: 'LPA', label: 'LPA' },
                            { value: 'Monthly', label: 'Monthly' }
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Job Type</label>
                    <CustomDropdown
                      value={newJob.type}
                      onChange={val => setNewJob({ ...newJob, type: val })}
                      options={[
                        { value: 'Full-time', label: 'Full-time' },
                        { value: 'Part-time', label: 'Part-time' },
                        { value: 'Contract', label: 'Contract' },
                        { value: 'Internship', label: 'Internship' }
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Tags (comma separated)</label>
                    <input type="text" value={newJob.tags} onChange={e => setNewJob({ ...newJob, tags: e.target.value })} className="input-field" placeholder="React, Java, Full Stack" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Application Deadline (Expiry Date)</label>
                    <input
                      type="date"
                      value={newJob.expiresAt || ''}
                      min={new Date().toISOString().substring(0, 10)}
                      onChange={e => setNewJob({ ...newJob, expiresAt: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div className="md:col-span-2 pt-2">
                    <button type="submit" className="btn-primary px-8 w-full sm:w-auto">
                      {editingJobId ? 'Update Job' : 'Publish Job'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'My Listings' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">All Job Listings</h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-700/80">
                  {jobs.map(job => {
                    const appCount = applications.filter(app => app.job?.id === job.id).length;
                    const visibleTags = Array.isArray(job.tags) ? job.tags.filter(Boolean).slice(0, 3) : [];
                    const isExpired = job.active === false || (job.expiresAt && new Date(job.expiresAt) < new Date());
                    return (
                      <div key={job.id} className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-all gap-4">
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">{job.title}</h3>
                            <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-600">{job.type || 'Full-time'}</span>
                            <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border ${isExpired ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200/70 dark:border-red-800/50' : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50'}`}>
                              {isExpired ? 'Expired' : 'Active'}
                            </span>
                            {job.expiresAt && (
                              <span className="text-xs text-slate-400">
                                Closes {String(job.expiresAt).substring(0, 10)}
                              </span>
                            )}
                          </div>
                          <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-2">
                            <span className="flex items-center gap-1.5 capitalize"><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {job.location}</span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{formatSalaryDisplay(job.salary)}</span>
                            <span className="flex items-center gap-1 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 border border-blue-200/60 dark:border-blue-800/50 px-2.5 py-0.5 rounded-md font-semibold"><Users className="w-3.5 h-3.5" /> {appCount} Applicants</span>
                            <span className="flex items-center gap-1 text-xs text-slate-400"><Clock className="w-3.5 h-3.5" /> {formatPostedDate(job.postedAt)}</span>
                          </div>
                          {visibleTags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {visibleTags.map((tag, idx) => (
                                <span key={idx} className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium">
                                  {tag}
                                </span>
                              ))}
                              {job.tags.length > 3 && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400 text-xs font-medium">+{job.tags.length - 3}</span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end border-t sm:border-0 pt-3 sm:pt-0 border-slate-100 dark:border-slate-700/60 shrink-0">
                          <button type="button" onClick={() => handleEditJob(job)} className="flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-4 py-2 min-h-[42px] text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-xl transition-colors" title="Edit Job">
                            <Edit className="w-4 h-4" /> Edit
                          </button>
                          <button type="button" onClick={() => handleDeleteJob(job.id)} className="flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-4 py-2 min-h-[42px] text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-xl transition-colors" title="Delete Job">
                            <Trash2 className="w-4 h-4" /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {jobs.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                      <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-5">
                        <Briefcase className="w-9 h-9 text-blue-500" />
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No jobs posted yet</h3>
                      <p className="text-slate-500 dark:text-slate-400 max-w-sm mb-6 text-sm">
                        You haven't posted any jobs. Create your first job listing to start receiving applications from top talent.
                      </p>
                      <button type="button" onClick={openNewJobForm} className="btn-primary py-2.5 px-6 text-sm flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Post a Job Now
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'Applicants' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 sm:gap-4">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Recent Applications</h2>
                  <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
                    <div className="w-full sm:w-[160px]">
                      <CustomDropdown
                        value={filterJob}
                        onChange={setFilterJob}
                        options={[
                          { value: '', label: 'All Jobs' },
                          ...[...new Set(applications.map(app => app.job?.title).filter(Boolean))].map(title => ({ value: title, label: title }))
                        ]}
                      />
                    </div>
                    <div className="w-full sm:w-[160px]">
                      <CustomDropdown
                        value={filterStatus}
                        onChange={setFilterStatus}
                        options={[
                          { value: '', label: 'All Statuses' },
                          { value: 'PENDING', label: 'PENDING' },
                          { value: 'RESUME VIEWED', label: 'RESUME VIEWED' },
                          { value: 'CONTACT VIEWED', label: 'CONTACT VIEWED' },
                          { value: 'SHORTLISTED', label: 'SHORTLISTED' },
                          { value: 'REJECTED', label: 'REJECTED' }
                        ]}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={exportToExcel}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 min-h-[42px] rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm w-full sm:w-auto"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-700/80">
                  {applications
                    .filter(app => !filterJob || app.job?.title === filterJob)
                    .filter(app => !filterStatus || app.status === filterStatus)
                    .map(app => (
                      <div key={app.id} className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors gap-4">
                        <div className="flex gap-3.5 items-start min-w-0 w-full">
                          <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold overflow-hidden border border-slate-100 dark:border-slate-600 flex-shrink-0">
                            {app.seeker?.profilePicUrl ? (
                              <img src={resolveAssetUrl(app.seeker.profilePicUrl)} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                              getInitials(app.seeker?.name || 'Applicant')
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white capitalize truncate">{app.seeker?.name || 'Applicant'}</h3>
                            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                              <span>Applied for: <span className="font-medium text-blue-600 dark:text-blue-400">{app.job?.title}</span></span>
                              {app.seeker?.email && <span className="flex items-center gap-1 break-all"><Mail className="w-3 h-3 shrink-0" /> {app.seeker.email}</span>}
                              {app.seeker?.phoneNo && <span className="flex items-center gap-1"><Phone className="w-3 h-3 shrink-0" /> {app.seeker.phoneNo}</span>}
                            </div>
                            {(app.seeker?.collegeName || app.seeker?.skills) && (
                              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                                {app.seeker?.collegeName && <span className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md">{app.seeker.collegeName}</span>}
                                {app.seeker?.skills && <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-2 py-1 rounded-md font-medium">Skills: {app.seeker.skills}</span>}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="w-full sm:w-auto flex flex-col sm:items-end items-stretch pt-3 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-700/60 shrink-0">
                          <div className="w-full sm:w-[170px] mb-2">
                            <CustomDropdown
                              options={[
                                { value: 'PENDING', label: 'PENDING' },
                                { value: 'RESUME VIEWED', label: 'RESUME VIEWED' },
                                { value: 'CONTACT VIEWED', label: 'CONTACT VIEWED' },
                                { value: 'SHORTLISTED', label: 'SHORTLISTED' },
                                { value: 'REJECTED', label: 'REJECTED' }
                              ]}
                              value={app.status || 'PENDING'}
                              colorMap={{
                                'PENDING': 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300 border-transparent',
                                'RESUME VIEWED': 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-transparent',
                                'CONTACT VIEWED': 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border-transparent',
                                'SHORTLISTED': 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 border-transparent',
                                'REJECTED': 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-transparent'
                              }}
                              onChange={(newStatus) => handleUpdateStatus(app.id, newStatus)}
                            />
                          </div>
                          <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 mt-1">
                            {app.seeker?.resumeUrl && (
                              <a
                                href={resolveAssetUrl(app.seeker.resumeUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-blue-50 dark:bg-blue-900/30 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-semibold transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5" /> Download Resume
                              </a>
                            )}
                            <div className="text-xs text-slate-400">
                              {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'Recently'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  {applications.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                      <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-5">
                        <Users className="w-9 h-9 text-blue-500" />
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No applications yet</h3>
                      <p className="text-slate-500 dark:text-slate-400 max-w-sm text-sm">
                        Applications for your job postings will appear here. Make sure your job descriptions are detailed and attractive to candidates!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'Profile' && (
              <div className="card p-4 sm:p-8 max-w-4xl">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-5 sm:mb-6">Company Profile</h2>
                {profileMessage && (
                  <div className="mb-6 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800/50 px-4 py-3 rounded-xl flex items-center gap-2 text-sm">
                    <CheckCircle className="w-5 h-5 shrink-0" />
                    {profileMessage}
                  </div>
                )}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await axios.put('/api/users/profile', profile);
                      setProfileMessage('Profile updated successfully!');
                      toast.success('Company profile updated successfully!');
                      setTimeout(() => setProfileMessage(''), 3000);
                    } catch {
                      toast.error('Failed to update profile');
                    }
                  }}
                  className="space-y-6"
                >
                  <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start">
                    <div className="w-full md:w-1/3 flex flex-col items-center">
                      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-600 relative group cursor-pointer">
                        {profile.profilePicUrl ? (
                          <img src={resolveAssetUrl(profile.profilePicUrl)} alt="Company Logo" className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 w-full h-full flex flex-col items-center justify-center font-bold text-3xl sm:text-4xl uppercase">
                            {getInitials(profile.name || profile.companyName || 'Employer')}
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 absolute bottom-3 capitalize">Click to upload</span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          onChange={async (e) => {
                            const file = e.target.files[0];
                            if (!file) return;
                            const formData = new FormData();
                            formData.append('file', file);
                            try {
                              const res = await axios.post('/api/upload/profile-pic', formData);
                              setProfile({ ...profile, profilePicUrl: res.data.url });
                              toast.success('Logo uploaded!');
                            } catch {
                              toast.error('Failed to upload picture');
                            }
                          }}
                        />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 text-center">JPG, PNG or GIF (Max 5MB)</p>
                    </div>

                    <div className="w-full md:w-2/3 space-y-4 sm:space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Company Name</label>
                          <input type="text" value={profile.companyName || ''} onChange={e => setProfile({ ...profile, companyName: e.target.value })} className="input-field" required />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Employer Name</label>
                          <input type="text" value={profile.name || ''} onChange={e => setProfile({ ...profile, name: e.target.value })} className="input-field" required />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Email</label>
                          <input type="email" value={profile.email || ''} readOnly className="input-field opacity-70 cursor-not-allowed" title="Email cannot be changed" />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Phone Number</label>
                          <PhoneInputWithCountry value={profile.phoneNo || ''} onChange={val => setProfile({ ...profile, phoneNo: val })} />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Location</label>
                          <input type="text" value={profile.location || ''} onChange={e => setProfile({ ...profile, location: e.target.value })} className="input-field" placeholder="e.g. Chennai, India" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Company Description</label>
                    <textarea value={profile.companyDescription || ''} onChange={e => setProfile({ ...profile, companyDescription: e.target.value })} rows="4" className="input-field resize-none"></textarea>
                  </div>
                  <button type="submit" className="btn-primary w-full sm:w-auto px-6">
                    Save Changes
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 z-50 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <div className="flex justify-between items-center h-16 px-1 sm:px-2">
          <button type="button" onClick={() => selectTab('Dashboard')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'Dashboard' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Home className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Home</span>
          </button>
          <button type="button" onClick={() => selectTab('My Listings')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'My Listings' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Briefcase className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Listings</span>
          </button>
          <button type="button" onClick={openNewJobForm} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'Post a Job' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Plus className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Post Job</span>
          </button>
          <button type="button" onClick={() => selectTab('Applicants')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'Applicants' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Users className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Applicants</span>
          </button>
          <button type="button" onClick={() => selectTab('Profile')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'Profile' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Settings className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default EmployerDashboard;
