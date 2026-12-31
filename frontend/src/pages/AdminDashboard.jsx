import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Home, Users, Briefcase, FileText, MessageSquare, Settings, CheckCircle, Shield, Trash2, Download, Activity, Mail, Menu, Database, Globe } from 'lucide-react';
import AdminSeoAuthorityPanel from '../components/AdminSeoAuthorityPanel';
import CustomDropdown from '../components/CustomDropdown';
import DashboardSidebar from '../components/DashboardSidebar';
import Seo from '../components/Seo';
import { DashboardSkeleton } from '../components/PageLoader';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'react-toastify';
import { getInitials, resolveAssetUrl } from '../utils/helpers';
import { subscribeLiveSync } from '../utils/liveSync';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
      active
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 font-semibold'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
    }`}
  >
    <Icon className="w-5 h-5 shrink-0" />
    <span>{label}</span>
  </button>
);

const StatCard = ({ title, count, icon: Icon, iconColor, bgColor, className = '' }) => (
  <div className={`card p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-0 group relative overflow-hidden ${className}`}>
    <div className={`absolute right-0 top-0 w-16 h-16 sm:w-20 sm:h-20 rounded-bl-full ${bgColor} opacity-25 group-hover:scale-125 transition-transform duration-500 origin-top-right pointer-events-none`}></div>
    <div className="relative z-10">
      <h3 className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mb-0.5 sm:mb-1">{title}</h3>
      <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{count}</div>
    </div>
    <div className={`relative z-10 w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center ${bgColor} ${iconColor} dark:opacity-90 shadow-sm`}>
      <Icon className="w-5 h-5 sm:w-7 sm:h-7" />
    </div>
  </div>
);

const AVATAR_BG_COLORS = [
  'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
];

const statusBadgeClass = (status) => {
  if (status === 'PENDING') return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300';
  if (status === 'RESUME VIEWED') return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300';
  if (status === 'CONTACT VIEWED') return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300';
  if (status === 'SHORTLISTED') return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300';
  if (status === 'REJECTED') return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
  return 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200';
};

const processGraphData = (data) => {
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  const dailyMap = {};
  const dailyOrder = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dailyMap[label] = { name: label, jobs: 0, applications: 0, users: 0, dateKey: d.toDateString() };
    dailyOrder.push(label);
  }

  const monthlyMap = {};
  const monthlyOrder = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    monthlyMap[label] = { name: label, jobs: 0, applications: 0, users: 0, monthKey: `${d.getFullYear()}-${d.getMonth()}` };
    monthlyOrder.push(label);
  }

  const yearlyMap = {};
  const yearlyOrder = [];
  for (let i = 4; i >= 0; i--) {
    const year = now.getFullYear() - i;
    yearlyMap[year] = { name: year.toString(), jobs: 0, applications: 0, users: 0 };
    yearlyOrder.push(year);
  }

  const addCounts = (array, type) => {
    if (!array) return;
    array.forEach(dateStr => {
      const d = new Date(dateStr);
      const diffDays = Math.floor((endOfToday - d) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays < 7) {
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (dailyMap[label]) dailyMap[label][type]++;
      }

      const monthDiff = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
      if (monthDiff >= 0 && monthDiff < 7) {
        const label = d.toLocaleDateString('en-US', { month: 'short' });
        if (monthlyMap[label]) monthlyMap[label][type]++;
      }

      const year = d.getFullYear();
      if (yearlyMap[year]) {
        yearlyMap[year][type]++;
      }
    });
  };

  addCounts(data.jobs, 'jobs');
  addCounts(data.applications, 'applications');
  addCounts(data.users, 'users');

  return {
    'Daily': dailyOrder.map(k => dailyMap[k]),
    'Monthly': monthlyOrder.map(k => monthlyMap[k]),
    'Yearly': yearlyOrder.map(k => yearlyMap[k])
  };
};

const AdminDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'overview');
  const [stats, setStats] = useState(() => JSON.parse(sessionStorage.getItem('admin_stats')) || {
    totalUsers: 0,
    totalSeekers: 0,
    totalEmployers: 0,
    totalJobs: 0,
    totalApplications: 0
  });
  const [usersList, setUsersList] = useState(() => JSON.parse(sessionStorage.getItem('admin_users')) || []);
  const [employersList, setEmployersList] = useState(() => JSON.parse(sessionStorage.getItem('admin_employers')) || []);
  const [jobsList, setJobsList] = useState(() => JSON.parse(sessionStorage.getItem('admin_jobs')) || []);
  const [applicantsList, setApplicantsList] = useState(() => JSON.parse(sessionStorage.getItem('admin_applicants')) || []);
  const [testResults, setTestResults] = useState(() => JSON.parse(sessionStorage.getItem('admin_tests')) || []);
  const [messagesList, setMessagesList] = useState(() => JSON.parse(sessionStorage.getItem('admin_messages')) || []);
  const [mailHistory, setMailHistory] = useState([]);
  const [mailForm, setMailForm] = useState({ to: '', subject: '', content: '' });
  const [isSendingMail, setIsSendingMail] = useState(false);
  const [systemHealth, setSystemHealth] = useState(null);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [backupStatus, setBackupStatus] = useState(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState('All Roles');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [timeRange, setTimeRange] = useState('Daily');
  const [chartData, setChartData] = useState(() => JSON.parse(sessionStorage.getItem('admin_chart')) || {
    'Daily': [],
    'Monthly': [],
    'Yearly': []
  });
  const [jobTitleFilter, setJobTitleFilter] = useState('');
  const [isLoading, setIsLoading] = useState(() => !sessionStorage.getItem('admin_stats'));

  const fetchJobs = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/jobs');
      setJobsList(res.data);
      sessionStorage.setItem('admin_jobs', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching jobs:", err);
    }
  }, []);

  const fetchApplicants = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/applications');
      setApplicantsList(res.data);
      sessionStorage.setItem('admin_applicants', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching applicants:", err);
    }
  }, []);

  const fetchTestResults = useCallback(async () => {
    try {
      const res = await axios.get('/api/test/results');
      setTestResults(res.data);
      sessionStorage.setItem('admin_tests', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching test results:", err);
    }
  }, []);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/messages');
      setMessagesList(res.data);
      sessionStorage.setItem('admin_messages', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  }, []);

  const fetchMailHistory = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/mail/history');
      setMailHistory(res.data);
    } catch (err) {
      console.error("Error fetching mail history:", err);
    }
  }, []);

  const fetchGraphStats = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/graph-stats');
      const processed = processGraphData(res.data);
      setChartData(processed);
      sessionStorage.setItem('admin_chart', JSON.stringify(processed));
    } catch (err) {
      console.error("Error fetching graph stats:", err);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/stats');
      setStats(res.data);
      sessionStorage.setItem('admin_stats', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/users');
      setUsersList(res.data);
      sessionStorage.setItem('admin_users', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching users:", err);
    }
  }, []);

  const fetchEmployers = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/employers');
      setEmployersList(res.data);
      sessionStorage.setItem('admin_employers', JSON.stringify(res.data));
    } catch (err) {
      console.error("Error fetching employers:", err);
    }
  }, []);

  const fetchSystemSettings = useCallback(async () => {
    try {
      const [healthRes, backupRes] = await Promise.all([
        axios.get('/api/admin/settings/health'),
        axios.get('/api/admin/settings/backup-status').catch(() => ({ data: null }))
      ]);
      setSystemHealth(healthRes.data);
      setMaintenanceMode(healthRes.data.maintenanceMode);
      if (backupRes?.data) {
        setBackupStatus(backupRes.data);
      }
    } catch (err) {
      console.error("Error fetching system health:", err);
    }
  }, []);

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
    const handleToggle = () => setIsSidebarOpen(prev => !prev);
    const handleNotifications = () => setActiveTab('messages');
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

  useEffect(() => {
    const loadData = async (silent = false) => {
      const needsLoading =
        (activeTab === 'overview' && !sessionStorage.getItem('admin_stats')) ||
        (activeTab === 'users' && !sessionStorage.getItem('admin_users')) ||
        (activeTab === 'jobs' && !sessionStorage.getItem('admin_jobs')) ||
        (activeTab === 'applicants' && !sessionStorage.getItem('admin_applicants')) ||
        (activeTab === 'test_results' && !sessionStorage.getItem('admin_tests')) ||
        (activeTab === 'messages' && !sessionStorage.getItem('admin_messages'));

      if (!silent && needsLoading) {
        setIsLoading(true);
      }

      await Promise.all([
        activeTab === 'overview' ? Promise.all([fetchStats(), fetchGraphStats()]) : Promise.resolve(),
        activeTab === 'users' ? fetchUsers() : Promise.resolve(),
        activeTab === 'employers' ? fetchEmployers() : Promise.resolve(),
        activeTab === 'jobs' ? fetchJobs() : Promise.resolve(),
        activeTab === 'applicants' ? fetchApplicants() : Promise.resolve(),
        activeTab === 'test_results' ? fetchTestResults() : Promise.resolve(),
        activeTab === 'messages' ? fetchMessages() : Promise.resolve(),
        activeTab === 'mail' ? Promise.all([fetchMailHistory(), fetchUsers()]) : Promise.resolve(),
        activeTab === 'settings' ? fetchSystemSettings() : Promise.resolve()
      ]);

      if (!silent) {
        setIsLoading(false);
      }
    };
    loadData(false);
    return subscribeLiveSync(() => loadData(true), { intervalMs: 25000, minGapMs: 1200 });
  }, [activeTab, fetchStats, fetchGraphStats, fetchUsers, fetchEmployers, fetchJobs, fetchApplicants, fetchTestResults, fetchMessages, fetchMailHistory, fetchSystemSettings]);

  const selectTab = (tab) => {
    setActiveTab(tab);
    setIsSidebarOpen(false);
    if (searchParams.get('tab')) {
      setSearchParams({});
    }
  };

  const sendAdminMail = async (e) => {
    e.preventDefault();
    if (!mailForm.to || !mailForm.subject || !mailForm.content) {
      toast.error("Please fill all fields");
      return;
    }
    setIsSendingMail(true);
    try {
      await axios.post('/api/admin/mail/send', mailForm);
      toast.success("Email sent successfully!");
      setMailForm({ to: '', subject: '', content: '' });
      fetchMailHistory();
    } catch (err) {
      console.error("Error sending mail:", err);
      toast.error("Failed to send email");
    } finally {
      setIsSendingMail(false);
    }
  };

  const toggleMaintenance = async () => {
    try {
      const res = await axios.post('/api/admin/settings/maintenance', { enabled: !maintenanceMode });
      setMaintenanceMode(res.data.maintenanceMode);
      toast[res.data.maintenanceMode ? 'warning' : 'success'](
        res.data.maintenanceMode ? 'Maintenance mode enabled.' : 'Maintenance mode disabled.'
      );
      fetchSystemSettings();
    } catch (err) {
      console.error("Error toggling maintenance mode:", err);
      toast.error("Failed to update maintenance mode");
    }
  };

  const handleMongoBackup = async () => {
    if (isBackingUp) return;
    setIsBackingUp(true);
    try {
      const res = await axios.post('/api/admin/settings/backup-mongodb');
      setBackupStatus(res.data);
      const total = Object.values(res.data?.lastCounts || {}).reduce((acc, n) => acc + Number(n || 0), 0);
      toast.success(`Backup completed to ${res.data?.database || 'Shivani-db'} (${total} records)!`);
    } catch (err) {
      const msg = err?.response?.data?.error || 'MongoDB backup failed. Check MONGODB_URI configuration.';
      toast.error(msg);
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Are you sure you want to delete user ${u.email}?`)) return;
    try {
      await axios.delete(`/api/admin/users/${u.id}`);
      toast.success(`User ${u.email} deleted.`);
      fetchUsers();
      fetchStats();
      fetchGraphStats();
    } catch {
      toast.error("Failed to delete user.");
    }
  };

  const handleUpdateUserRole = async (u, newRole) => {
    try {
      await axios.put(`/api/admin/users/${u.id}/role?newRole=${newRole}`);
      toast.success(`Updated ${u.name || u.email} role to ${newRole}.`);
      fetchUsers();
    } catch {
      toast.error("Failed to update user role.");
    }
  };

  const handleDeleteEmployer = async (emp) => {
    if (!window.confirm(`Are you sure you want to remove employer ${emp.companyName}?`)) return;
    try {
      await axios.delete(`/api/admin/users/${emp.id}`);
      toast.success(`Employer ${emp.companyName || emp.email} removed.`);
      fetchEmployers();
    } catch {
      toast.error("Failed to remove employer");
    }
  };

  const handleUpdateEmployerStatus = async (emp, newStatus) => {
    try {
      const isApp = newStatus === 'APPROVED';
      await axios.put(`/api/admin/employers/${emp.id}/status?isApproved=${isApp}&status=${newStatus}`);
      toast.success(`${emp.companyName || 'Employer'} marked as ${newStatus}.`);
      fetchEmployers();
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteJob = async (job) => {
    if (!window.confirm(`Are you sure you want to delete the job: ${job.title}?`)) return;
    try {
      await axios.delete(`/api/admin/jobs/${job.id}`);
      toast.success(`Deleted job "${job.title}".`);
      fetchJobs();
      fetchStats();
      fetchGraphStats();
    } catch {
      toast.error("Failed to delete job.");
    }
  };

  const exportToExcel = () => {
    const headers = ['NO', 'Name', 'Email', 'Mobile No', 'Place', 'Job Title', 'Resume Link'];
    const csvRows = [headers.join(',')];

    applicantsList.forEach((app, index) => {
      const row = [
        index + 1,
        `"${app.seekerName || ''}"`,
        `"${app.seekerEmail || ''}"`,
        `"${app.seekerPhone || ''}"`,
        `"${app.seekerLocation || ''}"`,
        `"${app.jobTitle || ''}"`,
        `"${app.resumeUrl ? app.resumeUrl : ''}"`
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'applicants.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Applicants exported to CSV!');
  };

  const exportUsersToExcel = async () => {
    let currentTestResults = testResults;
    if (currentTestResults.length === 0) {
      try {
        const res = await axios.get('/api/test/results');
        currentTestResults = res.data;
        setTestResults(res.data);
        sessionStorage.setItem('admin_tests', JSON.stringify(res.data));
      } catch (err) {
        console.error("Error fetching test results for export:", err);
      }
    }

    const headers = ['NO', 'Name', 'Email', 'Phone', 'Role', 'Test Title', 'Test Result', 'Resume URL'];
    const csvRows = [headers.join(',')];

    const usersToExport = selectedUsers.length > 0
      ? usersList.filter(u => selectedUsers.includes(u.id))
      : usersList.filter(u => userRoleFilter === 'All Roles' || u.role === userRoleFilter);

    usersToExport.forEach((u, index) => {
      const userTests = currentTestResults.filter(tr => tr.email === u.email);
      let testScoreStr = 'N/A';
      let testTitleStr = 'N/A';
      if (userTests.length > 0) {
        testScoreStr = `${userTests[0].score}/${userTests[0].totalQuestions}`;
        testTitleStr = userTests[0].testTitle || 'General Test';
      }

      const phoneStr = u.phoneNo ? `="${u.phoneNo}"` : 'N/A';

      const row = [
        index + 1,
        `"${u.name || ''}"`,
        `"${u.email || ''}"`,
        `"${phoneStr}"`,
        `"${u.role || ''}"`,
        `"${testTitleStr}"`,
        `"${testScoreStr}"`,
        `"${u.resumeUrl ? u.resumeUrl : ''}"`
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'users.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Users exported to CSV!');
  };

  const exportEmployersToExcel = () => {
    const headers = ['NO', 'Name', 'Email', 'Phone', 'Company Name', 'Total Jobs', 'Shortlisted', 'Status'];
    const csvRows = [headers.join(',')];

    employersList.forEach((emp, index) => {
      const row = [
        index + 1,
        `"${emp.name || ''}"`,
        `"${emp.email || ''}"`,
        `="${emp.phoneNo || ''}"`,
        `"${emp.companyName || ''}"`,
        emp.totalJobs || 0,
        emp.shortlistedCount || 0,
        `"${emp.status ? emp.status : (emp.isApproved ? 'APPROVED' : 'PENDING')}"`
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employers.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Employers exported to CSV!');
  };

  const exportJobsToExcel = () => {
    const headers = ['NO', 'Job Title', 'Company', 'Employer Name', 'Date Posted', 'Applicants', 'Selected'];
    const csvRows = [headers.join(',')];

    const jobsToExport = jobTitleFilter
      ? jobsList.filter(j => (j.title || '').toLowerCase().includes(jobTitleFilter.toLowerCase()))
      : jobsList;

    jobsToExport.forEach((job, index) => {
      const dateObj = job.postedAt ? new Date(job.postedAt) : new Date();
      const row = [
        index + 1,
        `"${job.title || ''}"`,
        `"${job.company || ''}"`,
        `"${job.employerName || ''}"`,
        `"${dateObj.toLocaleDateString()}"`,
        job.applicantsCount || 0,
        job.selectedCount || 0
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'platform_jobs.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Jobs exported to CSV!');
  };

  const filteredUsers = usersList.filter(u => userRoleFilter === 'All Roles' || u.role === userRoleFilter);
  const filteredJobs = jobTitleFilter
    ? jobsList.filter(j => (j.title || '').toLowerCase().includes(jobTitleFilter.toLowerCase()))
    : jobsList;

  const isMoreTabActive = ['employers', 'test_results', 'messages', 'mail', 'seo', 'settings'].includes(activeTab);

  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  return (
    <div className="flex min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300 pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0">
      <Seo
        title="Admin Dashboard | Shivani Technologies"
        description="Platform administration console for Shivani Technologies."
        path="/admin"
        noindex={true}
      />
      <DashboardSidebar
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
        title="Admin Menu"
        onLogout={logout}
      >
        <div className="space-y-1 mb-6">
          <SidebarItem icon={Home} label="Admin Overview" active={activeTab === 'overview'} onClick={() => selectTab('overview')} />
          <SidebarItem icon={Users} label="Manage Users" active={activeTab === 'users'} onClick={() => selectTab('users')} />
          <SidebarItem icon={Briefcase} label="Employers" active={activeTab === 'employers'} onClick={() => selectTab('employers')} />
          <SidebarItem icon={Briefcase} label="Platform Jobs" active={activeTab === 'jobs'} onClick={() => selectTab('jobs')} />
          <SidebarItem icon={FileText} label="Applicants" active={activeTab === 'applicants'} onClick={() => selectTab('applicants')} />
          <SidebarItem icon={CheckCircle} label="Test Results" active={activeTab === 'test_results'} onClick={() => selectTab('test_results')} />
          <SidebarItem icon={MessageSquare} label="Messages" active={activeTab === 'messages'} onClick={() => selectTab('messages')} />
          <SidebarItem icon={Mail} label="Mail Inbox" active={activeTab === 'mail'} onClick={() => selectTab('mail')} />
          <SidebarItem icon={Globe} label="SEO Authority" active={activeTab === 'seo'} onClick={() => selectTab('seo')} />
          <SidebarItem icon={Settings} label="Settings" active={activeTab === 'settings'} onClick={() => selectTab('settings')} />
        </div>

      </DashboardSidebar>

      {/* Main Content */}
      <main className="flex-1 min-w-0 w-full lg:ml-64 p-4 md:p-8 overflow-x-hidden">
        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <div key={activeTab} className="animate-page-enter">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 sm:mb-8 gap-2">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <Shield className="w-6 h-6 md:w-8 md:h-8 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm md:text-base">Welcome System Administrator.</p>
              </div>
            </div>

            {activeTab === 'overview' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5 mb-6 sm:mb-8">
                  <StatCard title="Total Users" count={stats.totalUsers} icon={Users} bgColor="bg-blue-50 dark:bg-blue-900/30" iconColor="text-blue-600 dark:text-blue-400" />
                  <StatCard title="Job Seekers" count={stats.totalSeekers} icon={Users} bgColor="bg-yellow-50 dark:bg-yellow-900/30" iconColor="text-yellow-600 dark:text-yellow-400" />
                  <StatCard title="Employers" count={stats.totalEmployers} icon={Briefcase} bgColor="bg-green-50 dark:bg-green-900/30" iconColor="text-green-600 dark:text-green-400" />
                  <StatCard title="Job Listings" count={stats.totalJobs} icon={Briefcase} bgColor="bg-purple-50 dark:bg-purple-900/30" iconColor="text-purple-600 dark:text-purple-400" />
                  <StatCard title="Applications" count={stats.totalApplications} icon={FileText} bgColor="bg-pink-50 dark:bg-pink-900/30" iconColor="text-pink-600 dark:text-pink-400" className="col-span-2 sm:col-span-1" />
                </div>

                <div className="card p-4 sm:p-6 min-h-[340px] sm:min-h-[400px] flex flex-col">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-5 sm:mb-6">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Platform Growth</h2>
                      <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Visualizing user registrations and applications.</p>
                    </div>
                    <div className="flex bg-slate-100 dark:bg-slate-700/50 rounded-xl p-1 self-stretch sm:self-auto justify-center">
                      {['Daily', 'Monthly', 'Yearly'].map(range => (
                        <button
                          key={range}
                          type="button"
                          onClick={() => setTimeRange(range)}
                          className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                            timeRange === range ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {range}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="w-full h-[240px] sm:h-[340px] mt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData[timeRange]} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorJobs" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" opacity={0.4} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Area type="monotone" dataKey="applications" name="Applications" stroke="#ec4899" strokeWidth={3} fillOpacity={1} fill="url(#colorApps)" />
                        <Area type="monotone" dataKey="users" name="New Users" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
                        <Area type="monotone" dataKey="jobs" name="Job Postings" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorJobs)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'users' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/80 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">User Management</h2>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">View and manage all registered users.</p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-3 py-2.5 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="All Roles">All Roles</option>
                      <option value="SEEKER">Seekers</option>
                      <option value="EMPLOYER">Employers</option>
                      <option value="ADMIN">Admins</option>
                    </select>
                    <button
                      type="button"
                      onClick={exportUsersToExcel}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/80">
                  {filteredUsers.length > 0 && (
                    <div className="px-4 py-2.5 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between text-xs">
                      <label className="inline-flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300 min-h-[38px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={usersList.length > 0 && selectedUsers.length === usersList.length}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedUsers(usersList.map(u => u.id));
                            else setSelectedUsers([]);
                          }}
                          className="w-4 h-4 text-blue-600 rounded border-gray-300 cursor-pointer"
                        />
                        <span>Select all ({selectedUsers.length}/{usersList.length})</span>
                      </label>
                      {selectedUsers.length > 0 && (
                        <button type="button" onClick={() => setSelectedUsers([])} className="text-blue-600 dark:text-blue-400 font-semibold min-h-[38px] px-2">
                          Clear
                        </button>
                      )}
                    </div>
                  )}
                  {filteredUsers.map((u) => {
                    const initials = getInitials(u.name || "User");
                    const avatarColor = AVATAR_BG_COLORS[u.id % AVATAR_BG_COLORS.length];
                    return (
                      <div key={u.id} className={`p-4 space-y-3 ${selectedUsers.includes(u.id) ? 'bg-blue-50/70 dark:bg-blue-900/20' : ''}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <label className="p-2 -ml-2 flex items-center justify-center min-w-[40px] min-h-[40px] cursor-pointer shrink-0">
                              <input
                                type="checkbox"
                                checked={selectedUsers.includes(u.id)}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedUsers(prev => [...prev, u.id]);
                                  else setSelectedUsers(prev => prev.filter(id => id !== u.id));
                                }}
                                aria-label={`Select user ${u.email}`}
                                className="w-4 h-4 text-blue-600 rounded border-gray-300 cursor-pointer"
                              />
                            </label>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${avatarColor} overflow-hidden shrink-0`}>
                              {u.profilePicUrl ? <img src={resolveAssetUrl(u.profilePicUrl)} alt="Profile" className="w-full h-full object-cover" /> : initials}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white capitalize truncate">{u.name || "Anonymous User"}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 break-all">{u.email}</div>
                              <div className="text-xs text-slate-400 mt-0.5">{u.phoneNo || 'N/A'}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label="Delete User"
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 w-10 h-10 flex items-center justify-center rounded-xl shrink-0 transition-colors"
                            title="Delete User"
                            onClick={() => handleDeleteUser(u)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="pt-0.5">
                          <CustomDropdown
                            options={[
                              { value: 'SEEKER', label: 'SEEKER' },
                              { value: 'EMPLOYER', label: 'EMPLOYER' },
                              { value: 'ADMIN', label: 'ADMIN' }
                            ]}
                            value={u.role}
                            colorMap={{
                              'ADMIN': 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-700',
                              'EMPLOYER': 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700',
                              'SEEKER': 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700'
                            }}
                            onChange={(newRole) => handleUpdateUserRole(u, newRole)}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">No users found.</div>
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-center table-auto">
                    <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">
                          <input
                            type="checkbox"
                            checked={usersList.length > 0 && selectedUsers.length === usersList.length}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedUsers(usersList.map(u => u.id));
                              else setSelectedUsers([]);
                            }}
                            className="w-4 h-4 text-blue-600 rounded border-gray-300 cursor-pointer"
                          />
                        </th>
                        <th className="px-4 py-4 text-left font-bold whitespace-nowrap align-middle">Name</th>
                        <th className="px-4 py-4 text-left font-bold whitespace-nowrap align-middle">Email</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Phone</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Role</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 bg-white dark:bg-slate-800/40">
                      {filteredUsers.map((u) => {
                        const initials = getInitials(u.name || "User");
                        const avatarColor = AVATAR_BG_COLORS[u.id % AVATAR_BG_COLORS.length];
                        return (
                          <tr key={u.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors ${selectedUsers.includes(u.id) ? 'bg-blue-50/70 dark:bg-blue-900/20' : ''}`}>
                            <td className="px-4 py-4 text-center align-middle">
                              <input
                                type="checkbox"
                                checked={selectedUsers.includes(u.id)}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedUsers(prev => [...prev, u.id]);
                                  else setSelectedUsers(prev => prev.filter(id => id !== u.id));
                                }}
                                className="w-4 h-4 text-blue-600 rounded border-gray-300 cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${avatarColor} overflow-hidden shrink-0`}>
                                  {u.profilePicUrl ? <img src={resolveAssetUrl(u.profilePicUrl)} alt="Profile" className="w-full h-full object-cover" /> : initials}
                                </div>
                                <span className="font-semibold text-slate-900 dark:text-white capitalize">{u.name || "Anonymous User"}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-left align-middle text-slate-600 dark:text-slate-300 text-sm">
                              <div className="flex items-center gap-2">
                                <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
                                <span>{u.email}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-slate-500 dark:text-slate-400 text-sm">
                              {u.phoneNo || <span className="text-slate-400 italic">N/A</span>}
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <div className="w-32 mx-auto">
                                <CustomDropdown
                                  options={[
                                    { value: 'SEEKER', label: 'SEEKER' },
                                    { value: 'EMPLOYER', label: 'EMPLOYER' },
                                    { value: 'ADMIN', label: 'ADMIN' }
                                  ]}
                                  value={u.role}
                                  colorMap={{
                                    'ADMIN': 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-700',
                                    'EMPLOYER': 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700',
                                    'SEEKER': 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700'
                                  }}
                                  onChange={(newRole) => handleUpdateUserRole(u, newRole)}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <button
                                type="button"
                                className="text-slate-400 hover:text-red-600 transition-colors p-1.5"
                                title="Delete User"
                                onClick={() => handleDeleteUser(u)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan="6" className="px-6 py-16 text-center text-slate-500 dark:text-slate-400">No users found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'employers' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/80 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Employer Approvals &amp; Management</h2>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">Review pending employers and manage registered companies.</p>
                  </div>
                  <button
                    type="button"
                    onClick={exportEmployersToExcel}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/80">
                  {employersList.map((emp) => {
                    const initials = getInitials(emp.name || "Employer");
                    const avatarColor = AVATAR_BG_COLORS[(emp.id || 0) % AVATAR_BG_COLORS.length];
                    return (
                      <div key={emp.id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${avatarColor} overflow-hidden shrink-0`}>
                              {emp.profilePicUrl ? <img src={resolveAssetUrl(emp.profilePicUrl)} alt="Profile" className="w-full h-full object-cover" /> : initials}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white capitalize truncate">{emp.companyName || "N/A"}</div>
                              <div className="text-xs font-medium text-slate-600 dark:text-slate-300 capitalize">{emp.name || "N/A"}</div>
                              <div className="text-xs text-slate-400 break-all">{emp.email} • {emp.phoneNo || "N/A"}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label="Delete Employer"
                            onClick={() => handleDeleteEmployer(emp)}
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 w-10 h-10 flex items-center justify-center rounded-xl shrink-0 transition-colors"
                            title="Delete Employer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold">{emp.totalJobs} Jobs</span>
                          <span className="px-2.5 py-1 rounded-md bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-semibold">{emp.shortlistedCount} Shortlisted</span>
                        </div>
                        <CustomDropdown
                          options={[
                            { value: 'APPROVED', label: 'APPROVED' },
                            { value: 'PENDING', label: 'PENDING' },
                            { value: 'REJECTED', label: 'REJECTED' }
                          ]}
                          value={emp.status ? emp.status : (emp.isApproved ? 'APPROVED' : 'PENDING')}
                          colorMap={{
                            'APPROVED': 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700',
                            'PENDING': 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700',
                            'REJECTED': 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-700'
                          }}
                          onChange={(newStatus) => handleUpdateEmployerStatus(emp, newStatus)}
                        />
                      </div>
                    );
                  })}
                  {employersList.length === 0 && (
                    <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">No employers found.</div>
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-center table-auto">
                    <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-4 text-left font-bold whitespace-nowrap align-middle">Employer Details</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Company Info</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Jobs Posted</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Shortlisted</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Status</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 bg-white dark:bg-slate-800/40">
                      {employersList.map((emp) => {
                        const initials = getInitials(emp.name || "Employer");
                        const avatarColor = AVATAR_BG_COLORS[(emp.id || 0) % AVATAR_BG_COLORS.length];
                        return (
                          <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors">
                            <td className="px-4 py-4 align-middle">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${avatarColor} overflow-hidden flex-shrink-0`}>
                                  {emp.profilePicUrl ? <img src={resolveAssetUrl(emp.profilePicUrl)} alt="Profile" className="w-full h-full object-cover" /> : initials}
                                </div>
                                <div className="flex flex-col text-left">
                                  <span className="font-semibold text-slate-900 dark:text-white capitalize">{emp.name || "N/A"}</span>
                                  <span className="text-xs text-slate-500 dark:text-slate-400">{emp.email}</span>
                                  <span className="text-xs text-slate-500 dark:text-slate-400">{emp.phoneNo || "N/A"}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <div className="font-semibold text-slate-800 dark:text-slate-200 capitalize">{emp.companyName || "N/A"}</div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle font-semibold text-blue-600 dark:text-blue-400">{emp.totalJobs}</td>
                            <td className="px-4 py-4 text-center align-middle font-semibold text-green-600 dark:text-green-400">{emp.shortlistedCount}</td>
                            <td className="px-4 py-4 text-center align-middle">
                              <div className="w-32 inline-block">
                                <CustomDropdown
                                  options={[
                                    { value: 'APPROVED', label: 'APPROVED' },
                                    { value: 'PENDING', label: 'PENDING' },
                                    { value: 'REJECTED', label: 'REJECTED' }
                                  ]}
                                  value={emp.status ? emp.status : (emp.isApproved ? 'APPROVED' : 'PENDING')}
                                  colorMap={{
                                    'APPROVED': 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700',
                                    'PENDING': 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700',
                                    'REJECTED': 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-700'
                                  }}
                                  onChange={(newStatus) => handleUpdateEmployerStatus(emp, newStatus)}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <button
                                type="button"
                                onClick={() => handleDeleteEmployer(emp)}
                                className="text-slate-400 hover:text-red-600 transition-colors p-1.5"
                                title="Delete Employer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {employersList.length === 0 && (
                        <tr>
                          <td colSpan="6" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">No employers found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="card p-4 sm:p-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-5 sm:mb-6 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  System Settings &amp; Health
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8">
                  <div className="border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 sm:p-6 bg-slate-50 dark:bg-slate-900/50">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-slate-500" />
                      API Health Status
                    </h3>
                    {systemHealth ? (
                      <div className="space-y-3 sm:space-y-4">
                        <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Overall Status</span>
                          <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${(systemHealth.status === 'UP' && !maintenanceMode) ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
                            {maintenanceMode ? 'DOWN' : systemHealth.status}
                          </span>
                        </div>
                        <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Database Connection</span>
                          <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${systemHealth.database === 'CONNECTED' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
                            {systemHealth.database}
                          </span>
                        </div>
                        <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">System Uptime</span>
                          <span className="text-sm font-mono text-slate-700 dark:text-slate-200">
                            {Math.floor(systemHealth.uptimeMillis / 60000)} minutes
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center justify-center h-24">Loading health data...</div>
                    )}
                  </div>

                  <div className="border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 sm:p-6 bg-slate-50 dark:bg-slate-900/50 flex flex-col">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-slate-500" />
                      Maintenance Mode
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5 flex-1">
                      Enable maintenance mode to temporarily disable login and registration for all users except administrators.
                    </p>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                      <div>
                        <div className="font-medium text-slate-800 dark:text-slate-200 text-sm">Status</div>
                        <div className={`text-sm mt-1 font-bold ${maintenanceMode ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                          {maintenanceMode ? 'ACTIVE - Access Restricted' : 'ONLINE - Normal Operation'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={toggleMaintenance}
                        className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-colors w-full sm:w-auto ${
                          maintenanceMode
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300'
                            : 'bg-red-600 text-white hover:bg-red-700 shadow-md'
                        }`}
                      >
                        {maintenanceMode ? 'Disable Maintenance' : 'Enable Maintenance'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* MongoDB Backup Panel */}
                <div className="mt-6 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 sm:p-6 bg-slate-50 dark:bg-slate-900/50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        MongoDB Primary Database ({backupStatus?.database || 'Shivani-db'})
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Live MongoDB Atlas collections (User, jobs, applied_jobs, test-result, saved_jobs, notifications, contact_messages, admin_mails, invites).
                      </p>
                      {backupStatus?.lastBackupAt && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                          Last Checked: <span className="font-semibold text-slate-700 dark:text-slate-200">{new Date(backupStatus.lastBackupAt).toLocaleString()}</span> ({backupStatus.lastStatus})
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isBackingUp}
                      onClick={handleMongoBackup}
                      className="btn-primary py-2.5 px-5 text-sm shrink-0 w-full sm:w-auto disabled:opacity-60"
                    >
                      {isBackingUp ? 'Checking...' : 'Verify MongoDB & Refresh Counts'}
                    </button>
                  </div>
                  {backupStatus?.lastCounts && Object.keys(backupStatus.lastCounts).length > 0 && (
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                      {Object.entries(backupStatus.lastCounts).map(([col, count]) => (
                        <div key={col} className="bg-white dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">{col}</span>
                          <span className="font-bold text-blue-600 dark:text-blue-400">{count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'jobs' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/80 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Platform Jobs</h2>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">Manage and monitor all active job postings.</p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      placeholder="Filter by Job Title..."
                      value={jobTitleFilter}
                      onChange={(e) => setJobTitleFilter(e.target.value)}
                      className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={exportJobsToExcel}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/80">
                  {filteredJobs.map((job) => {
                    const dateObj = job.postedAt ? new Date(job.postedAt) : new Date();
                    return (
                      <div key={job.id} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">{job.title}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">{job.company} • {job.employerName}</div>
                          </div>
                          <button
                            type="button"
                            aria-label="Delete Job"
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 w-10 h-10 flex items-center justify-center rounded-xl shrink-0 transition-colors"
                            title="Delete Job"
                            onClick={() => handleDeleteJob(job)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-full font-bold">{job.applicantsCount} Applicants</span>
                          <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2.5 py-1 rounded-full font-bold">{job.selectedCount} Selected</span>
                          <span className="text-slate-400 ml-auto">{dateObj.toLocaleDateString()}</span>
                        </div>
                      </div>
                    );
                  })}
                  {filteredJobs.length === 0 && (
                    <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">No jobs posted yet.</div>
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-center table-auto">
                    <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Job Title</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Employer</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Date Posted</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Applicants</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Selected</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 bg-white dark:bg-slate-800/40">
                      {filteredJobs.map((job) => {
                        const dateObj = job.postedAt ? new Date(job.postedAt) : new Date();
                        return (
                          <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors">
                            <td className="px-4 py-4 text-center align-middle">
                              <div className="font-semibold text-slate-900 dark:text-white">{job.title}</div>
                              <div className="text-sm text-slate-500 dark:text-slate-400 capitalize">{job.company}</div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle font-medium text-slate-700 dark:text-slate-200 capitalize">{job.employerName}</td>
                            <td className="px-4 py-4 text-center align-middle text-slate-500 dark:text-slate-400 text-sm">{dateObj.toLocaleDateString()}</td>
                            <td className="px-4 py-4 text-center align-middle">
                              <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full text-xs font-bold">{job.applicantsCount}</span>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-3 py-1 rounded-full text-xs font-bold">{job.selectedCount}</span>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <button
                                type="button"
                                className="text-slate-400 hover:text-red-600 transition-colors p-1.5"
                                title="Delete Job"
                                onClick={() => handleDeleteJob(job)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredJobs.length === 0 && (
                        <tr>
                          <td colSpan="6" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">No jobs posted yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'applicants' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/80 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Platform Applicants</h2>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">View all job applications and applicant details.</p>
                  </div>
                  <button
                    type="button"
                    onClick={exportToExcel}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/80">
                  {applicantsList.map((app) => {
                    const initials = getInitials(app.seekerName || "User");
                    const avatarColor = AVATAR_BG_COLORS[app.id % AVATAR_BG_COLORS.length];
                    return (
                      <div key={app.id} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${avatarColor} shrink-0`}>{initials}</div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white capitalize truncate">{app.seekerName}</div>
                              <div className="text-xs font-medium text-blue-600 dark:text-blue-400 truncate">{app.jobTitle} • {app.jobCompany}</div>
                            </div>
                          </div>
                          <span className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${statusBadgeClass(app.status || 'PENDING')}`}>
                            {app.status || 'PENDING'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5 break-all">
                          <div>{app.seekerEmail} • {app.seekerPhone || 'N/A'}</div>
                          <div>{app.seekerLocation || 'N/A'} {app.seekerSkills ? `• ${app.seekerSkills}` : ''}</div>
                        </div>
                        {app.resumeUrl && (
                          <a
                            href={resolveAssetUrl(app.resumeUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-xl text-xs font-semibold transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" /> Resume
                          </a>
                        )}
                      </div>
                    );
                  })}
                  {applicantsList.length === 0 && (
                    <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">No applications found.</div>
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-center table-auto">
                    <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-4 text-left font-bold whitespace-nowrap align-middle">Applicant</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Job Info</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Contact</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Skills / Location</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Status</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Resume</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 bg-white dark:bg-slate-800/40">
                      {applicantsList.map((app) => {
                        const initials = getInitials(app.seekerName || "User");
                        const avatarColor = AVATAR_BG_COLORS[app.id % AVATAR_BG_COLORS.length];
                        return (
                          <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors">
                            <td className="px-4 py-4 align-middle">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${avatarColor} shrink-0`}>{initials}</div>
                                <span className="font-semibold text-slate-900 dark:text-white capitalize">{app.seekerName}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <div className="font-semibold text-slate-900 dark:text-white">{app.jobTitle}</div>
                              <div className="text-sm text-slate-500 dark:text-slate-400">{app.jobCompany}</div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-slate-500 dark:text-slate-400 text-sm">
                              <div>{app.seekerEmail}</div>
                              <div>{app.seekerPhone}</div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-sm text-slate-500 dark:text-slate-400">
                              <div className="truncate max-w-[200px] mx-auto" title={app.seekerSkills}>{app.seekerSkills || 'N/A'}</div>
                              <div className="text-xs mt-1">{app.seekerLocation || 'N/A'}</div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <span className={`whitespace-nowrap inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusBadgeClass(app.status || 'PENDING')}`}>
                                {app.status || 'PENDING'}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              {app.resumeUrl ? (
                                <a
                                  href={resolveAssetUrl(app.resumeUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-lg text-sm font-medium transition-colors"
                                >
                                  <Download className="w-4 h-4" />
                                  Resume
                                </a>
                              ) : (
                                <span className="text-xs text-slate-400">No Resume</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {applicantsList.length === 0 && (
                        <tr>
                          <td colSpan="6" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">No applications found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'test_results' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/80">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Skill Test Results</h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">View the performance of users who have taken the skill assessment test.</p>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/80">
                  {testResults.map((result) => {
                    const initials = getInitials(result.name || "User");
                    const percentage = Math.round((result.score / result.totalQuestions) * 100);
                    return (
                      <div key={result.id} className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shrink-0">{initials}</div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white truncate">{result.name || "Anonymous User"}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 break-all">{result.email}</div>
                            </div>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${percentage >= 70 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
                            {result.score}/{result.totalQuestions} ({percentage}%)
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                          <span className="font-medium text-slate-700 dark:text-slate-300">{result.testTitle || 'Assessment'}</span>
                          <span>{new Date(result.completedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    );
                  })}
                  {testResults.length === 0 && (
                    <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">No test results found.</div>
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-center table-auto">
                    <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-4 text-left font-bold whitespace-nowrap align-middle">User</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Contact</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Test Title</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Score</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Date Taken</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 bg-white dark:bg-slate-800/40">
                      {testResults.map((result) => {
                        const initials = getInitials(result.name || "User");
                        const percentage = Math.round((result.score / result.totalQuestions) * 100);
                        return (
                          <tr key={result.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors">
                            <td className="px-4 py-4 align-middle">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shrink-0">{initials}</div>
                                <span className="font-semibold text-slate-900 dark:text-white">{result.name || "Anonymous User"}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-slate-500 dark:text-slate-400 text-sm">
                              <div>{result.email}</div>
                              <div>{result.phoneNo || 'N/A'}</div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-sm font-medium text-slate-700 dark:text-slate-200">
                              {result.testTitle || 'Assessment'}
                            </td>
                            <td className="px-4 py-4 text-center align-middle">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${percentage >= 70 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
                                {result.score} / {result.totalQuestions} ({percentage}%)
                              </span>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-slate-500 dark:text-slate-400 text-sm">
                              {new Date(result.completedAt).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                      {testResults.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">No test results found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'messages' && (
              <div className="card overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/80">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Contact Messages</h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">View inquiries from the contact page.</p>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/80">
                  {messagesList.map((msg) => {
                    const initials = getInitials(msg.name || "User");
                    return (
                      <div key={msg.id} className="p-4 space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 shrink-0">{initials}</div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">{msg.name || "Anonymous"}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 break-all">{msg.email} • {msg.phone || 'N/A'}</div>
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{msg.subject || 'No Subject'}</div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                        <div className="text-[11px] text-slate-400">{new Date(msg.createdAt).toLocaleString()}</div>
                      </div>
                    );
                  })}
                  {messagesList.length === 0 && (
                    <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">No messages found.</div>
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-center table-auto">
                    <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-4 text-left font-bold whitespace-nowrap align-middle">Sender</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Contact</th>
                        <th className="px-4 py-4 text-left font-bold whitespace-nowrap align-middle">Subject &amp; Message</th>
                        <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 bg-white dark:bg-slate-800/40">
                      {messagesList.map((msg) => {
                        const initials = getInitials(msg.name || "User");
                        return (
                          <tr key={msg.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors">
                            <td className="px-4 py-4 align-middle">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 shrink-0">{initials}</div>
                                <span className="font-semibold text-slate-900 dark:text-white">{msg.name || "Anonymous"}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-slate-500 dark:text-slate-400 text-sm">
                              <div>{msg.email}</div>
                              <div>{msg.phone || 'N/A'}</div>
                            </td>
                            <td className="px-4 py-4 text-left align-middle">
                              <div className="font-semibold text-slate-800 dark:text-slate-200 text-sm mb-1">{msg.subject || 'No Subject'}</div>
                              <div className="text-slate-500 dark:text-slate-400 text-xs max-w-md truncate" title={msg.message}>{msg.message}</div>
                            </td>
                            <td className="px-4 py-4 text-center align-middle text-slate-500 dark:text-slate-400 text-sm">
                              {new Date(msg.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                      {messagesList.length === 0 && (
                        <tr>
                          <td colSpan="4" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">No messages found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'seo' && <AdminSeoAuthorityPanel />}

            {activeTab === 'mail' && (
              <div className="space-y-6">
                <div className="card p-4 sm:p-6">
                  <div className="flex items-center gap-2 mb-5 sm:mb-6">
                    <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Compose Mail</h2>
                  </div>
                  <form onSubmit={sendAdminMail} className="space-y-4 max-w-3xl">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Select Recipient (Registered User)</label>
                      <select
                        value={mailForm.to}
                        onChange={(e) => setMailForm({ ...mailForm, to: e.target.value })}
                        className="input-field"
                        required
                      >
                        <option value="">-- Select a User --</option>
                        {usersList.map(u => (
                          <option key={u.id} value={u.email}>{u.name || 'User'} ({u.email}) - {u.role}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Subject</label>
                      <input
                        type="text"
                        value={mailForm.subject}
                        onChange={(e) => setMailForm({ ...mailForm, subject: e.target.value })}
                        className="input-field"
                        placeholder="Enter email subject"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Message Content (HTML Supported)</label>
                      <textarea
                        value={mailForm.content}
                        onChange={(e) => setMailForm({ ...mailForm, content: e.target.value })}
                        className="input-field min-h-[150px]"
                        placeholder="<p>Hello,</p><p>This is a custom message.</p>"
                        required
                      />
                    </div>
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isSendingMail}
                        className="btn-primary px-6 py-2.5 w-full sm:w-auto disabled:opacity-70"
                      >
                        {isSendingMail ? (
                          <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div> Sending...</>
                        ) : (
                          <><Mail className="w-4 h-4 mr-2" /> Send Email</>
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="card overflow-hidden">
                  <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/80">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Sent Mails History</h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">History of all emails sent from the admin dashboard.</p>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/80">
                    {mailHistory.map((mail) => (
                      <div key={mail.id} className="p-4 space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-white text-sm">{mail.subject}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 break-all">To: {mail.recipientEmail}</div>
                        <div className="text-[11px] text-slate-400">{new Date(mail.sentAt).toLocaleString()}</div>
                      </div>
                    ))}
                    {mailHistory.length === 0 && (
                      <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-sm">No emails sent yet.</div>
                    )}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-center table-auto">
                      <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 text-sm font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Recipient</th>
                          <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Subject</th>
                          <th className="px-4 py-4 text-center font-bold whitespace-nowrap align-middle">Date Sent</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80 bg-white dark:bg-slate-800/40">
                        {mailHistory.map((mail) => (
                          <tr key={mail.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors">
                            <td className="px-4 py-4 text-center align-middle font-medium text-slate-900 dark:text-white">{mail.recipientEmail}</td>
                            <td className="px-4 py-4 text-center align-middle text-slate-800 dark:text-slate-200">{mail.subject}</td>
                            <td className="px-4 py-4 text-center align-middle text-sm text-slate-500 dark:text-slate-400">
                              {new Date(mail.sentAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                        {mailHistory.length === 0 && (
                          <tr>
                            <td colSpan="3" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">No emails sent yet.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 z-50 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <div className="flex justify-between items-center h-16 px-1 sm:px-2">
          <button type="button" onClick={() => selectTab('overview')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'overview' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Home className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Overview</span>
          </button>
          <button type="button" onClick={() => selectTab('users')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'users' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Users className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Users</span>
          </button>
          <button type="button" onClick={() => selectTab('jobs')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'jobs' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Briefcase className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Jobs</span>
          </button>
          <button type="button" onClick={() => selectTab('applicants')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'applicants' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <FileText className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Applicants</span>
          </button>
          <button type="button" onClick={() => setIsSidebarOpen(true)} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${isMoreTabActive ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Menu className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default AdminDashboard;
