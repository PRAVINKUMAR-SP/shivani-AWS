import React, { useLayoutEffect } from 'react';
import { Helmet } from 'react-helmet-async';

const SITE_URL = 'https://shivanitech.in';
const DEFAULT_IMAGE = `${SITE_URL}/logo.png`;

export default function Seo({
  title = 'Shivani Technologies | Job Portal & IT Careers in India',
  description = 'Explore verified IT jobs, fresher openings, skill assessments, and direct employer hiring on Shivani Technologies (shivanitech.in).',
  keywords = 'Shivani Technologies, job portal, shivanitech, IT jobs Chennai, fresher jobs, software developer jobs, Java developer openings, career platform',
  path = '/',
  noindex = false,
  ogType = 'website',
  ogImage = DEFAULT_IMAGE,
  jsonLd = null,
}) {
  const canonical = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const fullImageUrl = ogImage.startsWith('http')
    ? ogImage
    : `${SITE_URL}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;
  const schemas = Array.isArray(jsonLd)
    ? jsonLd.filter(Boolean)
    : jsonLd
      ? [jsonLd]
      : [];

  // Remove initial server-injected SSR SEO head nodes once React manages <head>
  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    document.head?.querySelectorAll('[data-ssr-seo="true"]').forEach((node) => {
      node.remove();
    });
  }, [title, path, noindex]);

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <link rel="canonical" href={canonical} />
      <meta
        name="robots"
        content={
          noindex
            ? 'noindex, nofollow'
            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        }
      />

      {/* Open Graph */}
      <meta property="og:locale" content="en_IN" />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={fullImageUrl} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:site_name" content="Shivani Technologies" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonical} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={fullImageUrl} />

      {/* Structured Data (JSON-LD) */}
      {schemas.map((schemaObj, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schemaObj)}
        </script>
      ))}
    </Helmet>
  );
}
