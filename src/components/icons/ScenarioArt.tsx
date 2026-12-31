import type { ScenarioKey } from '../../types/rpg';

interface ScenarioArtProps {
  scenarioKey: ScenarioKey;
  className?: string;
  width?: number;
  height?: number;
}

export function ScenarioArt({
  scenarioKey,
  className = '',
  width = 96,
  height = 50,
}: ScenarioArtProps) {
  switch (scenarioKey) {
    case 'general':
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <path d="M8 52Q38 42 60 50T112 48" />
          <path d="M22 48V30L30 20L38 30V48M84 48L92 22L100 48Z" fill="rgba(207,162,70,0.15)" />
          <circle cx="62" cy="16" r="5" />
        </svg>
      );
    case 'citadel':
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 58V28L26 16L40 28V58M46 58V18L60 6L74 18V58M80 58V28L94 16L108 28V58" />
          <path d="M53 58V40C53 36 67 36 67 40V58" fill="rgba(207,162,70,0.18)" />
        </svg>
      );
    case 'dragon':
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M18 48C28 24 52 16 74 26C88 32 96 20 104 12C102 28 92 42 74 46C54 50 34 52 18 48Z"
            fill="rgba(207,162,70,0.15)"
          />
          <path d="M42 22L36 10L48 18" />
        </svg>
      );
    case 'tavern':
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <path d="M24 54V28L60 10L96 28V54H24Z" fill="rgba(207,162,70,0.14)" />
          <rect x="46" y="34" width="12" height="12" />
          <rect x="66" y="36" width="14" height="18" />
          <path d="M84 18V10H92V22" />
          <circle cx="88" cy="6" r="2" />
        </svg>
      );
    case 'catacombs':
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <path d="M18 56V26C18 10 102 10 102 26V56" />
          <path d="M36 56V32C36 20 84 20 84 32V56" fill="rgba(207,162,70,0.14)" />
          <path d="M60 28V48M50 38H70" />
          <line x1="12" y1="56" x2="108" y2="56" />
        </svg>
      );
    case 'port':
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <path d="M10 48Q25 42 40 48T70 48T110 48" />
          <path d="M32 42H84L76 50H40L32 42Z" fill="rgba(207,162,70,0.16)" />
          <path d="M58 42V12" />
          <path d="M58 14L82 32H58" fill="rgba(207,162,70,0.14)" />
          <path d="M54 18L36 34H54" />
        </svg>
      );
    case 'eclipse':
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <circle cx="60" cy="30" r="18" strokeDasharray="3 2" opacity="0.6" />
          <circle cx="60" cy="30" r="12" fill="rgba(255,224,130,0.18)" />
          <circle cx="63" cy="28" r="10" fill="#100818" stroke="#ffe082" strokeWidth="1.4" />
          <path d="M12 52L46 40M108 52L74 40" opacity="0.6" />
        </svg>
      );
    default:
      return (
        <svg
          viewBox="0 0 120 64"
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M26 14H56C60 14 60 18 60 20V52C60 49 57 48 54 48H26V14Z"
            fill="rgba(207,162,70,0.14)"
          />
          <path
            d="M94 14H64C60 14 60 18 60 20V52C60 49 63 48 66 48H94V14Z"
            fill="rgba(207,162,70,0.14)"
          />
        </svg>
      );
  }
}
