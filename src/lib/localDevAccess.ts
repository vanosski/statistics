const DEV_KEY_STORAGE = 'll_dev_key';

/** Dev server only: full UI + local players.json without Google login. Never active in production builds. */
export function isLocalDevFullAccess(): boolean {
  if (!import.meta.env.DEV) return false;

  if (import.meta.env.VITE_DEV_FULL_ACCESS === 'true') return true;

  const secret = import.meta.env.VITE_LOCAL_DEV_KEY;
  if (!secret) return false;

  const urlKey = new URLSearchParams(window.location.search).get('dev_key');
  if (urlKey && urlKey === secret) {
    try {
      sessionStorage.setItem(DEV_KEY_STORAGE, secret);
    } catch {
      /* private browsing */
    }
    return true;
  }

  try {
    return sessionStorage.getItem(DEV_KEY_STORAGE) === secret;
  } catch {
    return false;
  }
}