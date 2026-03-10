export function HeroBanner() {
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 shadow-2xl">
      {/* Elementos geométricos inspirados no branding */}
      <svg className="absolute inset-0 size-full" viewBox="0 0 800 500" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Grade de linhas */}
        <line x1="0" y1="250" x2="800" y2="180" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="0" y1="300" x2="800" y2="230" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
        <line x1="400" y1="0" x2="400" y2="500" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
        <line x1="600" y1="0" x2="500" y2="500" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />

        {/* Feixes de luz */}
        <line x1="200" y1="0" x2="600" y2="500" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
        <line x1="205" y1="0" x2="605" y2="500" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />

        {/* Cubos abstratos */}
        <rect x="500" y="200" width="80" height="80" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" rx="2" transform="rotate(-10 540 240)" />
        <rect x="550" y="220" width="60" height="60" stroke="rgba(255,255,255,0.08)" strokeWidth="1" rx="2" transform="rotate(5 580 250)" />
        <rect x="600" y="300" width="100" height="100" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" rx="3" />

        {/* Pontos de conexão */}
        <circle cx="380" cy="240" r="4" fill="rgba(249,77,0,0.6)" />
        <circle cx="450" cy="260" r="3" fill="rgba(249,77,0,0.4)" />
        <circle cx="520" cy="230" r="3.5" fill="rgba(249,77,0,0.5)" />
        <line x1="380" y1="240" x2="450" y2="260" stroke="rgba(249,77,0,0.3)" strokeWidth="1" />
        <line x1="450" y1="260" x2="520" y2="230" stroke="rgba(249,77,0,0.3)" strokeWidth="1" />

        {/* Hexágonos */}
        <polygon points="420,180 435,170 450,180 450,200 435,210 420,200" stroke="rgba(255,255,255,0.1)" strokeWidth="1" fill="none" />
        <polygon points="460,190 475,180 490,190 490,210 475,220 460,210" stroke="rgba(255,255,255,0.08)" strokeWidth="1" fill="none" />
      </svg>

      {/* Logo central */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="mx-auto mb-4 size-16 opacity-90">
            <g stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 14l10-4 10 4" />
              <path d="M24 10v4" />
              <path d="M14 34V20l7 8 7-8v14" />
              <path d="M32 34V22" />
              <path d="M28 26l4-4 4 4" />
              <path d="M28 32l4-4 4 4" />
            </g>
          </svg>
          <p className="font-serif text-2xl tracking-wide text-white/90">NOTASYNC</p>
          <p className="mt-1 text-xs uppercase tracking-[0.3em] text-white/40">Synchronized Finance</p>
        </div>
      </div>

      {/* Brilho no canto */}
      <div className="absolute -bottom-10 -right-10 size-40 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute -left-10 -top-10 size-32 rounded-full bg-white/5 blur-3xl" />
    </div>
  );
}
