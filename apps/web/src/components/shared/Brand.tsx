import { cn } from '@/lib/cn';

export function OroLogo({
  inverted = false,
  primaryWord = 'ORO',
  secondaryWord = 'HOME',
  className,
}: {
  inverted?: boolean;
  primaryWord?: string;
  secondaryWord?: string;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M18 3.5L4 14.5V30.5C4 31.6 4.9 32.5 6 32.5H13.5V22.5C13.5 21.4 14.4 20.5 15.5 20.5H20.5C21.6 20.5 22.5 21.4 22.5 22.5V32.5H30C31.1 32.5 32 31.6 32 30.5V14.5L18 3.5Z"
          fill={inverted ? '#FFFFFF' : 'var(--color-oro-700, #0F6B3E)'}
        />
        <path
          d="M13 17.2L16.5 20.5L23.5 13.5"
          stroke={inverted ? 'var(--color-oro-700, #0F6B3E)' : '#FFFFFF'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-xl font-extrabold tracking-tight leading-none">
        <span className={inverted ? 'text-white' : 'text-[var(--color-oro-700,#0F6B3E)]'}>
          {primaryWord}
        </span>{' '}
        <span className={inverted ? 'text-emerald-200 font-semibold' : 'text-[#4B6B5A] font-semibold'}>
          {secondaryWord}
        </span>
      </span>
    </span>
  );
}

/**
 * Cheerful ORU chick mascot (hero thumbs-up & search magnifying-glass variants).
 * Crisp vector SVG — zero CLS, tiny payload, instant retina rendering.
 */
export function OruMascot({
  variant = 'hero',
  className,
}: {
  variant?: 'hero' | 'search';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('select-none drop-shadow-xl', className)}
      role="img"
      aria-label={variant === 'hero' ? 'ORU mascot giving thumbs up' : 'ORU mascot holding magnifying glass'}
    >
      {/* Backpack */}
      <rect x="44" y="96" width="92" height="62" rx="22" fill="#E2E8F0" />
      <rect x="49" y="102" width="82" height="50" rx="18" fill="#F8FAFC" />

      {/* Hair tuft */}
      <path d="M84 22C82 10 92 4 98 14C102 6 112 8 108 21C114 15 120 20 112 28" fill="#FACC15" stroke="#EAB308" strokeWidth="2" strokeLinecap="round" />

      {/* Head */}
      <ellipse cx="92" cy="68" rx="46" ry="44" fill="url(#oruHead)" />
      {/* Rosy cheeks */}
      <ellipse cx="64" cy="78" rx="7" ry="4.5" fill="#FDBA74" opacity="0.7" />
      <ellipse cx="118" cy="78" rx="7" ry="4.5" fill="#FDBA74" opacity="0.7" />

      {/* Eyes (left open, right winking!) */}
      <ellipse cx="75" cy="64" rx="7" ry="8.5" fill="#0F172A" />
      <circle cx="77.5" cy="61" r="2.6" fill="#FFFFFF" />
      <path d="M101 64C105 58 113 58 117 64" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />

      {/* Beak smile */}
      <path d="M81 74C87 71 97 71 103 74C100 84 84 84 81 74Z" fill="#FB923C" />
      <path d="M84 78C89 82 95 82 100 78" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />

      {/* Green ORO Hoodie */}
      <path d="M48 118C48 100 66 96 92 96C118 96 136 100 136 118V172C136 178 131 182 125 182H59C53 182 48 178 48 172V118Z" fill="#0F6B3E" />
      <path d="M56 114C56 103 70 98 92 98C114 98 128 103 128 114V122C116 112 68 112 56 122V114Z" fill="#FFFFFF" />
      {/* White hoodie strings */}
      <path d="M82 110V128" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <path d="M102 110V128" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />

      {/* White chest emblem */}
      <circle cx="92" cy="146" r="21" fill="#FFFFFF" />
      <text x="92" y="144" textAnchor="middle" fill="#0F6B3E" fontSize="11" fontWeight="800" fontFamily="sans-serif">ORO</text>
      <text x="92" y="155" textAnchor="middle" fill="#475569" fontSize="8" fontWeight="700" fontFamily="sans-serif">HOME</text>

      {variant === 'hero' ? (
        /* Thumbs up left arm */
        <g>
          <path d="M52 124C36 124 28 114 26 98" stroke="#FACC15" strokeWidth="18" strokeLinecap="round" />
          <circle cx="28" cy="96" r="11" fill="#FACC15" />
          <rect x="24" y="75" width="9" height="20" rx="4.5" fill="#FACC15" stroke="#EAB308" strokeWidth="1.5" />
        </g>
      ) : (
        /* Magnifying glass in left wing */
        <g>
          <path d="M54 128C40 124 34 114 34 102" stroke="#FACC15" strokeWidth="16" strokeLinecap="round" />
          <line x1="32" y1="100" x2="22" y2="122" stroke="#064E3B" strokeWidth="6" strokeLinecap="round" />
          <circle cx="38" cy="82" r="19" fill="#DCFCE7" fillOpacity="0.65" stroke="#16A34A" strokeWidth="5.5" />
          <path d="M29 74C32 69 38 67 44 69" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        </g>
      )}

      {/* Right wing wave */}
      <path d="M132 126C146 130 152 140 148 152" stroke="#0F6B3E" strokeWidth="16" strokeLinecap="round" />
      <circle cx="147" cy="153" r="9" fill="#FACC15" />

      <defs>
        <radialGradient id="oruHead" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(82 54) rotate(55) scale(64)">
          <stop stopColor="#FEF08A" />
          <stop offset="0.55" stopColor="#FACC15" />
          <stop offset="1" stopColor="#EAB308" />
        </radialGradient>
      </defs>
    </svg>
  );
}
