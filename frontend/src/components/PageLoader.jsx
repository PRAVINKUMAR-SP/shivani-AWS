import React from 'react';

export const JobGridSkeleton = ({ count = 6 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white dark:bg-slate-800/95 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl p-5 flex flex-col gap-4 animate-pulse"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 flex-1">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-slate-200 dark:bg-slate-700 shrink-0" />
            <div className="flex-1 space-y-2 pt-0.5">
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
              <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded w-1/2" />
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700/60 shrink-0" />
        </div>
        <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-900/50" />
        <div className="flex gap-2">
          <div className="h-6 w-16 bg-slate-100 dark:bg-slate-700/60 rounded-md" />
          <div className="h-6 w-20 bg-slate-100 dark:bg-slate-700/60 rounded-md" />
          <div className="h-6 w-14 bg-slate-100 dark:bg-slate-700/60 rounded-md" />
        </div>
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/80">
          <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded-xl w-full" />
        </div>
      </div>
    ))}
  </div>
);

export const CompanyGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-5 sm:p-6 space-y-4 animate-pulse"
      >
        <div className="flex items-start justify-between">
          <div className="w-14 h-14 rounded-full bg-slate-200 dark:bg-slate-700" />
          <div className="w-12 h-6 rounded-lg bg-slate-100 dark:bg-slate-700/60" />
        </div>
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-2/3" />
        <div className="space-y-2">
          <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded w-full" />
          <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded w-5/6" />
        </div>
        <div className="h-10 bg-slate-100 dark:bg-slate-700/60 rounded-xl w-full" />
      </div>
    ))}
  </div>
);

export const JobDetailsSkeleton = () => (
  <div className="bg-slate-50 dark:bg-[#0f172a] min-h-[calc(100vh-80px)] py-6 sm:py-12 px-4 animate-pulse">
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="h-4 w-44 bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-200 dark:bg-slate-700 shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-32 bg-slate-100 dark:bg-slate-700/60 rounded" />
            <div className="h-7 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="h-4 w-40 bg-slate-100 dark:bg-slate-700/60 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-700/40" />
          ))}
        </div>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 space-y-3">
        <div className="h-5 w-44 bg-slate-200 dark:bg-slate-700 rounded" />
        <div className="h-4 w-full bg-slate-100 dark:bg-slate-700/60 rounded" />
        <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-700/60 rounded" />
        <div className="h-4 w-4/6 bg-slate-100 dark:bg-slate-700/60 rounded" />
      </div>
    </div>
  </div>
);

export const DashboardSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-3 gap-2.5 sm:gap-4 md:gap-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-24 sm:h-28 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700" />
      ))}
    </div>
    <div className="h-14 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700" />
    <JobGridSkeleton count={3} />
  </div>
);

export const PageSuspenseFallback = () => (
  <div className="min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-[#0f172a] py-10 px-4 animate-pulse">
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="h-8 w-56 bg-slate-200 dark:bg-slate-800 rounded-xl mx-auto" />
      <div className="h-4 w-80 max-w-full bg-slate-200/70 dark:bg-slate-800/70 rounded-lg mx-auto" />
      <JobGridSkeleton count={3} />
    </div>
  </div>
);
