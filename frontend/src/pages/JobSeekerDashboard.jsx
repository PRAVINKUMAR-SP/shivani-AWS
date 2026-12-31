import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Home, Briefcase, Mail, Bookmark as BookmarkIcon, Bell, User, Search, MapPin, SlidersHorizontal, Check, X, FileText, Award, ArrowRight, Phone } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import CustomDropdown from '../components/CustomDropdown';
import DashboardSidebar from '../components/DashboardSidebar';
import Seo from '../components/Seo';
import JobCard from '../components/JobCard';
import { DashboardSkeleton } from '../components/PageLoader';
import { toast } from 'react-toastify';
import { getInitials, resolveAssetUrl } from '../utils/helpers';
import PhoneInputWithCountry from '../components/PhoneInputWithCountry';
import { subscribeLiveSync } from '../utils/liveSync';

const SidebarItem = ({ icon: Icon, label, active, onClick, badgeCount }) => (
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
    <span className="flex-1 text-left">{label}</span>
    {badgeCount > 0 && (
      <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-blue-600 text-white">
        {badgeCount > 9 ? '9+' : badgeCount}
      </span>
    )}
  </button>
);

const ProfileSettings = ({ profile, setProfile, onSave, message, loading, onBack }) => {
  const [uploading, setUploading] = useState(false);
  const [localMsg, setLocalMsg] = useState('');

  const displayMsg = localMsg || message;
  const isError = displayMsg && (displayMsg.toLowerCase().includes('failed') || displayMsg.toLowerCase().includes('error'));

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      const msg = "Failed to upload: File is too large (max 5MB).";
      setLocalMsg(msg);
      toast.error(msg);
      setTimeout(() => setLocalMsg(''), 3000);
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);

    try {
      const res = await axios.post('/api/upload/resume', formData);
      setProfile({ ...profile, resumeUrl: res.data.url });
      setLocalMsg('Resume successfully uploaded!');
      toast.success('Resume uploaded successfully!');
      setTimeout(() => setLocalMsg(''), 3000);
    } catch (err) {
      const msg = err.response?.data || "Failed to upload resume";
      setLocalMsg(msg);
      toast.error(typeof msg === 'string' ? msg : 'Failed to upload resume');
      setTimeout(() => setLocalMsg(''), 3000);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSave();
  };

  if (loading) return <div className="p-8 text-center text-slate-500 dark:text-slate-400">Loading profile...</div>;

  return (
    <div className="max-w-4xl w-full card p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Profile Settings</h2>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
          >
            View Profile
          </button>
        )}
      </div>
      {displayMsg && (
        <div className={`mb-6 px-4 py-3.5 rounded-xl border-l-4 flex items-center gap-3 ${isError ? 'bg-red-50 dark:bg-red-900/20 border-red-500 text-red-700 dark:text-red-300' : 'bg-green-50 dark:bg-green-900/20 border-green-500 text-green-700 dark:text-green-300'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isError ? 'bg-red-100 dark:bg-red-900/40' : 'bg-green-100 dark:bg-green-900/40'}`}>
            {isError ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
          </div>
          <p className="text-sm font-medium">{displayMsg}</p>
        </div>
      )}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start mb-6">
          <div className="w-full md:w-1/3 flex flex-col items-center">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-600 relative group cursor-pointer">
              {profile.profilePicUrl ? (
                <img src={resolveAssetUrl(profile.profilePicUrl)} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <div className="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 w-full h-full flex flex-col items-center justify-center font-bold text-3xl sm:text-4xl uppercase">
                  {getInitials(profile.name || 'User')}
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
                    toast.success('Profile picture uploaded!');
                  } catch {
                    toast.error('Failed to upload picture');
                  }
                }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 text-center">JPG, PNG or GIF (Max 5MB)</p>
          </div>
          <div className="w-full md:w-2/3 grid grid-cols-1 gap-4 sm:gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Full Name</label>
              <input type="text" value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Phone Number</label>
              <PhoneInputWithCountry value={profile.phoneNo || ''} onChange={val => setProfile({ ...profile, phoneNo: val })} placeholder="+91 9876543210" />
            </div>
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Resume Document (PDF, DOC)</label>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleFileChange}
              disabled={uploading}
              className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-sm outline-none transition-all file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-blue-900/40 file:text-blue-700 dark:file:text-blue-300 hover:file:bg-blue-100"
            />
            {uploading && <span className="text-sm text-blue-600 dark:text-blue-400 font-medium shrink-0">Uploading...</span>}
          </div>
          {profile.resumeUrl && (
            <div className="mt-3 text-sm">
              <span className="text-slate-500 dark:text-slate-400">Current Resume: </span>
              <a href={resolveAssetUrl(profile.resumeUrl)} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">View File</a>
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Max file size: 5MB.</p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Job Matching Preferences</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Desired Job Role</label>
              <input type="text" value={profile.jobRole} onChange={e => setProfile({ ...profile, jobRole: e.target.value })} className="input-field" placeholder="e.g. Java Developer" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Location</label>
              <input type="text" value={profile.location} onChange={e => setProfile({ ...profile, location: e.target.value })} className="input-field" placeholder="e.g. Chennai" />
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Skills (comma separated)</label>
              <input type="text" value={profile.skills} onChange={e => setProfile({ ...profile, skills: e.target.value })} className="input-field" placeholder="e.g. React, Java, SQL" />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">These skills will be used to automatically find matching jobs for you.</p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Education Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">College Name</label>
              <input type="text" value={profile.collegeName} onChange={e => setProfile({ ...profile, collegeName: e.target.value })} className="input-field" placeholder="e.g. ABC Institute of Technology" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Course</label>
              <input type="text" value={profile.course} onChange={e => setProfile({ ...profile, course: e.target.value })} className="input-field" placeholder="e.g. B.Tech" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Department</label>
              <input type="text" value={profile.department} onChange={e => setProfile({ ...profile, department: e.target.value })} className="input-field" placeholder="e.g. Computer Science" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">CGPA</label>
              <input type="text" value={profile.cgpa} onChange={e => setProfile({ ...profile, cgpa: e.target.value })} className="input-field" placeholder="e.g. 8.5" />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">About Me</h3>
          <textarea
            value={profile.aboutMe}
            onChange={e => setProfile({ ...profile, aboutMe: e.target.value })}
            className="input-field"
            placeholder="Write a brief summary about yourself, your goals, and what you're looking for..."
            rows="4"
          ></textarea>
        </div>

        <button type="submit" className="btn-primary w-full sm:w-auto mt-4">
          Save Changes
        </button>
      </form>
    </div>
  );
};

const ApplicationTimeline = ({ currentStatus }) => {
  const steps = [
    { key: 'PENDING', shortLabel: 'Applied', fullLabel: 'PENDING' },
    { key: 'RESUME VIEWED', shortLabel: 'Viewed', fullLabel: 'RESUME VIEWED' },
    { key: 'CONTACT VIEWED', shortLabel: 'Contact', fullLabel: 'CONTACT VIEWED' },
    { key: 'SHORTLISTED', shortLabel: 'Shortlisted', fullLabel: 'SHORTLISTED' },
  ];
  const currentIndex = Math.max(0, steps.findIndex((s) => s.key === currentStatus));
  const isRejected = currentStatus === 'REJECTED';

  return (
    <div className="relative z-0 mt-5 sm:mt-8">
      <div className="absolute h-1 bg-slate-100 dark:bg-slate-700 left-[12.5%] right-[12.5%] top-3.5 -z-10"></div>
      <div
        className={`absolute h-1 bg-green-500 top-3.5 -z-10 transition-all duration-500 ${isRejected ? 'hidden' : ''}`}
        style={{ width: `${(currentIndex / 3) * 75}%`, left: '12.5%' }}
      ></div>

      <div className="grid grid-cols-4 gap-1">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentIndex && !isRejected;
          const isActive = idx === currentIndex && !isRejected;
          return (
            <div key={step.key} className="flex flex-col items-center gap-1.5 text-center px-0.5">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors duration-300 bg-white dark:bg-slate-800 ${
                isRejected && idx === currentIndex ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-500' :
                isActive ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-500' :
                isCompleted ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-500' :
                'text-slate-400 border-slate-200 dark:border-slate-700'
              }`}>
                {isCompleted ? '✓' : isRejected && idx === currentIndex ? '✕' : (idx + 1)}
              </div>
              <span className={`text-[10px] leading-tight font-bold ${isActive ? 'text-blue-600 dark:text-blue-400' : isCompleted ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>
                <span className="sm:hidden">{step.shortLabel}</span>
                <span className="hidden sm:inline">{step.fullLabel}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ApplicationsTrackerSection = ({ applications, onExplore }) => (
  <div className="max-w-4xl space-y-5 sm:space-y-6">
    <div className="mb-4 sm:mb-6 flex justify-between items-end">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Application Status</h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1">Track the progress of your job applications</p>
      </div>
    </div>

    {applications.length === 0 ? (
      <div className="card p-8 sm:p-12 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
          <FileText className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Applications Yet</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto">Apply to matching jobs to follow every status update live here.</p>
        </div>
        {onExplore && (
          <button type="button" onClick={onExplore} className="btn-primary py-2.5 px-6 text-sm mx-auto">
            Browse Jobs
          </button>
        )}
      </div>
    ) : (
      applications.map(app => (
        <div key={app.id} className="card p-4 sm:p-6 flex flex-col hover:border-blue-200 dark:hover:border-blue-700 transition-all">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start gap-3 sm:gap-4 min-w-0">
              <div className="w-12 h-12 bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center font-bold text-lg sm:text-xl uppercase overflow-hidden border border-slate-100 dark:border-slate-600 shadow-sm shrink-0">
                {app.job?.employer?.profilePicUrl ? <img src={resolveAssetUrl(app.job.employer.profilePicUrl)} alt="Logo" className="w-full h-full object-cover" /> : getInitials(app.job?.company || 'C')}
              </div>
              <div className="min-w-0">
                <Link to={`/jobs/${app.job?.id}`} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg truncate">{app.job?.title}</h3>
                </Link>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5"><span className="capitalize">{app.job?.company}</span> • {app.job?.location}</p>
                <div className="flex items-center gap-2 mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-slate-400" /> Applied {new Date(app.appliedAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
            <div className="self-start sm:self-center">
              <span className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-bold inline-block ${
                app.status === 'PENDING' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' :
                app.status === 'RESUME VIEWED' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                app.status === 'CONTACT VIEWED' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300' :
                app.status === 'SHORTLISTED' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
                app.status === 'REJECTED' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200'
              }`}>
                {app.status || 'PENDING'}
              </span>
            </div>
          </div>
          <ApplicationTimeline currentStatus={app.status || 'PENDING'} />
        </div>
      ))
    )}
  </div>
);

const NotificationsSection = ({ notifications, markAsRead, markAllAsRead }) => (
  <div className="max-w-4xl space-y-5 sm:space-y-6">
    <div className="mb-4 sm:mb-6 flex flex-wrap justify-between items-end gap-2">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1">Stay updated on your job applications</p>
      </div>
      {notifications.some(n => !n.read) && (
        <button
          type="button"
          onClick={markAllAsRead}
          className="inline-flex items-center px-3 py-2 min-h-[38px] rounded-xl bg-blue-50 dark:bg-blue-900/30 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
        >
          Mark all as read
        </button>
      )}
    </div>

    <div className="card divide-y divide-slate-100 dark:divide-slate-700/80">
      {notifications.length === 0 ? (
        <div className="p-10 sm:p-12 text-center text-slate-500 dark:text-slate-400">No new notifications.</div>
      ) : (
        notifications.map(notif => (
          <button
            key={notif.id}
            type="button"
            onClick={() => { if (!notif.read) markAsRead(notif.id); }}
            className={`w-full text-left p-4 sm:p-6 flex gap-3.5 sm:gap-4 transition-colors ${
              notif.read
                ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/60'
                : 'bg-blue-50/60 dark:bg-blue-900/15 hover:bg-blue-50 dark:hover:bg-blue-900/25'
            }`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
              notif.type === 'UPDATE' ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
            }`}>
              {notif.type === 'UPDATE' ? <Check className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base">{notif.type === 'UPDATE' ? 'Application Update' : 'Application Viewed'}</h4>
                {!notif.read && <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" title="Unread" />}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">{notif.message}</p>
              <span className="text-[11px] text-slate-400 mt-2 block">
                {notif.createdAt ? new Date(notif.createdAt).toLocaleString() : 'Recently'}
              </span>
            </div>
          </button>
        ))
      )}
    </div>
  </div>
);

const ViewProfileSection = ({ profile, user, onEdit, completionPercentage }) => {
  const initials = profile?.name ? getInitials(profile.name) : getInitials(user?.email || 'U');

  return (
    <div className="max-w-4xl space-y-5 sm:space-y-6">
      <div className="mb-4 sm:mb-6 flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">How employers see your profile</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-5 rounded-xl transition-colors shadow-sm text-sm"
        >
          Edit Profile
        </button>
      </div>

      {/* Mobile Profile Completeness Card */}
      <div className="lg:hidden card p-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Profile Completeness</span>
          <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{completionPercentage}%</span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${completionPercentage === 100 ? 'bg-green-500' : 'bg-blue-500'}`}
            style={{ width: `${completionPercentage}%` }}
          ></div>
        </div>
      </div>

      <div className="card p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 rounded-full flex items-center justify-center font-bold text-3xl sm:text-4xl shadow-sm overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
            {profile?.profilePicUrl ? (
              <img src={resolveAssetUrl(profile.profilePicUrl)} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="flex-1 w-full min-w-0 text-center sm:text-left">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white capitalize">{profile?.name || 'Your Name'}</h2>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 mt-1">{profile?.jobRole || 'Your Job Role'}</p>

            <div className="flex flex-wrap justify-center sm:justify-start gap-3 sm:gap-4 mt-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {profile?.location && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 shrink-0" /> {profile.location}</span>}
              {profile?.phoneNo && <span className="flex items-center gap-1.5"><Phone className="w-4 h-4 shrink-0" /> {profile.phoneNo}</span>}
              <span className="flex items-center gap-1.5 break-all"><Mail className="w-4 h-4 shrink-0" /> {user?.email}</span>
            </div>

            <div className="mt-6 sm:mt-8 text-left">
              <h3 className="font-bold text-slate-900 dark:text-white mb-3 border-b border-slate-100 dark:border-slate-700 pb-2 text-sm sm:text-base">Top Skills</h3>
              <div className="flex flex-wrap gap-2">
                {profile?.skills ? profile.skills.split(',').map((skill, idx) => (
                  <span key={idx} className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium rounded-lg">{skill.trim()}</span>
                )) : (
                  <span className="text-slate-400 italic text-sm">No skills added yet.</span>
                )}
              </div>
            </div>

            <div className="mt-6 sm:mt-8 text-left">
              <h3 className="font-bold text-slate-900 dark:text-white mb-3 border-b border-slate-100 dark:border-slate-700 pb-2 text-sm sm:text-base">Education</h3>
              {(profile?.collegeName || profile?.course) ? (
                <div className="text-slate-600 dark:text-slate-400 text-sm space-y-1">
                  {profile?.collegeName && <p><span className="font-medium text-slate-700 dark:text-slate-300">College:</span> {profile.collegeName}</p>}
                  {profile?.course && <p><span className="font-medium text-slate-700 dark:text-slate-300">Course:</span> {profile.course}</p>}
                  {profile?.department && <p><span className="font-medium text-slate-700 dark:text-slate-300">Department:</span> {profile.department}</p>}
                  {profile?.cgpa && <p><span className="font-medium text-slate-700 dark:text-slate-300">CGPA:</span> {profile.cgpa}</p>}
                </div>
              ) : (
                <span className="text-slate-400 italic text-sm">No education details added yet.</span>
              )}
            </div>

            <div className="mt-6 sm:mt-8 text-left">
              <h3 className="font-bold text-slate-900 dark:text-white mb-3 border-b border-slate-100 dark:border-slate-700 pb-2 text-sm sm:text-base">About</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed whitespace-pre-wrap">
                {profile?.aboutMe ? (
                  <>
                    {profile.aboutMe}
                    {profile.resumeUrl && (
                      <span className="block mt-3">
                        <a href={resolveAssetUrl(profile.resumeUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-semibold text-xs sm:text-sm transition-colors">
                          View my resume
                        </a>
                      </span>
                    )}
                  </>
                ) : profile?.resumeUrl ? (
                  <span className="block">
                    Ready to work and actively seeking opportunities.
                    <span className="block mt-3">
                      <a href={resolveAssetUrl(profile.resumeUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-semibold text-xs sm:text-sm transition-colors">
                        View my resume
                      </a>
                    </span>
                  </span>
                ) : (
                  <span className="text-slate-400 italic">Add your summary and resume in settings to display your about section.</span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const JobSeekerDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState(() => JSON.parse(sessionStorage.getItem('js_jobs')) || []);
  const [appliedJobs, setAppliedJobs] = useState(() => JSON.parse(sessionStorage.getItem('js_applied')) || []);
  const [applicationsList, setApplicationsList] = useState(() => JSON.parse(sessionStorage.getItem('js_appList')) || []);
  const [applicationStatuses, setApplicationStatuses] = useState(() => JSON.parse(sessionStorage.getItem('js_appStatus')) || {});
  const [savedJobs, setSavedJobs] = useState(() => JSON.parse(sessionStorage.getItem('js_saved')) || []);
  const [notifications, setNotifications] = useState(() => JSON.parse(sessionStorage.getItem('js_notifs')) || []);
  const [loading, setLoading] = useState(() => !sessionStorage.getItem('js_jobs'));
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'home');
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterType, setFilterType] = useState('All');
  const [filterSalary, setFilterSalary] = useState('All');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [stats, setStats] = useState(() => JSON.parse(sessionStorage.getItem('js_stats')) || { appliedCount: 0, shortlistedCount: 0, matchingCount: 0 });
  const { logout, user } = useAuth();

  const [profile, setProfile] = useState({ name: '', phoneNo: '', resumeUrl: '', jobRole: '', location: '', skills: '', collegeName: '', course: '', department: '', cgpa: '', aboutMe: '' });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileMessage, setProfileMessage] = useState('');
  const [testCompleted, setTestCompleted] = useState(false);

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
    const unreadCount = notifications.filter(n => !n.read).length;
    window.dispatchEvent(new CustomEvent('seeker-unread-count', { detail: { count: unreadCount } }));
  }, [notifications]);

  useEffect(() => {
    const syncAll = () => {
      Promise.all([
        fetchJobs(),
        fetchApplications(),
        fetchSavedJobs(),
        fetchNotifications(),
        fetchStats(),
        fetchProfile(),
        axios.get('/api/test/status')
          .then((res) => setTestCompleted(Boolean(res.data?.completed)))
          .catch(() => {})
      ]);
    };
    syncAll();
    return subscribeLiveSync(syncAll, { intervalMs: 25000, minGapMs: 1200 });
  }, []);

  useEffect(() => {
    const handleToggle = () => setIsSidebarOpen(prev => !prev);
    const handleNotifications = () => setActiveTab('notifications');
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

  const fetchProfile = async () => {
    try {
      const res = await axios.get('/api/users/profile');
      setProfile({
        name: res.data.name || '',
        phoneNo: res.data.phoneNo || '',
        resumeUrl: res.data.resumeUrl || '',
        profilePicUrl: res.data.profilePicUrl || '',
        jobRole: res.data.jobRole || '',
        location: res.data.location || '',
        skills: res.data.skills || '',
        collegeName: res.data.collegeName || '',
        course: res.data.course || '',
        department: res.data.department || '',
        cgpa: res.data.cgpa || '',
        aboutMe: res.data.aboutMe || ''
      });
    } catch (err) {
      console.error(err);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      await axios.put('/api/users/profile', profile);
      setProfileMessage('Profile updated successfully!');
      toast.success('Profile updated successfully!');
      setTimeout(() => setProfileMessage(''), 3000);
      fetchStats();
    } catch {
      setProfileMessage('Failed to update profile.');
      toast.error('Failed to update profile.');
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await axios.get('/api/jobs');
      setJobs(res.data);
      sessionStorage.setItem('js_jobs', JSON.stringify(res.data));
    } catch (err) {
      console.error('Failed to fetch jobs', err);
    }
  };

  const fetchApplications = async () => {
    try {
      const res = await axios.get('/api/applications/seeker');
      setApplicationsList(res.data);
      sessionStorage.setItem('js_appList', JSON.stringify(res.data));
      const appliedIds = res.data.map(app => app.job?.id);
      setAppliedJobs(appliedIds);
      sessionStorage.setItem('js_applied', JSON.stringify(appliedIds));
      const statuses = {};
      res.data.forEach(app => {
        if (app.job) statuses[app.job.id] = app.status;
      });
      setApplicationStatuses(statuses);
      sessionStorage.setItem('js_appStatus', JSON.stringify(statuses));
    } catch (err) {
      console.error('Failed to fetch applications', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedJobs = async () => {
    try {
      const res = await axios.get('/api/seeker/saved-jobs');
      const ids = (res.data || []).map(sj => sj.job?.id).filter(Boolean);
      setSavedJobs(ids);
      sessionStorage.setItem('js_saved', JSON.stringify(ids));
    } catch (err) {
      console.error('Failed to fetch saved jobs', err);
    }
  };

  const markAsRead = async (id, silent = false) => {
    try {
      await axios.put(`/api/seeker/notifications/${id}/read`);
      setNotifications(prev => {
        const updated = prev.map(n => n.id === id ? { ...n, read: true } : n);
        sessionStorage.setItem('js_notifs', JSON.stringify(updated));
        return updated;
      });
      if (!silent) toast.success('Notification marked as read');
    } catch (err) {
      console.error('Failed to mark read', err);
      if (!silent) toast.error('Failed to update notification');
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
    if (unreadIds.length === 0) return;
    try {
      await Promise.all(unreadIds.map(id => axios.put(`/api/seeker/notifications/${id}/read`)));
      const updated = notifications.map(n => ({ ...n, read: true }));
      setNotifications(updated);
      sessionStorage.setItem('js_notifs', JSON.stringify(updated));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark notifications as read');
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/seeker/notifications');
      setNotifications(res.data);
      sessionStorage.setItem('js_notifs', JSON.stringify(res.data));
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/seeker/stats');
      setStats(res.data);
      sessionStorage.setItem('js_stats', JSON.stringify(res.data));
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const handleApply = async (jobId) => {
    if (!profile.name || !profile.phoneNo || !profile.resumeUrl) {
      toast.error("Please complete your profile (Full Name, Phone Number, and Resume URL) before applying to jobs.");
      setActiveTab('profile');
      return;
    }

    try {
      await axios.post(`/api/applications/${jobId}`);
      setAppliedJobs([...appliedJobs, jobId]);
      toast.success("Application submitted successfully!");
      fetchStats();
      fetchApplications();
    } catch (err) {
      toast.error(err.response?.data || 'Failed to apply');
    }
  };

  const handleSave = async (jobId) => {
    try {
      await axios.post(`/api/seeker/save-job/${jobId}`);
      if (savedJobs.includes(jobId)) {
        setSavedJobs(savedJobs.filter(id => id !== jobId));
        toast.info('Removed from saved jobs');
      } else {
        setSavedJobs([...savedJobs, jobId]);
        toast.success('Job saved to bookmarks!');
      }
    } catch (err) {
      console.error('Failed to save job', err);
      toast.error('Failed to update saved jobs');
    }
  };

  const calculateCompletion = () => {
    let filled = 0;
    if (user?.email) filled++;
    if (profile.name) filled++;
    if (profile.phoneNo) filled++;
    if (profile.resumeUrl) filled++;
    if (profile.skills) filled++;
    if (profile.jobRole) filled++;
    if (profile.location) filled++;
    if (profile.collegeName) filled++;
    if (profile.course) filled++;
    if (profile.department) filled++;
    if (profile.cgpa) filled++;
    if (profile.aboutMe) filled++;
    return Math.round((filled / 12) * 100);
  };

  const completionPercentage = calculateCompletion();
  const unreadCount = notifications.filter(n => !n.read).length;

  const filteredJobList = jobs.filter(job =>
    ((activeTab === 'home' && !appliedJobs.includes(job.id)) ||
      (activeTab === 'applied' && appliedJobs.includes(job.id)) ||
      (activeTab === 'saved' && savedJobs.includes(job.id))) &&
    (job.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.description?.toLowerCase().includes(searchQuery.toLowerCase())) &&
    (job.location?.toLowerCase().includes(locationQuery.toLowerCase())) &&
    (filterType === 'All' || job.type === filterType) &&
    (filterSalary === 'All' || (job.salary && parseInt(job.salary.replace(/[^0-9]/g, ''), 10) >= parseInt(filterSalary, 10)))
  );

  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  return (
    <div className="flex min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300 pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0">
      <Seo
        title="Job Seeker Dashboard | Shivani Technologies"
        description="Manage your profile, saved jobs, applications, and skill assessments on Shivani Technologies."
        path="/seeker"
        noindex={true}
      />
      <DashboardSidebar
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
        title="Seeker Menu"
        showSkillAssessment={true}
        skillAssessmentCompleted={testCompleted}
        onLogout={logout}
      >
        <div className="space-y-1 mb-6">
          <SidebarItem icon={Home} label="Home" active={activeTab === 'home'} onClick={() => selectTab('home')} />
          <SidebarItem icon={Briefcase} label="Applied" active={activeTab === 'applied'} onClick={() => selectTab('applied')} />
          <SidebarItem icon={FileText} label="Track Applications" active={activeTab === 'applications_tracker'} onClick={() => selectTab('applications_tracker')} />
          <SidebarItem icon={BookmarkIcon} label="Saved Jobs" active={activeTab === 'saved'} onClick={() => selectTab('saved')} />
          <SidebarItem icon={Bell} label="Notifications" active={activeTab === 'notifications'} badgeCount={unreadCount} onClick={() => selectTab('notifications')} />
          <SidebarItem icon={User} label="Profile" active={activeTab === 'view_profile' || activeTab === 'profile'} onClick={() => selectTab('view_profile')} />
        </div>

        <div className="mt-auto px-4 pt-2">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Profile Status</span>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{completionPercentage}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${completionPercentage === 100 ? 'bg-green-500' : 'bg-blue-500'}`}
              style={{ width: `${completionPercentage}%` }}
            ></div>
          </div>
          {completionPercentage < 100 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-tight">Complete your profile to stand out to employers.</p>
          )}
        </div>
      </DashboardSidebar>

      {/* Main Content */}
      <main className="flex-1 min-w-0 w-full lg:ml-64 p-4 md:p-8 overflow-x-hidden">
        {loading ? (
          <DashboardSkeleton />
        ) : (
          <div key={activeTab} className="animate-page-enter">
            {activeTab === 'profile' ? (
              <ProfileSettings
                profile={profile}
                setProfile={setProfile}
                onSave={handleSaveProfile}
                message={profileMessage}
                loading={profileLoading}
                onBack={() => selectTab('view_profile')}
              />
            ) : activeTab === 'view_profile' ? (
              <ViewProfileSection
                profile={profile}
                user={user}
                onEdit={() => selectTab('profile')}
                completionPercentage={completionPercentage}
              />
            ) : activeTab === 'applications_tracker' ? (
              <ApplicationsTrackerSection applications={applicationsList} onExplore={() => selectTab('home')} />
            ) : activeTab === 'notifications' ? (
              <NotificationsSection notifications={notifications} markAsRead={markAsRead} markAllAsRead={markAllAsRead} />
            ) : (
              <>
            {activeTab === 'home' && (
              <>
                {/* Mobile Greeting & Quick Actions */}
                <div className="lg:hidden flex items-center justify-between gap-2 mb-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                      Hi, {(profile.name || user?.name || 'Job Seeker').split(' ')[0]}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {profile.jobRole || 'Discover verified job matches'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to="/test"
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-200/70 dark:border-blue-800"
                    >
                      <Award className="w-3.5 h-3.5" />
                      {testCompleted ? 'Tested' : 'Skill Test'}
                    </Link>
                    <button
                      type="button"
                      onClick={() => selectTab('notifications')}
                      aria-label="Open notifications"
                      className="relative w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300"
                    >
                      <Bell className="w-4 h-4" />
                      {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Mobile Profile Completeness Alert */}
                {completionPercentage < 100 && (
                  <button
                    type="button"
                    onClick={() => selectTab('profile')}
                    className="lg:hidden w-full mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-left flex items-center justify-between gap-3 shadow-sm active:scale-[0.99] transition-transform"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wider text-blue-100">Profile {completionPercentage}% Ready</div>
                      <div className="text-sm font-semibold truncate">Complete profile &amp; upload resume to apply faster</div>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}

                {/* Stats Bar */}
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4 md:gap-6 mb-5 sm:mb-6">
                  <button type="button" onClick={() => selectTab('applied')} className="card p-3 sm:p-4 md:p-6 flex flex-col items-center text-center justify-center border-t-2 border-l-0 sm:border-t-0 sm:border-l-4 border-blue-500 sm:flex-row sm:justify-between sm:text-left gap-1 cursor-pointer active:scale-[0.98] transition-transform">
                    <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full sm:rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 sm:order-last mb-0.5 sm:mb-0">
                      <Briefcase className="w-4 h-4 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white leading-none sm:leading-tight">{stats.appliedCount}</h3>
                      <p className="text-[11px] sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-1 leading-tight whitespace-nowrap">Applied</p>
                    </div>
                  </button>
                  <button type="button" onClick={() => selectTab('applications_tracker')} className="card p-3 sm:p-4 md:p-6 flex flex-col items-center text-center justify-center border-t-2 border-l-0 sm:border-t-0 sm:border-l-4 border-green-500 sm:flex-row sm:justify-between sm:text-left gap-1 cursor-pointer active:scale-[0.98] transition-transform">
                    <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full sm:rounded-xl bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0 sm:order-last mb-0.5 sm:mb-0">
                      <Check className="w-4 h-4 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white leading-none sm:leading-tight">{stats.shortlistedCount}</h3>
                      <p className="text-[11px] sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-1 leading-tight whitespace-nowrap">Shortlist</p>
                    </div>
                  </button>
                  <button type="button" onClick={() => selectTab('saved')} className="card p-3 sm:p-4 md:p-6 flex flex-col items-center text-center justify-center border-t-2 border-l-0 sm:border-t-0 sm:border-l-4 border-purple-500 sm:flex-row sm:justify-between sm:text-left gap-1 cursor-pointer active:scale-[0.98] transition-transform">
                    <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full sm:rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 sm:order-last mb-0.5 sm:mb-0">
                      <Search className="w-4 h-4 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white leading-none sm:leading-tight">{stats.matchingCount}</h3>
                      <p className="text-[11px] sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-1 leading-tight whitespace-nowrap">Matches</p>
                    </div>
                  </button>
                </div>

                {/* Search Bar Area */}
                <div className="max-w-4xl mb-4 sm:mb-6 flex flex-col sm:flex-row gap-2.5 sm:gap-4">
                  <div className="flex-1 flex flex-col sm:flex-row sm:items-center bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-full p-1 sm:pl-6 sm:pr-2 sm:py-1 shadow-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
                    <div className="flex items-center px-3 sm:px-0 py-0.5 border-b sm:border-b-0 sm:border-r border-slate-100 dark:border-slate-700 flex-1 min-w-0">
                      <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-2.5 shrink-0" />
                      <input
                        type="text"
                        placeholder="Job title, company, skills..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1 min-w-0 py-2.5 outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 bg-transparent text-sm sm:text-base"
                      />
                      {searchQuery && (
                        <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search query" className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center px-3 sm:px-4 py-0.5 flex-1 min-w-0">
                      <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-2.5 shrink-0" />
                      <input
                        type="text"
                        placeholder="Location"
                        value={locationQuery}
                        onChange={(e) => setLocationQuery(e.target.value)}
                        className="flex-1 min-w-0 py-2.5 outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 bg-transparent text-sm sm:text-base"
                      />
                      {locationQuery && (
                        <button type="button" onClick={() => setLocationQuery('')} aria-label="Clear location filter" className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFilters(!showFilters)}
                    className={`border font-semibold py-3 px-5 min-h-[46px] rounded-2xl sm:rounded-full transition-colors shadow-sm flex items-center justify-center gap-2 whitespace-nowrap w-full sm:w-auto ${
                      showFilters || filterType !== 'All' || filterSalary !== 'All'
                        ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    Filters
                    {(filterType !== 'All' || filterSalary !== 'All') && (
                      <span className="bg-blue-600 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full ml-1">
                        {(filterType !== 'All' ? 1 : 0) + (filterSalary !== 'All' ? 1 : 0)}
                      </span>
                    )}
                  </button>
                </div>

                {/* Quick Filter Pills (Mobile-friendly 1-tap toggle) */}
                <div className="flex flex-wrap items-center gap-2 mb-5 sm:mb-6">
                  {['All', 'Full-time', 'Part-time', 'Internship', 'Contract'].map((typeOption) => (
                    <button
                      key={typeOption}
                      type="button"
                      onClick={() => setFilterType(typeOption)}
                      className={`px-3.5 py-1.5 min-h-[34px] rounded-full text-xs font-semibold border transition-colors ${
                        filterType === typeOption
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      {typeOption === 'All' ? 'All Roles' : typeOption}
                    </button>
                  ))}
                </div>

                {/* Extended Filters Panel */}
                {showFilters && (
                  <div className="max-w-4xl mb-6 sm:mb-8 p-4 sm:p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-slate-900 dark:text-white">Advanced Filters</h3>
                      <button
                        type="button"
                        onClick={() => { setFilterType('All'); setFilterSalary('All'); toast.info('Filters cleared'); }}
                        className="text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        Clear all
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Job Type</label>
                        <CustomDropdown
                          value={filterType}
                          onChange={setFilterType}
                          options={[
                            { value: 'All', label: 'All Types' },
                            { value: 'Full-time', label: 'Full-time' },
                            { value: 'Part-time', label: 'Part-time' },
                            { value: 'Contract', label: 'Contract' },
                            { value: 'Internship', label: 'Internship' }
                          ]}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Minimum Salary</label>
                        <CustomDropdown
                          value={filterSalary}
                          onChange={setFilterSalary}
                          options={[
                            { value: 'All', label: 'Any Salary' },
                            { value: '50000', label: '₹50,000+' },
                            { value: '100000', label: '₹1,00,000+' },
                            { value: '200000', label: '₹2,00,000+' },
                            { value: '500000', label: '₹5,00,000+' }
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Recommended / Search Jobs */}
            <div className="mb-5 sm:mb-6 flex justify-between items-end gap-2">
              <div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
                  {activeTab === 'applied' ? 'Applied Jobs' :
                    activeTab === 'saved' ? 'Saved Jobs' :
                    (searchQuery || locationQuery || filterType !== 'All' || filterSalary !== 'All') ? 'Search Results' : 'Recommended Jobs'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {activeTab === 'applied' ? 'Jobs you have submitted applications for' :
                    activeTab === 'saved' ? 'Jobs you have bookmarked for later' :
                    (searchQuery || locationQuery || filterType !== 'All' || filterSalary !== 'All') ? 'Jobs matching your search criteria' : 'Based on your profile and preferences'}
                </p>
              </div>
              {(searchQuery || locationQuery || filterType !== 'All' || filterSalary !== 'All') && (
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); setLocationQuery(''); setFilterType('All'); setFilterSalary('All'); }}
                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline text-xs sm:text-sm shrink-0 min-h-[38px] px-2.5 inline-flex items-center"
                >
                  View all
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
              {filteredJobList.length === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center py-14 sm:py-20 px-4 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
                  <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-5">
                    <Briefcase className="w-9 h-9 text-blue-500" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No jobs found</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm mb-6 text-sm">
                    {activeTab === 'applied' ? "You haven't applied to any jobs yet. Start exploring and kickstart your career!"
                      : activeTab === 'saved' ? "You haven't saved any jobs yet. Bookmark jobs you're interested in to view them later."
                      : "We couldn't find any jobs matching your search criteria. Try adjusting your filters or check back later!"}
                  </p>
                  {activeTab !== 'home' && (
                    <button type="button" onClick={() => selectTab('home')} className="btn-primary py-2.5 px-6 text-sm">
                      Explore Jobs
                    </button>
                  )}
                </div>
              ) : (
                filteredJobList.map((job) => (
                  <JobCard
                    logo={job.employer?.profilePicUrl}
                    key={job.id}
                    {...job}
                    applied={appliedJobs.includes(job.id)}
                    appStatus={applicationStatuses[job.id]}
                    isSaved={savedJobs.includes(job.id)}
                    onToggleSave={handleSave}
                    onApply={handleApply}
                  />
                ))
              )}
            </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* Bottom Navigation (Mobile Only) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 z-50 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <div className="flex justify-between items-center h-16 px-1 sm:px-2">
          <button type="button" onClick={() => selectTab('home')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'home' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Home className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Home</span>
          </button>
          <button type="button" onClick={() => selectTab('applied')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'applied' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <Briefcase className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Applied</span>
          </button>
          <button type="button" onClick={() => selectTab('applications_tracker')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'applications_tracker' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <FileText className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Track</span>
          </button>
          <button type="button" onClick={() => selectTab('saved')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'saved' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <BookmarkIcon className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Saved</span>
          </button>
          <button type="button" onClick={() => selectTab('view_profile')} className={`flex flex-col items-center justify-center flex-1 h-full py-1 space-y-1 transition-colors ${activeTab === 'view_profile' || activeTab === 'profile' ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
            <User className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default JobSeekerDashboard;
