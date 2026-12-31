const GA_ID_PATTERN = /^G-[A-Z0-9]+$/i;
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/i;

let gaScriptInjected = false;
let gtmScriptInjected = false;

function readMetaContent(name) {
  if (typeof document === 'undefined') return '';
  return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || '';
}

function ensureGtag() {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
}

export function getGtmContainerId() {
  const envId = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GTM_CONTAINER_ID : '';
  const raw = String(envId || readMetaContent('gtm-container-id') || '').trim();
  return GTM_ID_PATTERN.test(raw) ? raw : '';
}

export function getGaMeasurementId() {
  const envId = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GA_MEASUREMENT_ID : '';
  const raw = String(envId || readMetaContent('ga-measurement-id') || '').trim();
  return GA_ID_PATTERN.test(raw) ? raw : '';
}

export function initAnalytics() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const gtmId = getGtmContainerId();
  if (gtmId && !gtmScriptInjected) {
    const existingGtmScript = document.querySelector(
      `script[src*="googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}"]`
    );
    ensureGtag();
    if (!existingGtmScript) {
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      const gtmScript = document.createElement('script');
      gtmScript.async = true;
      gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
      document.head.appendChild(gtmScript);
    }
    gtmScriptInjected = true;
  }

  const measurementId = getGaMeasurementId();
  if (!measurementId || gaScriptInjected) return;

  gaScriptInjected = true;
  ensureGtag();
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false });

  const gaScript = document.createElement('script');
  gaScript.async = true;
  gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(gaScript);
}

export function trackPageView(path, title) {
  if (typeof window === 'undefined') return;
  const gtmId = getGtmContainerId();
  const measurementId = getGaMeasurementId();
  if (!gtmId && !measurementId) return;

  const payload = {
    page_path: path,
    page_location: window.location.href,
    page_title: title || document.title,
  };

  if (gtmId) {
    ensureGtag();
    window.dataLayer.push({ event: 'page_view', ...payload });
  }

  if (measurementId && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', payload);
  }
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  const gtmId = getGtmContainerId();
  const measurementId = getGaMeasurementId();
  if (!gtmId && !measurementId) return;

  if (gtmId) {
    ensureGtag();
    window.dataLayer.push({ event: eventName, ...params });
  }

  if (measurementId && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}
