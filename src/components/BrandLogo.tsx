import { useState } from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 40, className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-full bg-[#0e3654] text-white flex items-center justify-center shrink-0 border-2 border-slate-200 dark:border-slate-700 ${className}`}
        aria-label="Burhan Computer Academy"
      >
        <svg viewBox="0 0 64 64" className="w-[70%] h-[70%]" fill="none" stroke="currentColor" strokeWidth="4">
          <rect x="10" y="12" width="44" height="30" rx="5" />
          <path d="M24 52h16M32 42v10" strokeLinecap="round" />
          <path d="M32 34V22M24 27l4 4h4M40 27l-4 4h-4" strokeLinecap="round" />
          <circle cx="32" cy="19" r="3" />
          <circle cx="22" cy="25" r="2.5" />
          <circle cx="42" cy="25" r="2.5" />
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-full overflow-hidden shrink-0 bg-[#f6f5f0] ring-1 ring-slate-200 dark:ring-slate-700 relative ${className}`}
    >
      <img
        src="/assets/aistudio/Screenshot_20261223-120408_5120f9a7.png"
        alt="Burhan Computer Academy Pishin logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
        style={{
          objectPosition: '50% 47%',
          transform: 'scale(1.22)',
        }}
      />
    </div>
  );
}
