import { useEffect, useRef } from 'react';

/**
 * Mantiene acceso lo schermo durante i timer attivi usando Screen Wake Lock API.
 * Sicuro su tutti i browser (nessun errore se non supportato) e riattiva
 * automaticamente il lock quando la pagina torna visibile.
 */
export function useWakeLock(isActive) {
  const sentinelRef = useRef(null);
  const activeRef = useRef(Boolean(isActive));

  activeRef.current = Boolean(isActive);

  useEffect(() => {
    let cancelled = false;

    const releaseLock = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current && typeof current.release === 'function') {
        try {
          await current.release();
        } catch {
          // Ignora se già rilasciato dal sistema
        }
      }
    };

    const requestLock = async () => {
      if (
        cancelled ||
        !activeRef.current ||
        typeof navigator === 'undefined' ||
        !('wakeLock' in navigator) ||
        !navigator.wakeLock ||
        typeof navigator.wakeLock.request !== 'function'
      ) {
        return;
      }

      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }

      if (sentinelRef.current && !sentinelRef.current.released) {
        return;
      }

      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled || !activeRef.current) {
          try {
            await sentinel.release();
          } catch {
            // No-op
          }
          return;
        }
        sentinelRef.current = sentinel;
        sentinel.addEventListener?.('release', () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
          }
        });
      } catch {
        // Silenzioso se bloccato da risparmio energetico o browser non compatibile
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && activeRef.current) {
        requestLock();
      }
    };

    if (isActive) {
      requestLock();
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
      }
    } else {
      releaseLock();
    }

    return () => {
      cancelled = true;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      releaseLock();
    };
  }, [isActive]);
}

export default useWakeLock;
