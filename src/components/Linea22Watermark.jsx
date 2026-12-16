/**
 * Filigrana vettoriale leggerissima "Linea dei 22" (stile match analysis rugby)
 * per aggiungere profondità tattica alla Home e alla Hero Card di Score & Tenuta.
 */
export default function Linea22Watermark({ className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 220"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Linea 10m tratteggiata */}
      <line
        x1="20"
        y1="62"
        x2="340"
        y2="62"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="12 10"
        strokeLinecap="round"
      />
      {/* Tacche verticali 15m */}
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <line x1="78" y1="48" x2="78" y2="76" />
        <line x1="282" y1="48" x2="282" y2="76" />
        <line x1="78" y1="142" x2="78" y2="174" />
        <line x1="282" y1="142" x2="282" y2="174" />
      </g>
      {/* Linea 22m continua */}
      <line
        x1="20"
        y1="158"
        x2="340"
        y2="158"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Vettore direzionale centrale */}
      <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none">
        <line x1="180" y1="158" x2="180" y2="96" />
        <path d="M 168 108 L 180 96 L 192 108" />
      </g>
      {/* Nodo radar centrale */}
      <circle
        cx="180"
        cy="158"
        r="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="180" cy="158" r="7" fill="currentColor" />
    </svg>
  );
}
