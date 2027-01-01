import { SCENARIO_BACKGROUNDS } from '../../utils/assets';
import type { ScenarioKey } from '../../types/rpg';

interface ScenarioArtProps {
  scenarioKey: ScenarioKey;
  className?: string;
  width?: number;
  height?: number;
  alt?: string;
  cover?: boolean;
  eager?: boolean;
}

const SCENARIO_ALT: Record<ScenarioKey, string> = {
  general: 'Estrada Real de Valedor ao entardecer',
  tavern: 'Interior iluminado da Taverna da Névoa Rubra',
  port: 'Porto dos Corsários sob névoa ao crepúsculo',
  citadel: 'A Cidadela Sem Estrelas sobre penhascos negros',
  catacombs: 'Catacumbas do Rei Sem Coroa',
  dragon: 'Caverna vulcânica do Tesouro de Ignis',
  eclipse: 'Ruínas flutuantes sob o Abismo do Eclipse',
  custom: 'Mesa do Mestre para reino autoral',
};

export function ScenarioArt({
  scenarioKey,
  className = '',
  width = 160,
  height = 90,
  alt,
  cover = false,
  eager = false,
}: ScenarioArtProps) {
  const src = SCENARIO_BACKGROUNDS[scenarioKey] || SCENARIO_BACKGROUNDS.general;
  return (
    <img
      src={src}
      alt={alt || SCENARIO_ALT[scenarioKey] || 'Cenário de campanha'}
      width={cover ? undefined : width}
      height={cover ? undefined : height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`${cover ? 'h-full w-full' : ''} rounded-sm border border-[#9d7734]/60 object-cover shadow-inner ${className}`}
    />
  );
}
