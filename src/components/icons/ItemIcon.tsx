import type { ItemIconKey } from '../../types/rpg';

interface ItemIconProps {
  iconKey: ItemIconKey;
  tone?: 'armor' | 'weapon' | 'relic' | 'bag';
  dimmed?: boolean;
  size?: 'sm' | 'md';
  imageUrl?: string;
  alt?: string;
}

function renderGlyph(iconKey: ItemIconKey) {
  switch (iconKey) {
    case 'hood':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M18 5C11 5 7 11 7 19L5 28L12 26V20C12 15.5 14.5 13 18 13C21.5 13 24 15.5 24 20V26L31 28L29 19C29 11 25 5 18 5Z"
            fill="#6b4426"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M12 20C12 15.5 14.5 13 18 13C21.5 13 24 15.5 24 20V25H12V20Z"
            fill="#23160d"
            stroke="#c89b44"
            strokeWidth="1.2"
          />
          <path d="M18 5V13" stroke="#e5be67" strokeWidth="1.2" opacity="0.7" />
        </svg>
      );
    case 'head':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M8 23C8 13 12 6 18 6C24 6 28 13 28 23L25 29H20V19H16V29H11L8 23Z"
            fill="#7d8792"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 6V19" stroke="#f4d88c" strokeWidth="1.8" />
          <path d="M10 18H26" stroke="#e5be67" strokeWidth="1.4" />
        </svg>
      );
    case 'armor':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M11 6L5 11L8 18L11 16V30H25V16L28 18L31 11L25 6L21 10H15L11 6Z"
            fill="#784828"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 10V30" stroke="#e5be67" strokeWidth="1.4" />
          <path d="M11 22H25" stroke="#d9aa52" strokeWidth="1.6" />
          <rect x="16" y="20.5" width="4" height="3" rx="0.6" fill="#f4d078" />
        </svg>
      );
    case 'melee':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M27 5L31 9L15 25L11 21L27 5Z"
            fill="#b8c4d0"
            stroke="#f0d285"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M27 5L13 23" stroke="#ffffff" strokeWidth="1" opacity="0.6" />
          <path d="M9 19L17 27" stroke="#e5be67" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 24L6 30" stroke="#7c4a24" strokeWidth="3" strokeLinecap="round" />
          <circle cx="6" cy="30" r="2.2" fill="#e5be67" />
        </svg>
      );
    case 'axe':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path d="M10 29L24 9" stroke="#7c4a24" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M17 9C23 7 29 10 29 16C25 18 20 17 17 14Z"
            fill="#b0bcc8"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="29.5" r="2" fill="#e5be67" />
        </svg>
      );
    case 'hammer':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path d="M18 11V31" stroke="#7c4a24" strokeWidth="3.2" strokeLinecap="round" />
          <rect
            x="8"
            y="6"
            width="20"
            height="9"
            rx="2"
            fill="#8c98a5"
            stroke="#e5be67"
            strokeWidth="1.5"
          />
          <path d="M13 6V15M23 6V15" stroke="#e5be67" strokeWidth="1.2" />
        </svg>
      );
    case 'ranged':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M10 5C21 7 26 14 26 18C26 22 21 29 10 31"
            stroke="#b97b40"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M10 5C21 7 26 14 26 18C26 22 21 29 10 31"
            stroke="#e5be67"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <line x1="10" y1="6" x2="10" y2="30" stroke="#dfd3ba" strokeWidth="1.2" />
          <line x1="6" y1="18" x2="30" y2="18" stroke="#e5be67" strokeWidth="1.6" />
          <polygon points="27,14.5 32,18 27,21.5" fill="#d0dae4" stroke="#e5be67" strokeWidth="1" />
        </svg>
      );
    case 'arrows':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path d="M9 28L25 10M14 29L29 12" stroke="#b97b40" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="24,8 29,7 27,12" fill="#d0dae4" stroke="#e5be67" strokeWidth="0.9" />
          <polygon points="28,10 33,9 31,14" fill="#d0dae4" stroke="#e5be67" strokeWidth="0.9" />
          <path d="M8 24L12 28M12 25L16 29" stroke="#e5be67" strokeWidth="1.6" />
        </svg>
      );
    case 'dagger':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M25 7L29 11L16 24L12 20L25 7Z"
            fill="#9fb0bf"
            stroke="#e5be67"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line x1="10" y1="18" x2="18" y2="26" stroke="#e5be67" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="13" y1="23" x2="8" y2="28" stroke="#6c3f1f" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="8" cy="28" r="1.8" fill="#e5be67" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M18 5L29 9V18C29 25 24 30 18 32C12 30 7 25 7 18V9L18 5Z"
            fill="#7c4b27"
            stroke="#e5be67"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M18 9V28M10 17H26" stroke="#d5a64a" strokeWidth="1.6" />
          <circle cx="18" cy="17" r="2.6" fill="#c7d0d9" stroke="#e5be67" strokeWidth="1.1" />
        </svg>
      );
    case 'hands':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M11 9H25L27 25C27 28 24 30 18 30C12 30 9 28 9 25L11 9Z"
            fill="#734525"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M10.5 15H25.5M10 21H26" stroke="#d9aa52" strokeWidth="1.4" />
          <circle cx="18" cy="18" r="1.8" fill="#f0d285" />
        </svg>
      );
    case 'boots':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M11 6H20V20L28 24C30 25 30 29 27 29H9V22L11 19V6Z"
            fill="#6b3e20"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M11 12H20" stroke="#e5be67" strokeWidth="1.5" />
          <rect x="17" y="10.5" width="3.5" height="3" rx="0.5" fill="#f0d285" />
          <path d="M9 26H29" stroke="#3a2110" strokeWidth="2" />
        </svg>
      );
    case 'ring':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <circle
            cx="18"
            cy="21"
            r="8.5"
            stroke="#e5be67"
            strokeWidth="2.6"
            fill="rgba(229,190,103,0.12)"
          />
          <polygon points="18,6 23,11 18,16 13,11" fill="#4cc9f0" stroke="#f5dc96" strokeWidth="1.4" />
        </svg>
      );
    case 'relic':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <circle
            cx="18"
            cy="21"
            r="8.5"
            stroke="#e5be67"
            strokeWidth="2.6"
            fill="rgba(229,190,103,0.12)"
          />
          <polygon points="18,6 23,11 18,16 13,11" fill="#3bb284" stroke="#f5dc96" strokeWidth="1.4" />
        </svg>
      );
    case 'potion':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M14 6H22M15 6V12L9 22C7.8 24.5 9.5 29 13.5 29H22.5C26.5 29 28.2 24.5 27 22L21 12V6"
            fill="#2c1718"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 21H25.5L26.3 23C27 25 25.5 28 22.5 28H13.5C10.5 28 9 25 9.7 23L10.5 21Z"
            fill="#c6363c"
          />
          <rect x="15" y="4" width="6" height="2.8" rx="1" fill="#a87644" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M18 4C22 8.5 24 11.5 21.5 15.5C19.5 18 16 18 14.5 15C13 11.5 15.5 7.5 18 4Z"
            fill="#f29b38"
            stroke="#ffe08a"
            strokeWidth="1.3"
          />
          <path
            d="M14 17H22L19.5 31H16.5L14 17Z"
            fill="#784624"
            stroke="#e5be67"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'scroll':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <rect
            x="8"
            y="6"
            width="20"
            height="24"
            rx="2"
            fill="#5e3a20"
            stroke="#e5be67"
            strokeWidth="1.5"
          />
          <path d="M12 13H24M12 18H24M12 23H19" stroke="#f0d285" strokeWidth="1.4" />
        </svg>
      );
    case 'whetstone':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <polygon
            points="7,24 22,9 29,14 14,29"
            fill="#707b87"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M12 22L23 11" stroke="#c8d4e0" strokeWidth="1.2" opacity="0.7" />
        </svg>
      );
    case 'instrument':
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <ellipse cx="14" cy="23" rx="7" ry="6.5" fill="#9c6230" stroke="#e5be67" strokeWidth="1.5" />
          <path d="M19 19L28 7" stroke="#6b3e20" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="14" cy="23" r="2" fill="#23160d" />
          <path d="M25 6L30 9" stroke="#e5be67" strokeWidth="1.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M13 8H23L20.5 13C26 15 28.5 19.5 27.5 25.5C26.5 29 23 30 18 30C13 30 9.5 29 8.5 25.5C7.5 19.5 10 15 15.5 13L13 8Z"
            fill="#7c4e28"
            stroke="#e5be67"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M14 13H22" stroke="#f0d285" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export function ItemIcon({
  iconKey,
  tone = 'armor',
  dimmed = false,
  size = 'md',
  imageUrl,
  alt = '',
}: ItemIconProps) {
  const bgMap = {
    weapon: 'radial-gradient(circle at 35% 30%, rgba(196,154,88,0.28), rgba(28,16,12,0.74) 82%)',
    armor: 'radial-gradient(circle at 35% 30%, rgba(168,118,66,0.3), rgba(22,15,10,0.74) 82%)',
    relic: 'radial-gradient(circle at 35% 30%, rgba(74,178,140,0.3), rgba(14,24,20,0.78) 82%)',
    bag: 'radial-gradient(circle at 35% 30%, rgba(207,162,70,0.2), rgba(14,10,7,0.6) 84%)',
  };
  const border = dimmed
    ? 'border-dashed border-[var(--border-faint)] opacity-45'
    : tone === 'relic'
      ? 'border-[rgba(126,214,178,0.68)]'
      : 'border-[var(--border-brass)]';
  const dim = size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-md border shadow-[inset_0_0_10px_rgba(0,0,0,0.45)] transition-transform ${dim} ${border}`}
      style={{ background: dimmed ? 'rgba(0,0,0,0.18)' : bgMap[tone] || bgMap.bag }}
    >
      {imageUrl ? (
        <img src={imageUrl} alt={alt} className="h-full w-full object-cover" />
      ) : (
        renderGlyph(iconKey)
      )}
    </span>
  );
}
