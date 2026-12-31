export const getInitials = (name) => {
  if (!name) return "U";
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

/** Normalize stored upload URLs to work reliably across local dev proxy and production domains. */
export const resolveAssetUrl = (url) => {
  if (!url) return '';
  return url
    .replace(/^https?:\/\/localhost:\d+/, '')
    .replace(/^\/uploads\//, '/api/uploads/');
};

export const formatSalaryDisplay = (salary) => {
  if (!salary || !String(salary).trim()) return 'Not disclosed';
  const raw = String(salary).trim();
  const monthlyMatch = raw.match(/^(\d[\d,]*)\s*(monthly|per month|\/mo|pm)$/i);
  if (monthlyMatch) {
    const num = Number(monthlyMatch[1].replace(/,/g, ''));
    if (!Number.isNaN(num)) {
      return `₹${num.toLocaleString('en-IN')} / mo`;
    }
  }
  const annualMatch = raw.match(/^(\d[\d,.]*(?:\s*-\s*\d[\d,.]*)?)\s*(lpa|yearly|per annum|pa)$/i);
  if (annualMatch) {
    return `₹${annualMatch[1].trim()} LPA`;
  }
  if (/^[₹$]/.test(raw)) return raw;
  if (/^\d/.test(raw)) return `₹${raw}`;
  return raw;
};

export const toJobSlug = (title, location) => {
  const raw = `${title || ''}-${location || 'india'}`;
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

export const getJobPath = (jobOrId, title, location) => {
  if (jobOrId && typeof jobOrId === 'object') {
    const id = jobOrId.id;
    const slug = toJobSlug(jobOrId.title, jobOrId.location);
    return slug ? `/jobs/${id}-${slug}` : `/jobs/${id}`;
  }
  const slug = toJobSlug(title, location);
  return slug ? `/jobs/${jobOrId}-${slug}` : `/jobs/${jobOrId}`;
};

export const formatPostedDate = (postedAt, fallbackTime) => {
  if (fallbackTime) return fallbackTime;
  if (!postedAt) return 'Recently';
  const date = new Date(postedAt);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1d ago';
  if (diffDays <= 14) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
};
