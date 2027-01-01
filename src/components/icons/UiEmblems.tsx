interface EmblemProps {
  className?: string;
  size?: number;
}

export function ScrollEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4" />
      <path d="M19 17V5a2 2 0 0 0-2-2H4" />
      <path d="M11 8h4M11 12h4" />
    </svg>
  );
}

export function SwordsEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
      <path d="M13 19l6-6M16 16l4 4M19 21l2-2" />
      <path d="M14.5 6.5 18 3h3v3l-3.5 3.5" />
      <path d="M5 14l4 4M7 17l-3 3M3 19l2 2" />
    </svg>
  );
}

export function FlameEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 22c4-2 6-5.5 6-9.5C18 8 14 5 12.5 2c-.5 3-2.5 5-4 6C7 9.5 6 11.5 6 13.5 6 17.5 8 20.5 12 22Z" />
      <path d="M12 22c1.8-1 3-2.8 3-5 0-2-1.5-3.5-3-5-1.5 1.5-3 3-3 5 0 2.2 1.2 4 3 5Z" fill="currentColor" fillOpacity="0.28" />
    </svg>
  );
}

export function CastleEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 21h18M5 21V7l2-2v3h3V5h4v3h3V5l2 2v14" />
      <path d="M9 21v-5a3 3 0 0 1 6 0v5" fill="currentColor" fillOpacity="0.22" />
    </svg>
  );
}

export function CoinEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.2" />
      <circle cx="12" cy="12" r="5.5" />
      <path d="M12 8.5v7M9.5 12h5" strokeLinecap="round" />
    </svg>
  );
}

export function DiceEmblem({ className = '', size = 15 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="currentColor" fillOpacity="0.16" />
      <polygon points="12,2 18,15 6,15" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="3" y1="7" x2="6" y2="15" />
      <line x1="21" y1="7" x2="18" y2="15" />
      <line x1="12" y1="22" x2="6" y2="15" />
      <line x1="12" y1="22" x2="18" y2="15" />
    </svg>
  );
}

export function ShieldEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M12 6v12" />
    </svg>
  );
}

export function PotionEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 3h6M10 3v5l-5 9a3 3 0 0 0 2.6 4.5h8.8A3 3 0 0 0 19 17l-5-9V3" />
      <path d="M7.5 14h9l1.8 3.2A1.5 1.5 0 0 1 17 19.5H7a1.5 1.5 0 0 1-1.3-2.3L7.5 14Z" fill="currentColor" fillOpacity="0.35" stroke="none" />
    </svg>
  );
}

export function LockEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" fillOpacity="0.25" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function SoundEmblem({ muted = false, className = '', size = 14 }: EmblemProps & { muted?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fillOpacity="0.2" />
      {muted ? (
        <path d="M22 9l-6 6M16 9l6 6" />
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 5a9.5 9.5 0 0 1 0 14" />
        </>
      )}
    </svg>
  );
}

export function CogEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function TrophyEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4" />
      <path d="M6 5h12v6a6 6 0 0 1-12 0V5Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M12 17v4M8 21h8" />
    </svg>
  );
}

export function EyeEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.28" />
    </svg>
  );
}

export function SearchEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <line x1="20" y1="20" x2="16.2" y2="16.2" />
    </svg>
  );
}

export function BowEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 19c4-1 9-5 11-11 1-3 1-5 1-5" />
      <path d="M5 19L19 5M15 5h4v4" />
      <line x1="5" y1="19" x2="17" y2="3" strokeWidth="1.2" opacity="0.65" />
    </svg>
  );
}

export function BoltEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" className={className} aria-hidden="true">
      <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" fillOpacity="0.7" />
    </svg>
  );
}

export function WindEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M3 8h11a3 3 0 1 0-3-3" />
      <path d="M3 12h15a3 3 0 1 1-3 3" />
      <path d="M3 16h8" />
    </svg>
  );
}

export function SkullEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3a8 8 0 0 0-8 8c0 2.7 1.3 5 3.5 6.3V20a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-2.7C18.7 16 20 13.7 20 11a8 8 0 0 0-8-8Z" fill="currentColor" fillOpacity="0.2" />
      <circle cx="9" cy="11" r="1.4" fill="currentColor" />
      <circle cx="15" cy="11" r="1.4" fill="currentColor" />
      <path d="M10 17v3M14 17v3" />
    </svg>
  );
}

export function CrownEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 18l2-10 5 4 2-6 2 6 5-4 2 10H3Z" />
      <line x1="4" y1="20" x2="20" y2="20" />
    </svg>
  );
}

export function SparkleEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z" />
    </svg>
  );
}

export function SnowflakeEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" />
    </svg>
  );
}

export function BookOpenEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2 5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16a3 3 0 0 0-3-3H2V5Z" fill="currentColor" fillOpacity="0.16" />
      <path d="M22 5a2 2 0 0 0-2-2h-6a2 2 0 0 0-2 2v16a3 3 0 0 1 3-3h7V5Z" fill="currentColor" fillOpacity="0.16" />
    </svg>
  );
}

export function SunEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.24" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export function MoonEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.7 6.7 0 0 0 10.5 10.5Z" fill="currentColor" fillOpacity="0.22" />
    </svg>
  );
}

export function DawnEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M3 18h18M6 14a6 6 0 0 1 12 0" fill="currentColor" fillOpacity="0.18" />
      <path d="M12 4v3M5.6 7.6l2 2M18.4 7.6l-2 2M8 21h8" />
    </svg>
  );
}

export function DuskEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M3 17h18M7 17a5 5 0 0 1 10 0" fill="currentColor" fillOpacity="0.18" />
      <path d="M12 9V5M9.5 7.5 12 10l2.5-2.5M6 20h12" />
    </svg>
  );
}

export function FogEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M4 10h16M2 14h14M6 18h15" />
      <path d="M7 6a4 4 0 0 1 7.6-1.4A3.5 3.5 0 0 1 19 8" opacity="0.65" />
    </svg>
  );
}

export function StormEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 15h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 6 3.5 3.5 0 0 0 6 15Z" fill="currentColor" fillOpacity="0.16" />
      <path d="m13 15-2 4h3l-2 3" />
    </svg>
  );
}

export function LampEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 18h6M10 21h4" />
      <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V18h6v-1.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}

export function PaletteEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h6a3 3 0 0 0 3-3A6 6 0 0 0 12 3Z" fill="currentColor" fillOpacity="0.18" />
      <circle cx="8" cy="10" r="1" fill="currentColor" />
      <circle cx="11" cy="7" r="1" fill="currentColor" />
      <circle cx="15" cy="7.5" r="1" fill="currentColor" />
    </svg>
  );
}

export function SaveEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 3h11l4 4v14H5V3Z" fill="currentColor" fillOpacity="0.16" />
      <path d="M8 3v6h8V3M8 21v-7h8v7" />
    </svg>
  );
}

export function MapEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" fill="currentColor" fillOpacity="0.16" />
      <path d="M9 3v15M15 6v15" />
    </svg>
  );
}

export function DropletEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11Z" fill="currentColor" fillOpacity="0.28" />
    </svg>
  );
}

export function HeartEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 20s-7.5-4.8-9-9.5A5.2 5.2 0 0 1 12 6.8a5.2 5.2 0 0 1 9 3.7C19.5 15.2 12 20 12 20Z" fill="currentColor" fillOpacity="0.28" />
    </svg>
  );
}

export function AlertEmblem({ className = '', size = 14 }: EmblemProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3 2.5 20h19L12 3Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M12 9v5M12 17h.01" />
    </svg>
  );
}
