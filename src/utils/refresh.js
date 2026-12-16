import { triggerHaptic } from './storage';

const REFRESH_PARAM = '_v';

/**
 * Rimuove il parametro cache-buster dall'URL dopo il ricaricamento
 * per mantenere l'indirizzo pulito.
 */
export function cleanRefreshParam() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has(REFRESH_PARAM)) {
      url.searchParams.delete(REFRESH_PARAM);
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  } catch {
    // No-op
  }
}

/**
 * Forza il ricaricamento dell'ultima versione disponibile online,
 * svuotando eventuali cache locali del browser e aggiungendo un cache-buster.
 */
export async function forceAppUpdate() {
  triggerHaptic(12);

  if (typeof window === 'undefined') return;

  try {
    if ('caches' in window && window.caches) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // Ignora eventuali restrizioni del browser
  }

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch {
    // Ignora eventuali restrizioni del browser
  }

  try {
    const url = new URL(window.location.href);
    url.searchParams.set(REFRESH_PARAM, String(Date.now()));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
}
