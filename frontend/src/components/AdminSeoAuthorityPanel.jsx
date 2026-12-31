import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Globe, Link2, MessageSquareQuote, BookOpen, BarChart3,
  Plus, Download, ExternalLink, CheckCircle2, AlertCircle,
  RefreshCw, Trash2, Edit2, Send, Copy, ShieldCheck, Search
} from 'lucide-react';

const PROSPECT_CATEGORIES = ['College', 'Company', 'Publication', 'Community', 'Business Association'];
const PROSPECT_STATUSES = ['Not Contacted', 'Contacted', 'Replied', 'Interested', 'Published', 'Rejected'];
const FEEDBACK_TYPES = ['Employer', 'Partner', 'Candidate', 'Client'];
const FEEDBACK_STATUSES = ['Draft', 'Requested', 'Received', 'Responded'];

const TARGET_PAGES = [
  '/jobs-in-chennai',
  '/it-jobs-in-chennai',
  '/fresher-jobs-in-chennai',
  '/software-developer-jobs-in-chennai',
  '/react-developer-jobs-in-chennai',
  '/java-developer-jobs-in-chennai',
  '/jobs-in-omr-chennai',
  '/jobs-in-guindy-chennai',
  '/jobs-in-velachery-chennai',
  '/jobs-in-tambaram-chennai',
  '/career-guides/chennai-it-hiring-report-2027',
  '/test'
];

export default function AdminSeoAuthorityPanel() {
  const [subTab, setSubTab] = useState('overview');
  const [days, setDays] = useState(28);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [overview, setOverview] = useState(null);
  const [prospects, setProspects] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [articles, setArticles] = useState([]);
  const [seoConfig, setSeoConfig] = useState({
    businessName: 'Shivani Technologies',
    verifiedLocation: 'Villivakkam, Chennai - 600049',
    googleBusinessProfileUrl: '',
    googleReviewUrl: ''
  });
  const [gscEnvConfigured, setGscEnvConfigured] = useState(false);

  // Prospects UI state
  const [prospectSearch, setProspectSearch] = useState('');
  const [prospectCategoryFilter, setProspectCategoryFilter] = useState('All');
  const [prospectStatusFilter, setProspectStatusFilter] = useState('All');
  const [editingProspectId, setEditingProspectId] = useState(null);
  const [prospectForm, setProspectForm] = useState({
    name: '', category: 'College', websiteUrl: '', contactName: '', contactEmail: '',
    targetLandingPage: '/fresher-jobs-in-chennai', status: 'Not Contacted',
    verifiedBacklinkUrl: '', nextFollowUpDate: '', notes: ''
  });
  const [verifyingId, setVerifyingId] = useState(null);

  // Reputation UI state
  const [feedbackForm, setFeedbackForm] = useState({
    recipientName: '', recipientEmail: '', recipientType: 'Employer',
    companyOrRole: '', interactionContext: '', status: 'Draft'
  });
  const [editingFeedbackId, setEditingFeedbackId] = useState(null);
  const [feedbackEditForm, setFeedbackEditForm] = useState({
    status: 'Received', ratingReceived: '', feedbackSummary: '', draftReply: ''
  });

  // Research editorial UI state
  const [editingArticleSlug, setEditingArticleSlug] = useState(null);
  const [articleDraft, setArticleDraft] = useState({
    title: '', h1: '', description: '', summary: '', methodology: '',
    dataSourcesText: '', authorName: '', reviewNotes: ''
  });

  const loadAllSeoData = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
        setErrorMsg('');
      }
      const [ovRes, prosRes, fbRes, artRes, cfgRes] = await Promise.all([
        axios.get(`/api/admin/seo/overview?days=${days}`),
        axios.get('/api/admin/seo/prospects'),
        axios.get('/api/admin/seo/feedback'),
        axios.get('/api/admin/seo/articles'),
        axios.get('/api/admin/seo/config')
      ]);
      setOverview(ovRes.data);
      setProspects(Array.isArray(prosRes.data) ? prosRes.data : []);
      setFeedbackList(Array.isArray(fbRes.data) ? fbRes.data : []);
      setArticles(Array.isArray(artRes.data) ? artRes.data : []);
      if (cfgRes.data?.config) {
        setSeoConfig(cfgRes.data.config);
      }
      setGscEnvConfigured(Boolean(cfgRes.data?.gscEnvConfigured));
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Failed to load SEO Authority data.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadAllSeoData(false);
  }, [loadAllSeoData]);

  // --- Prospect handlers ---
  const resetProspectForm = () => {
    setEditingProspectId(null);
    setProspectForm({
      name: '', category: 'College', websiteUrl: '', contactName: '', contactEmail: '',
      targetLandingPage: '/fresher-jobs-in-chennai', status: 'Not Contacted',
      verifiedBacklinkUrl: '', nextFollowUpDate: '', notes: ''
    });
  };

  const handleSaveProspect = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...prospectForm,
        nextFollowUpDate: prospectForm.nextFollowUpDate || null
      };
      if (editingProspectId) {
        await axios.put(`/api/admin/seo/prospects/${editingProspectId}`, payload);
        toast.success('Outreach prospect updated.');
      } else {
        await axios.post('/api/admin/seo/prospects', payload);
        toast.success('Outreach prospect added.');
      }
      resetProspectForm();
      loadAllSeoData(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to save prospect.');
    }
  };

  const handleEditProspect = (p) => {
    setEditingProspectId(p.id);
    setProspectForm({
      name: p.name || '',
      category: p.category || 'College',
      websiteUrl: p.websiteUrl || '',
      contactName: p.contactName || '',
      contactEmail: p.contactEmail || '',
      targetLandingPage: p.targetLandingPage || '/fresher-jobs-in-chennai',
      status: p.status || 'Not Contacted',
      verifiedBacklinkUrl: p.verifiedBacklinkUrl || '',
      nextFollowUpDate: p.nextFollowUpDate || '',
      notes: p.notes || ''
    });
  };

  const handleProspectStatusChange = async (p, newStatus) => {
    try {
      await axios.put(`/api/admin/seo/prospects/${p.id}`, { ...p, status: newStatus });
      toast.success(`Marked "${p.name}" as ${newStatus}`);
      loadAllSeoData(true);
    } catch {
      toast.error('Failed to update status.');
    }
  };

  const handleVerifyBacklink = async (p) => {
    try {
      setVerifyingId(p.id);
      const res = await axios.post(`/api/admin/seo/prospects/${p.id}/verify-link`, {
        url: p.verifiedBacklinkUrl || p.websiteUrl
      });
      if (res.data?.linkVerified) {
        toast.success(res.data.message || 'Verified live shivanitech.in link!');
      } else {
        toast.info(res.data?.message || 'Checked URL: no active link confirmed yet.');
      }
      loadAllSeoData(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Link check failed.');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDeleteProspect = async (id) => {
    if (!window.confirm('Delete this outreach prospect?')) return;
    try {
      await axios.delete(`/api/admin/seo/prospects/${id}`);
      toast.success('Prospect removed.');
      loadAllSeoData(true);
    } catch {
      toast.error('Failed to delete prospect.');
    }
  };

  const handleExportProspects = async () => {
    try {
      const res = await axios.get('/api/admin/seo/prospects/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'shivanitech_backlink_prospects.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Exported outreach CRM to CSV!');
    } catch {
      toast.error('CSV export failed.');
    }
  };

  // --- Reputation handlers ---
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put('/api/admin/seo/config', seoConfig);
      setSeoConfig(res.data);
      toast.success('Verified Google Business settings saved.');
      loadAllSeoData(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to save configuration.');
    }
  };

  const handleCreateFeedback = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/admin/seo/feedback', feedbackForm);
      setFeedbackForm({
        recipientName: '', recipientEmail: '', recipientType: 'Employer',
        companyOrRole: '', interactionContext: '', status: 'Draft'
      });
      toast.success('Feedback request record created.');
      loadAllSeoData(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to add feedback record.');
    }
  };

  const handleSendFeedbackEmail = async (item) => {
    try {
      await axios.post(`/api/admin/seo/feedback/${item.id}/send-request`);
      toast.success(`Review request sent to ${item.recipientEmail}`);
      loadAllSeoData(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to send review email.');
    }
  };

  const handleCopyReviewRequest = (item) => {
    if (!seoConfig.googleReviewUrl) {
      toast.warning('Save your verified Google Review URL first.');
      return;
    }
    const text = `Thank you for working with ${seoConfig.businessName}. We would appreciate your honest feedback about your experience (${item.interactionContext}). Your review helps other employers and job seekers understand our services. You can share your feedback here: ${seoConfig.googleReviewUrl}`;
    navigator.clipboard?.writeText(text);
    toast.success('Polite review message copied to clipboard!');
  };

  const handleOpenFeedbackEdit = (item) => {
    setEditingFeedbackId(item.id);
    setFeedbackEditForm({
      status: item.status || 'Received',
      ratingReceived: item.ratingReceived || '',
      feedbackSummary: item.feedbackSummary || '',
      draftReply: item.draftReply || `Thank you for sharing your genuine feedback with Shivani Technologies. We truly value your partnership in Chennai hiring.`
    });
  };

  const handleSaveFeedbackUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/admin/seo/feedback/${editingFeedbackId}`, {
        status: feedbackEditForm.status,
        ratingReceived: feedbackEditForm.ratingReceived ? Number(feedbackEditForm.ratingReceived) : null,
        feedbackSummary: feedbackEditForm.feedbackSummary,
        draftReply: feedbackEditForm.draftReply
      });
      setEditingFeedbackId(null);
      toast.success('Feedback & response draft updated.');
      loadAllSeoData(true);
    } catch {
      toast.error('Failed to update feedback record.');
    }
  };

  const handleDeleteFeedback = async (id) => {
    if (!window.confirm('Delete this feedback log?')) return;
    try {
      await axios.delete(`/api/admin/seo/feedback/${id}`);
      loadAllSeoData(true);
    } catch {
      toast.error('Failed to delete.');
    }
  };

  // --- Editorial Research handlers ---
  const handleStartEditArticle = (a) => {
    setEditingArticleSlug(a.slug);
    setArticleDraft({
      title: a.title || '',
      h1: a.h1 || '',
      description: a.description || '',
      summary: a.summary || '',
      methodology: a.methodology || '',
      dataSourcesText: Array.isArray(a.dataSources) ? a.dataSources.join('\n') : '',
      authorName: a.authorName || '',
      reviewNotes: a.reviewNotes || ''
    });
  };

  const handleSaveArticleDraft = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/admin/seo/articles/${editingArticleSlug}`, {
        title: articleDraft.title,
        h1: articleDraft.h1,
        description: articleDraft.description,
        summary: articleDraft.summary,
        methodology: articleDraft.methodology,
        dataSources: articleDraft.dataSourcesText.split('\n').map((s) => s.trim()).filter(Boolean),
        authorName: articleDraft.authorName,
        reviewNotes: articleDraft.reviewNotes
      });
      setEditingArticleSlug(null);
      toast.success('Editorial draft saved.');
      loadAllSeoData(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to save draft.');
    }
  };

  const handleArticleAction = async (slug, action) => {
    try {
      await axios.post(`/api/admin/seo/articles/${slug}/${action}`, {});
      toast.success(action === 'publish' ? 'Research article approved & published to site and sitemap!' : 'Submitted for editorial review.');
      loadAllSeoData(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || `Failed to ${action} article.`);
    }
  };

  const filteredProspects = prospects.filter((p) => {
    const matchesCat = prospectCategoryFilter === 'All' || p.category === prospectCategoryFilter;
    const matchesStatus = prospectStatusFilter === 'All' || p.status === prospectStatusFilter;
    const q = prospectSearch.trim().toLowerCase();
    const matchesQ = !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.domain || '').toLowerCase().includes(q) ||
      (p.contactName || '').toLowerCase().includes(q) ||
      (p.contactEmail || '').toLowerCase().includes(q);
    return matchesCat && matchesStatus && matchesQ;
  });

  const gsc = overview?.searchConsole;
  const hiring = overview?.hiringMetrics;

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Globe className="w-4 h-4" /> Phase 4 SEO Authority &amp; Reputation
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Off-Page Authority, Search Console &amp; Hiring Research
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track authentic backlink outreach, verified Google Business reviews, official Search Console data, and research publications.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'gsc', label: 'Search Console', icon: Search },
            { id: 'prospects', label: 'Backlink CRM', icon: Link2 },
            { id: 'reputation', label: 'Reviews', icon: MessageSquareQuote },
            { id: 'research', label: 'Research CMS', icon: BookOpen },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                subTab === id
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => loadAllSeoData(false)}
            aria-label="Refresh SEO Authority data"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {loading && !overview ? (
        <div className="card p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {subTab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card p-5">
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1">Referring Domains</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white">{overview.referringDomainsCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {overview.verifiedBacklinksCount} verified live &bull; {overview.followUpsDueCount} follow-ups due
                  </div>
                </div>
                <div className="card p-5">
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1">Genuine Feedback</div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{overview.feedbackReceivedCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {overview.feedbackRequestedCount} requested &bull; GBP {overview.googleReviewUrlConfigured ? 'Ready' : 'Unconfigured'}
                  </div>
                </div>
                <div className="card p-5">
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1">Research &amp; Guides</div>
                  <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                    {overview.researchPublishedCount} / {overview.researchTotalCount}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Approved &amp; published guides
                  </div>
                </div>
                <div className="card p-5">
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1">Search Console ({days}d)</div>
                  {gsc?.dataAvailable ? (
                    <>
                      <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
                        {gsc.totals?.clicks} clicks
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {gsc.totals?.impressions} impressions &bull; Avg Pos {gsc.totals?.position}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-base font-bold text-amber-600 dark:text-amber-400">Data Unavailable</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        GSC API credentials not yet set
                      </div>
                    </>
                  )}
                </div>
              </div>

              {hiring && (
                <div className="card p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Live Database Hiring Intelligence (Source for 2027 Report)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{hiring.methodologyNote}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                      <div className="text-xl font-bold text-slate-900 dark:text-white">{hiring.activeJobsCount}</div>
                      <div className="text-xs text-slate-500">Active Non-Expired Jobs</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                      <div className="text-xl font-bold text-blue-600 dark:text-blue-400">{hiring.chennaiJobsCount}</div>
                      <div className="text-xs text-slate-500">Chennai Openings</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                      <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{hiring.verifiedEmployersCount}</div>
                      <div className="text-xs text-slate-500">Verified Employers</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                      <div className="text-xl font-bold text-purple-600 dark:text-purple-400">{hiring.completedSkillTestsCount}</div>
                      <div className="text-xs text-slate-500">Skill Tests Completed</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SEARCH CONSOLE */}
          {subTab === 'gsc' && (
            <div className="space-y-6">
              <div className="card p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Google Search Console Analytics</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Property: <code className="font-mono">{gsc?.siteUrl || 'Not Set (GSC_SITE_URL)'}</code>
                    {' • '}Env Credentials: <span className="font-semibold">{gscEnvConfigured ? 'Detected' : 'Missing'}</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  {[7, 28, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDays(d)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        days === d ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Last {d}d
                    </button>
                  ))}
                </div>
              </div>

              {!gsc?.dataAvailable ? (
                <div className="card p-6 sm:p-8 border-amber-200/80 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-900/10 space-y-3">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold">
                    <AlertCircle className="w-5 h-5" />
                    Search Console API Data Unavailable ({gsc?.status || 'UNAVAILABLE'})
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {gsc?.message || 'Credentials not configured.'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Unavailable metrics are shown here explicitly rather than fabricated zeros. Configure <code className="font-mono">GSC_SITE_URL</code> and <code className="font-mono">GSC_SERVICE_ACCOUNT_JSON</code> in Render environment variables and add your Service Account email as a Restricted/Full user in Google Search Console.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Clicks', val: gsc.totals?.clicks, delta: gsc.comparison?.clicksDelta, suffix: '' },
                      { label: 'Total Impressions', val: gsc.totals?.impressions, delta: gsc.comparison?.impressionsDelta, suffix: '' },
                      { label: 'Average CTR', val: `${gsc.totals?.ctr}%`, delta: gsc.comparison?.ctrDelta, suffix: '%' },
                      { label: 'Average Position', val: gsc.totals?.position, delta: gsc.comparison?.positionDelta, suffix: ' pos' },
                    ].map((m) => (
                      <div key={m.label} className="card p-5">
                        <div className="text-xs font-bold uppercase text-slate-400 mb-1">{m.label}</div>
                        <div className="text-2xl font-black text-slate-900 dark:text-white">{m.val}</div>
                        <div className={`text-xs font-semibold mt-1 ${(m.delta || 0) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {(m.delta || 0) >= 0 ? '+' : ''}{m.delta}{m.suffix} vs prior {days}d
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="card overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                      Top Search Queries ({gsc.topQueries?.length || 0})
                    </div>
                    {gsc.topQueries?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Query</th>
                              <th className="px-4 py-3">Clicks</th>
                              <th className="px-4 py-3">Impressions</th>
                              <th className="px-4 py-3">CTR</th>
                              <th className="px-4 py-3">Avg Position</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {gsc.topQueries.map((row) => (
                              <tr key={row.query}>
                                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                                  {row.query}
                                  {row.isChennaiTarget && (
                                    <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300">
                                      Chennai Target
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3">{row.clicks}</td>
                                <td className="px-4 py-3">{row.impressions}</td>
                                <td className="px-4 py-3">{row.ctr}%</td>
                                <td className="px-4 py-3">{row.position}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-8 text-center text-sm text-slate-500">
                        Search Console is connected cleanly, with zero recorded query rows during this period.
                      </div>
                    )}
                  </div>

                  <div className="card overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                      Top Landing Pages ({gsc.topPages?.length || 0})
                    </div>
                    {gsc.topPages?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Page URL</th>
                              <th className="px-4 py-3">Clicks</th>
                              <th className="px-4 py-3">Impressions</th>
                              <th className="px-4 py-3">CTR</th>
                              <th className="px-4 py-3">Avg Position</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {gsc.topPages.map((row) => (
                              <tr key={row.page}>
                                <td className="px-4 py-3 font-mono text-xs text-blue-600 dark:text-blue-400 break-all">{row.page}</td>
                                <td className="px-4 py-3">{row.clicks}</td>
                                <td className="px-4 py-3">{row.impressions}</td>
                                <td className="px-4 py-3">{row.ctr}%</td>
                                <td className="px-4 py-3">{row.position}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-8 text-center text-sm text-slate-500">
                        Zero recorded landing page rows during this period.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BACKLINK OUTREACH CRM */}
          {subTab === 'prospects' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveProspect} className="card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Plus className="w-4 h-4 text-blue-600" />
                    {editingProspectId ? 'Edit Outreach Prospect' : 'Add Real Outreach Prospect (College / Company / Community)'}
                  </h3>
                  {editingProspectId && (
                    <button type="button" onClick={resetProspectForm} className="text-xs font-semibold text-slate-500 hover:underline">
                      Cancel Edit
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input type="text" required value={prospectForm.name} onChange={(e) => setProspectForm({ ...prospectForm, name: e.target.value })} placeholder="Organization Name *" className="input-field text-sm" />
                  <select value={prospectForm.category} onChange={(e) => setProspectForm({ ...prospectForm, category: e.target.value })} className="input-field text-sm">
                    {PROSPECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input type="url" value={prospectForm.websiteUrl} onChange={(e) => setProspectForm({ ...prospectForm, websiteUrl: e.target.value })} placeholder="Website URL (https://...)" className="input-field text-sm" />
                  <select value={prospectForm.targetLandingPage} onChange={(e) => setProspectForm({ ...prospectForm, targetLandingPage: e.target.value })} className="input-field text-sm">
                    {TARGET_PAGES.map((tp) => <option key={tp} value={tp}>Target: {tp}</option>)}
                  </select>
                  <input type="text" value={prospectForm.contactName} onChange={(e) => setProspectForm({ ...prospectForm, contactName: e.target.value })} placeholder="Contact Name / Officer" className="input-field text-sm" />
                  <input type="email" value={prospectForm.contactEmail} onChange={(e) => setProspectForm({ ...prospectForm, contactEmail: e.target.value })} placeholder="Contact Email" className="input-field text-sm" />
                  <select value={prospectForm.status} onChange={(e) => setProspectForm({ ...prospectForm, status: e.target.value })} className="input-field text-sm">
                    {PROSPECT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  <input type="date" value={prospectForm.nextFollowUpDate} onChange={(e) => setProspectForm({ ...prospectForm, nextFollowUpDate: e.target.value })} className="input-field text-sm" title="Follow-up Date" />
                  <input type="url" value={prospectForm.verifiedBacklinkUrl} onChange={(e) => setProspectForm({ ...prospectForm, verifiedBacklinkUrl: e.target.value })} placeholder="Live Referring Page URL (if published)" className="input-field text-sm sm:col-span-2" />
                  <input type="text" value={prospectForm.notes} onChange={(e) => setProspectForm({ ...prospectForm, notes: e.target.value })} placeholder="Notes / Outreach context" className="input-field text-sm sm:col-span-2" />
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn-primary py-2.5 px-6 text-sm">
                    {editingProspectId ? 'Update Prospect' : 'Add Prospect'}
                  </button>
                </div>
              </form>

              <div className="card overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2 flex-1">
                    <input
                      type="text"
                      value={prospectSearch}
                      onChange={(e) => setProspectSearch(e.target.value)}
                      placeholder="Search organization, domain, contact..."
                      className="input-field text-sm max-w-xs"
                    />
                    <select value={prospectCategoryFilter} onChange={(e) => setProspectCategoryFilter(e.target.value)} className="input-field text-sm w-auto">
                      <option value="All">All Categories</option>
                      {PROSPECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select value={prospectStatusFilter} onChange={(e) => setProspectStatusFilter(e.target.value)} className="input-field text-sm w-auto">
                      <option value="All">All Statuses</option>
                      {PROSPECT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <button type="button" onClick={handleExportProspects} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shrink-0">
                    <Download className="w-4 h-4" /> Export CSV
                  </button>
                </div>

                {filteredProspects.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No outreach prospects added yet. Add verified Chennai colleges, IT partners, or communities above.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredProspects.map((p) => (
                      <div key={p.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">{p.name}</span>
                            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">{p.category}</span>
                            {p.linkVerified && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="w-3 h-3" /> Live Link Verified
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                            {p.domain && <span>Domain: <strong>{p.domain}</strong></span>}
                            {p.contactName && <span>Contact: {p.contactName} ({p.contactEmail || 'no email'})</span>}
                            {p.targetLandingPage && <span>Target: {p.targetLandingPage}</span>}
                            {p.nextFollowUpDate && <span>Follow-up: {p.nextFollowUpDate}</span>}
                          </div>
                          {p.verifiedBacklinkUrl && (
                            <a href={p.verifiedBacklinkUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 break-all">
                              {p.verifiedBacklinkUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            value={p.status}
                            onChange={(e) => handleProspectStatusChange(p, e.target.value)}
                            className="input-field text-xs py-1.5 px-2.5 w-auto"
                          >
                            {PROSPECT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleVerifyBacklink(p)}
                            disabled={verifyingId === p.id}
                            className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 disabled:opacity-60"
                          >
                            {verifyingId === p.id ? 'Checking...' : 'Check Live Link'}
                          </button>
                          <button type="button" onClick={() => handleEditProspect(p)} aria-label="Edit Prospect" className="p-2 rounded-xl text-slate-500 hover:text-blue-600">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => handleDeleteProspect(p.id)} aria-label="Delete Prospect" className="p-2 rounded-xl text-slate-500 hover:text-red-600">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* REPUTATION & GENUINE REVIEWS */}
          {subTab === 'reputation' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveConfig} className="card p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-500" /> Verified Google Business Profile Settings
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Paste your real verified Google Business Profile &amp; Review link. Reviews must remain genuine and non-incentivized per Google policies.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input type="text" value={seoConfig.businessName || ''} onChange={(e) => setSeoConfig({ ...seoConfig, businessName: e.target.value })} placeholder="Business Name" className="input-field text-sm" />
                  <input type="text" value={seoConfig.verifiedLocation || ''} onChange={(e) => setSeoConfig({ ...seoConfig, verifiedLocation: e.target.value })} placeholder="Office Location" className="input-field text-sm" />
                  <input type="url" value={seoConfig.googleBusinessProfileUrl || ''} onChange={(e) => setSeoConfig({ ...seoConfig, googleBusinessProfileUrl: e.target.value })} placeholder="Google Business Profile URL (https://...)" className="input-field text-sm" />
                  <input type="url" value={seoConfig.googleReviewUrl || ''} onChange={(e) => setSeoConfig({ ...seoConfig, googleReviewUrl: e.target.value })} placeholder="Verified Google Review Link (https://g.page/r/.../review)" className="input-field text-sm" />
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn-primary py-2 px-5 text-sm">Save Business Profile Links</button>
                </div>
              </form>

              <form onSubmit={handleCreateFeedback} className="card p-5 sm:p-6 space-y-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Log Genuine Customer Feedback Invitation
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input type="text" required value={feedbackForm.recipientName} onChange={(e) => setFeedbackForm({ ...feedbackForm, recipientName: e.target.value })} placeholder="Recipient Name *" className="input-field text-sm" />
                  <input type="email" value={feedbackForm.recipientEmail} onChange={(e) => setFeedbackForm({ ...feedbackForm, recipientEmail: e.target.value })} placeholder="Recipient Email" className="input-field text-sm" />
                  <select value={feedbackForm.recipientType} onChange={(e) => setFeedbackForm({ ...feedbackForm, recipientType: e.target.value })} className="input-field text-sm">
                    {FEEDBACK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input type="text" value={feedbackForm.companyOrRole} onChange={(e) => setFeedbackForm({ ...feedbackForm, companyOrRole: e.target.value })} placeholder="Company or Job Role" className="input-field text-sm" />
                  <input type="text" required value={feedbackForm.interactionContext} onChange={(e) => setFeedbackForm({ ...feedbackForm, interactionContext: e.target.value })} placeholder="Real interaction context (e.g. Posted Java role #12) *" className="input-field text-sm sm:col-span-2" />
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn-primary py-2 px-5 text-sm">Add Feedback Entry</button>
                </div>
              </form>

              {editingFeedbackId && (
                <form onSubmit={handleSaveFeedbackUpdate} className="card p-5 sm:p-6 border-blue-200 dark:border-blue-800 space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Log Received Feedback &amp; Draft Professional Response</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select value={feedbackEditForm.status} onChange={(e) => setFeedbackEditForm({ ...feedbackEditForm, status: e.target.value })} className="input-field text-sm">
                      {FEEDBACK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input type="number" min="1" max="5" value={feedbackEditForm.ratingReceived} onChange={(e) => setFeedbackEditForm({ ...feedbackEditForm, ratingReceived: e.target.value })} placeholder="External Rating Received (1-5 optional)" className="input-field text-sm" />
                  </div>
                  <textarea value={feedbackEditForm.feedbackSummary} onChange={(e) => setFeedbackEditForm({ ...feedbackEditForm, feedbackSummary: e.target.value })} placeholder="Summary of genuine feedback received externally" className="input-field text-sm min-h-[70px]" />
                  <textarea value={feedbackEditForm.draftReply} onChange={(e) => setFeedbackEditForm({ ...feedbackEditForm, draftReply: e.target.value })} placeholder="Draft polite professional response (to post manually on Google Business Profile)" className="input-field text-sm min-h-[80px]" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingFeedbackId(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
                    <button type="submit" className="btn-primary px-5 py-2 text-xs">Save Update</button>
                  </div>
                </form>
              )}

              <div className="card overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {feedbackList.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No genuine feedback invitations recorded yet.
                  </div>
                ) : (
                  feedbackList.map((item) => (
                    <div key={item.id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{item.recipientName}</span>
                          <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">{item.recipientType}</span>
                          <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">{item.status}</span>
                          {item.ratingReceived && <span className="text-xs font-bold text-amber-600">{item.ratingReceived}/5 Stars</span>}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Context: {item.interactionContext} {item.companyOrRole ? `• ${item.companyOrRole}` : ''}
                        </div>
                        {item.feedbackSummary && (
                          <div className="text-xs text-slate-700 dark:text-slate-300 italic">"{item.feedbackSummary}"</div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button type="button" onClick={() => handleCopyReviewRequest(item)} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1">
                          <Copy className="w-3.5 h-3.5" /> Copy Message
                        </button>
                        {item.recipientEmail && seoConfig.googleReviewUrl && item.status === 'Draft' && (
                          <button type="button" onClick={() => handleSendFeedbackEmail(item)} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-blue-700">
                            <Send className="w-3.5 h-3.5" /> Email Request
                          </button>
                        )}
                        <button type="button" onClick={() => handleOpenFeedbackEdit(item)} className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                          Log / Draft Reply
                        </button>
                        <button type="button" onClick={() => handleDeleteFeedback(item.id)} aria-label="Delete feedback" className="p-2 text-slate-400 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* EDITORIAL RESEARCH CONTENT CMS */}
          {subTab === 'research' && (
            <div className="space-y-6">
              {editingArticleSlug && (
                <form onSubmit={handleSaveArticleDraft} className="card p-5 sm:p-6 border-blue-200 dark:border-blue-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 dark:text-white">Edit Research Draft: {editingArticleSlug}</h3>
                    <button type="button" onClick={() => setEditingArticleSlug(null)} className="text-xs font-semibold text-slate-500 hover:underline">Cancel</button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input type="text" required value={articleDraft.h1} onChange={(e) => setArticleDraft({ ...articleDraft, h1: e.target.value })} placeholder="Article H1 Heading" className="input-field text-sm" />
                    <input type="text" required value={articleDraft.authorName} onChange={(e) => setArticleDraft({ ...articleDraft, authorName: e.target.value })} placeholder="Author / Team Name" className="input-field text-sm" />
                    <input type="text" required value={articleDraft.title} onChange={(e) => setArticleDraft({ ...articleDraft, title: e.target.value })} placeholder="SEO <title>" className="input-field text-sm md:col-span-2" />
                    <textarea value={articleDraft.description} onChange={(e) => setArticleDraft({ ...articleDraft, description: e.target.value })} placeholder="Meta Description" className="input-field text-sm md:col-span-2 min-h-[60px]" />
                    <textarea value={articleDraft.summary} onChange={(e) => setArticleDraft({ ...articleDraft, summary: e.target.value })} placeholder="Executive Summary" className="input-field text-sm md:col-span-2 min-h-[70px]" />
                    <textarea required value={articleDraft.methodology} onChange={(e) => setArticleDraft({ ...articleDraft, methodology: e.target.value })} placeholder="Data Methodology *" className="input-field text-sm md:col-span-2 min-h-[70px]" />
                    <textarea required value={articleDraft.dataSourcesText} onChange={(e) => setArticleDraft({ ...articleDraft, dataSourcesText: e.target.value })} placeholder="Data Sources (one per line) *" className="input-field text-sm md:col-span-2 min-h-[70px]" />
                    <input type="text" value={articleDraft.reviewNotes} onChange={(e) => setArticleDraft({ ...articleDraft, reviewNotes: e.target.value })} placeholder="Editorial review notes" className="input-field text-sm md:col-span-2" />
                  </div>
                  <div className="flex justify-end">
                    <button type="submit" className="btn-primary py-2 px-6 text-sm">Save Draft Changes</button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 gap-4">
                {articles.map((a) => (
                  <div key={a.slug} className="card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">{a.h1}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          a.status === 'PUBLISHED'
                            ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                            : a.status === 'IN_REVIEW'
                              ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}>
                          {a.status}
                        </span>
                        {a.useLivePlatformData && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                            Live MongoDB Data
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{a.summary}</p>
                      <div className="text-xs text-slate-400 flex flex-wrap gap-3">
                        <span>Slug: <code className="font-mono">/career-guides/{a.slug}</code></span>
                        {a.reviewerName && <span>Reviewed by: {a.reviewerName}</span>}
                        {Array.isArray(a.dataSources) && <span>Sources cited: {a.dataSources.length}</span>}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button type="button" onClick={() => handleStartEditArticle(a)} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400">
                        Edit Draft
                      </button>
                      {a.status === 'DRAFT' && (
                        <button type="button" onClick={() => handleArticleAction(a.slug, 'review')} className="px-3.5 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600">
                          Submit Review
                        </button>
                      )}
                      {a.status !== 'PUBLISHED' && (
                        <button type="button" onClick={() => handleArticleAction(a.slug, 'publish')} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                          Approve &amp; Publish
                        </button>
                      )}
                      {a.status === 'PUBLISHED' && (
                        <a href={`/career-guides/${a.slug}`} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1">
                          View Live <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
