import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Briefcase, Clock, Bookmark as BookmarkIcon, Check } from 'lucide-react';
import { getInitials, resolveAssetUrl, formatSalaryDisplay, formatPostedDate, getJobPath } from '../utils/helpers';

const STATUS_BADGE_MAP = {
  'PENDING': 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/50',
  'RESUME VIEWED': 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200/70 dark:border-blue-800/50',
  'CONTACT VIEWED': 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200/70 dark:border-purple-800/50',
  'SHORTLISTED': 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50',
  'REJECTED': 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-200/70 dark:border-red-800/50',
};

const JobCard = ({
  id,
  title,
  company,
  logo,
  employer,
  location,
  salary,
  type,
  description,
  tags = [],
  time,
  postedAt,
  isSaved = false,
  onToggleSave,
  applied = false,
  appStatus,
  onApply,
}) => {
  const companyLogo = logo || employer?.profilePicUrl;
  const visibleTags = Array.isArray(tags) ? tags.filter(Boolean).slice(0, 3) : [];
  const extraTagCount = Array.isArray(tags) ? Math.max(0, tags.filter(Boolean).length - 3) : 0;
  const trimmedDesc = description && String(description).trim();
  const jobUrl = getJobPath({ id, title, location });

  return (
    <article className="bg-white dark:bg-slate-800/95 border border-slate-200/90 dark:border-slate-700/85 rounded-2xl p-5 flex flex-col h-full shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:shadow-[0_10px_28px_-6px_rgba(15,23,42,0.1)] dark:hover:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.45)] hover:border-slate-300 dark:hover:border-slate-600 transition-all duration-200">
      {/* Header: Logo, Role, Company, Save */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-slate-100 dark:bg-slate-700/80 border border-slate-200/80 dark:border-slate-600/80 text-slate-700 dark:text-slate-100 flex items-center justify-center font-bold text-base sm:text-lg uppercase overflow-hidden shrink-0">
            {companyLogo ? (
              <img src={resolveAssetUrl(companyLogo)} alt={`${company || 'Employer'} company logo`} width="48" height="48" loading="lazy" decoding="async" className="w-full h-full object-cover" />
            ) : (
              getInitials(company) || 'C'
            )}
          </div>
          <div className="min-w-0 flex-1">
            <Link
              to={jobUrl}
              className="block py-0.5 -my-0.5 group focus:outline-none"
            >
              <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-[17px] leading-snug line-clamp-2 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                {title}
              </h3>
            </Link>
            <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 capitalize truncate mt-1">
              {company || 'Hiring Partner'}
            </p>
          </div>
        </div>

        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(id)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save job'}
            className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-colors shrink-0 ${
              isSaved
                ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400'
                : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50'
            }`}
          >
            <BookmarkIcon className={`w-4.5 h-4.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      {/* Classic Key Facts Panel */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 px-3.5 py-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-700/70 mb-4">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">Location</div>
          <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate capitalize">{location || 'Flexible'}</span>
          </div>
        </div>

        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">Compensation</div>
          <div className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white truncate">
            {formatSalaryDisplay(salary)}
          </div>
        </div>

        <div className="col-span-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {type || 'Full-time'}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            <Clock className="w-3 h-3 shrink-0" />
            {formatPostedDate(postedAt, time)}
          </span>
        </div>
      </div>

      {/* Optional Summary Excerpt */}
      {trimmedDesc && (
        <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mb-3.5">
          {trimmedDesc}
        </p>
      )}

      {/* Compact Skills Strip */}
      {visibleTags.length > 0 && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-1.5">
            {visibleTags.map((tag, i) => (
              <span
                key={i}
                className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] sm:text-xs font-medium truncate max-w-[170px]"
              >
                {tag}
              </span>
            ))}
            {extraTagCount > 0 && (
              <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400 text-[11px] sm:text-xs font-semibold">
                +{extraTagCount} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Classic Footer Action: Single Website-Blue Apply Button */}
      <div className="mt-auto pt-3.5 border-t border-slate-100 dark:border-slate-700/80">
        {onApply ? (
          applied ? (
            <span
              className={`w-full inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold whitespace-nowrap ${
                STATUS_BADGE_MAP[appStatus || 'PENDING'] || STATUS_BADGE_MAP.PENDING
              }`}
            >
              {appStatus && appStatus !== 'PENDING' && appStatus !== 'REJECTED' && <Check className="w-4 h-4" />}
              {appStatus || 'Applied'}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onApply(id)}
              className="btn-primary w-full py-2.5 px-5 min-h-[42px] text-xs sm:text-sm shadow-sm"
            >
              Apply Now
            </button>
          )
        ) : (
          <Link
            to={jobUrl}
            className="btn-primary w-full py-2.5 px-5 min-h-[42px] text-xs sm:text-sm shadow-sm"
          >
            Apply Now
          </Link>
        )}
      </div>
    </article>
  );
};

export default JobCard;
