import axios from 'axios';

const SYNC_CHANNEL_NAME = 'shivani_live_sync';
const SYNC_EVENT_NAME = 'shivani:live-sync';

let initialized = false;
let channel = null;

function getSyncChannel() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!channel) {
    try {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    } catch {
      channel = null;
    }
  }
  return channel;
}

export function broadcastLiveSync(scope = 'all') {
  if (typeof window === 'undefined') return;
  const detail = { scope, ts: Date.now() };
  try {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail }));
  } catch {
    // ignore
  }
  try {
    getSyncChannel()?.postMessage(detail);
  } catch {
    // ignore
  }
}

export function initLiveApiSync() {
  if (initialized) return;
  initialized = true;

  axios.interceptors.request.use((config) => {
    const method = (config.method || 'get').toLowerCase();
    const url = config.url || '';
    if (method === 'get' && url.includes('/api/')) {
      config.headers = config.headers || {};
      config.headers['Cache-Control'] = 'no-cache';
      config.headers.Pragma = 'no-cache';
    }
    return config;
  });

  axios.interceptors.response.use(
    (response) => {
      const method = (response.config?.method || '').toLowerCase();
      const url = response.config?.url || '';
      if (['post', 'put', 'patch', 'delete'].includes(method) && url.includes('/api/') && !url.includes('/api/auth/')) {
        broadcastLiveSync('mutation');
      }
      return response;
    },
    async (error) => {
      const config = error?.config;
      const method = (config?.method || '').toLowerCase();
      const url = config?.url || '';
      const status = error?.response?.status;
      const isTransient = !status || status === 502 || status === 503 || status === 504;

      if (config && method === 'get' && url.includes('/api/') && !config._retried && isTransient) {
        config._retried = true;
        await new Promise((resolve) => setTimeout(resolve, 500));
        return axios.request(config);
      }
      return Promise.reject(error);
    }
  );
}

/**
 * Keeps website views automatically synced with backend changes from mobile APK or other tabs.
 */
export function subscribeLiveSync(callback, { intervalMs = 25000, minGapMs = 1500 } = {}) {
  if (typeof window === 'undefined' || typeof callback !== 'function') {
    return () => {};
  }

  let lastTriggerAt = 0;
  const trigger = () => {
    const now = Date.now();
    if (now - lastTriggerAt < minGapMs) return;
    lastTriggerAt = now;
    callback();
  };

  const onFocus = () => trigger();
  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      trigger();
    }
  };
  const onWindowEvent = () => trigger();

  window.addEventListener('focus', onFocus);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener(SYNC_EVENT_NAME, onWindowEvent);

  const bc = getSyncChannel();
  const onChannelMsg = () => trigger();
  bc?.addEventListener('message', onChannelMsg);

  const timer = intervalMs > 0
    ? window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          trigger();
        }
      }, intervalMs)
    : null;

  return () => {
    window.removeEventListener('focus', onFocus);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener(SYNC_EVENT_NAME, onWindowEvent);
    bc?.removeEventListener('message', onChannelMsg);
    if (timer) window.clearInterval(timer);
  };
}
