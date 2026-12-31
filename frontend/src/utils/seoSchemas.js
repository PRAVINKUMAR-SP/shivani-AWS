import { getJobPath } from './helpers';

export const SITE_URL = 'https://shivanitech.in';
export const ORG_LOGO = `${SITE_URL}/logo.png`;

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Shivani Technologies',
    alternateName: 'Shivani Tech',
    url: SITE_URL,
    logo: ORG_LOGO,
    email: 'Hr@shivanitech.in',
    sameAs: [
      'https://www.linkedin.com/in/ashokthekumar',
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam',
      addressLocality: 'Chennai',
      addressRegion: 'Tamil Nadu',
      postalCode: '600049',
      addressCountry: 'IN',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+91-97907-04999',
        contactType: 'customer support',
        areaServed: 'IN',
        availableLanguage: ['English', 'Tamil'],
      },
    ],
  };
}

export function buildWebsiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Shivani Technologies',
    alternateName: 'shivanitech',
    url: `${SITE_URL}/`,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/jobs?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildSoftwareAppSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Shivani Technologies Job Portal',
    operatingSystem: 'Android',
    applicationCategory: 'BusinessApplication',
    downloadUrl: `${SITE_URL}/shivani-app.apk`,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
  };
}

export function buildBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path.startsWith('http') ? item.path : `${SITE_URL}${item.path}`,
    })),
  };
}

export function buildJobListSchema(jobs, name, path) {
  const validJobs = Array.isArray(jobs) ? jobs.slice(0, 15) : [];
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    url: `${SITE_URL}${path}`,
    numberOfItems: validJobs.length,
    itemListElement: validJobs.map((job, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: `${job.title || 'Job Opening'} at ${job.company || 'Shivani Partner'}`,
      url: `${SITE_URL}${getJobPath(job)}`,
    })),
  };
}

export function buildJobPostingSchema(job) {
  const datePostedStr = job?.postedAt
    ? String(job.postedAt).substring(0, 10)
    : new Date().toISOString().substring(0, 10);
  const validThroughDate = new Date(
    new Date(datePostedStr).getTime() + 45 * 24 * 60 * 60 * 1000
  ).toISOString();

  const typeStr = String(job?.type || '').toUpperCase();
  const employmentType = typeStr.includes('PART')
    ? 'PART_TIME'
    : typeStr.includes('INTERN')
    ? 'INTERN'
    : typeStr.includes('CONTRACT')
    ? 'CONTRACTOR'
    : 'FULL_TIME';

  const jobDescHtml = job?.description
    ? `<p>${job.description}</p>`
    : `<p>Career opportunity for <strong>${job?.title}</strong> at <strong>${job?.company}</strong> in ${job?.location || 'Chennai, India'}. Skills: ${Array.isArray(job?.tags) && job.tags.length > 0 ? job.tags.join(', ') : 'IT, Software Engineering'}.</p>`;

  const locationStr = String(job?.location || 'Chennai');
  const isRemote = /remote/i.test(locationStr);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job?.title || 'Job Opportunity',
    description: jobDescHtml,
    identifier: {
      '@type': 'PropertyValue',
      name: 'Shivani Technologies',
      value: String(job?.id || ''),
    },
    datePosted: datePostedStr,
    validThrough: validThroughDate,
    employmentType,
    directApply: true,
    hiringOrganization: {
      '@type': 'Organization',
      name: job?.company || 'Shivani Technologies Partner',
      sameAs: SITE_URL,
      logo: ORG_LOGO,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: locationStr,
        addressRegion: 'Tamil Nadu',
        addressCountry: 'IN',
      },
    },
    baseSalary: {
      '@type': 'MonetaryAmount',
      currency: 'INR',
      value: {
        '@type': 'QuantitativeValue',
        value: job?.salary || 'Competitive',
        unitText: 'YEAR',
      },
    },
  };

  if (isRemote) {
    schema.jobLocationType = 'TELECOMMUTE';
    schema.applicantLocationRequirements = {
      '@type': 'Country',
      name: 'India',
    };
  }
  if (Array.isArray(job?.tags) && job.tags.length > 0) {
    schema.skills = job.tags.filter(Boolean).join(', ');
  }
  return schema;
}

export function buildFaqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildLocalBusinessContactSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'EmploymentAgency',
    name: 'Shivani Technologies',
    url: SITE_URL,
    image: ORG_LOGO,
    telephone: '+91-97907-04999',
    email: 'Hr@shivanitech.in',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam',
      addressLocality: 'Chennai',
      addressRegion: 'Tamil Nadu',
      postalCode: '600049',
      addressCountry: 'IN',
    },
    areaServed: ['Chennai', 'Tamil Nadu', 'India'],
  };
}
