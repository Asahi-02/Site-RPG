import type { PortraitId } from '../../types/rpg';

export const PORTRAIT_OPTIONS: Array<{ id: PortraitId; label: string }> = [
  { id: 'archer', label: 'Arqueiro' },
  { id: 'knight', label: 'Guerreiro' },
  { id: 'mage', label: 'Maga' },
  { id: 'rogue', label: 'Ladina' },
  { id: 'paladin', label: 'Paladino' },
  { id: 'barbarian', label: 'Bárbaro' },
  { id: 'bard', label: 'Bardo' },
  { id: 'cleric', label: 'Clérigo' },
];

interface HeroPortraitProps {
  portraitId?: PortraitId;
  portraitUrl?: string;
  name?: string;
  size?: number;
  className?: string;
}

export function HeroPortrait({
  portraitId = 'archer',
  portraitUrl,
  name = 'Herói',
  size = 44,
  className = '',
}: HeroPortraitProps) {
  if (portraitUrl) {
    return (
      <img
        src={portraitUrl}
        alt={`Retrato de ${name}`}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-md border border-[var(--border-brass-bright)] object-cover ${className}`}
      />
    );
  }

  const palette: Record<PortraitId, { bg: string; accent: string }> = {
    archer: { bg: '#1e3528', accent: '#d8be73' },
    knight: { bg: '#2b323b', accent: '#e5be67' },
    mage: { bg: '#2a1f4a', accent: '#7ce2ff' },
    rogue: { bg: '#2b2220', accent: '#c9a66b' },
    paladin: { bg: '#3e3318', accent: '#ffe08a' },
    barbarian: { bg: '#451f1a', accent: '#f2a154' },
    bard: { bg: '#3d1e37', accent: '#f4cb6b' },
    cleric: { bg: '#1d323e', accent: '#f7e5b0' },
  };
  const p = palette[portraitId] || palette.archer;

  return (
    <span
      style={{ width: size, height: size, backgroundColor: p.bg }}
      className={`flex shrink-0 items-center justify-center rounded-md border border-[var(--border-brass-bright)] shadow-inner ${className}`}
      aria-label={`Brasão de ${name}`}
    >
      <svg viewBox="0 0 40 40" width={size * 0.78} height={size * 0.78} fill="none" aria-hidden="true">
        <path
          d="M20 4L33 9V19C33 27.5 27.5 33.5 20 36C12.5 33.5 7 27.5 7 19V9L20 4Z"
          stroke={p.accent}
          strokeWidth="1.6"
          fill="rgba(0,0,0,0.2)"
        />
        {portraitId === 'archer' && (
          <>
            <path d="M14 11C22 13 26 17 26 20C26 23 22 27 14 29" stroke={p.accent} strokeWidth="2" />
            <line x1="12" y1="20" x2="29" y2="20" stroke={p.accent} strokeWidth="1.6" />
          </>
        )}
        {portraitId === 'knight' && (
          <>
            <path d="M14 25V16C14 12 26 12 26 16V25" stroke={p.accent} strokeWidth="1.8" />
            <path d="M14 20H26M20 12V25" stroke={p.accent} strokeWidth="1.6" />
          </>
        )}
        {portraitId === 'mage' && (
          <polygon points="20,10 26,20 20,30 14,20" stroke={p.accent} strokeWidth="1.8" fill="rgba(124,226,255,0.2)" />
        )}
        {portraitId === 'rogue' && (
          <>
            <path d="M12 27L26 13" stroke={p.accent} strokeWidth="2" strokeLinecap="round" />
            <path d="M28 27L14 13" stroke={p.accent} strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
          </>
        )}
        {portraitId === 'paladin' && (
          <>
            <path d="M20 10V29M13 17H27" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="20" cy="17" r="3" fill={p.accent} />
          </>
        )}
        {portraitId === 'barbarian' && (
          <path
            d="M12 14C16 10 24 10 28 14L24 22L20 19L16 22L12 14ZM20 19V30"
            stroke={p.accent}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}
        {portraitId === 'bard' && (
          <>
            <ellipse cx="18" cy="23" rx="5" ry="4.5" stroke={p.accent} strokeWidth="1.8" />
            <path d="M22 20L27 11" stroke={p.accent} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {portraitId === 'cleric' && (
          <>
            <circle cx="20" cy="20" r="6" stroke={p.accent} strokeWidth="1.8" />
            <path d="M20 9V13M20 27V31M9 20H13M27 20H31" stroke={p.accent} strokeWidth="1.6" />
          </>
        )}
      </svg>
    </span>
  );
}
