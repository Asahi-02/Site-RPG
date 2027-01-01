import { resolveHeroPortraitUrl } from '../../utils/assets';
import type { AvatarRaceVisual } from '../../types/expansion';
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
  raceVisual?: AvatarRaceVisual | string;
  archetype?: string;
  name?: string;
  size?: number;
  rounded?: 'md' | 'full';
  className?: string;
}

export function HeroPortrait({
  portraitId = 'archer',
  portraitUrl,
  raceVisual,
  archetype,
  name = 'Herói',
  size = 44,
  rounded = 'md',
  className = '',
}: HeroPortraitProps) {
  const src = resolveHeroPortraitUrl({
    customUrl: portraitUrl,
    portraitId,
    raceVisual,
    archetype,
  });

  return (
    <span
      style={{ width: size, height: size }}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border-2 border-[#d9ac4e] bg-[#1a110a] shadow-[inset_0_0_8px_rgba(0,0,0,0.65),0_2px_8px_rgba(0,0,0,0.55)] ${
        rounded === 'full' ? 'rounded-full' : 'rounded-md'
      } ${className}`}
    >
      <img
        src={src}
        alt={`Retrato de ${name}`}
        className="h-full w-full object-cover object-top"
      />
    </span>
  );
}
