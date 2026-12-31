const GA_ID_PATTERN = /^G-[A-Z0-9]+$/i;

let scriptInjected = false;

export function getGaMeasurementId() {
  const envId = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GA_MEASUREMENT_ID : '';
  const metaId =
    typeof document !== 'undefined'
      ? document.querySelector('meta[name="ga-measurement-id"]')?.getAttribute('content')
      : '';
  const raw = String(envId || metaId || '').trim();
  return GA_ID_PATTERN.test(raw) ? raw : '';
}

export function initAnalytics() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const measurementId = getGaMeasurementId();
  if (!measurementId || scriptInjected) return;

  scriptInjected = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

export function trackPageView(path, title) {
  if (typeof window === 'undefined') return;
  const measurementId = getGaMeasurementId();
  if (!measurementId || typeof window.gtag !== 'function') return;

  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: title || document.title,
  });
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  const measurementId = getGaMeasurementId();
  if (!measurementId || typeof window.gtag !== 'function') return;

  window.gtag('event', eventName, params);
}
