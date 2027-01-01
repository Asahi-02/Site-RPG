import type { CharacterAppearance } from '../../types/expansion';

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  raceVisual: 'humano',
  bodyType: 'equilibrado',
  expression: 'determinado',
  skinTone: '#d9b08c',
  hairStyle: 1,
  hairColor: '#3b2416',
  beardStyle: 'none',
  facialDetail: 'none',
  primaryColor: '#4e3322',
  secondaryColor: '#cfa246',
  cloakColor: '#6d1f1b',
  hideHelmet: false,
  backdrop: 'fortaleza',
  frameKey: 'bronze',
  viewMode: 'bust',
};

export const SKIN_TONES = [
  '#f4dcc6',
  '#e7c1a0',
  '#d9b08c',
  '#c48f65',
  '#9c6b43',
  '#6e4529',
  '#d6dfd9', // elfo pálido
  '#9aa0a6', // cinzento
  '#7c9473', // esverdeado meio-orc
  '#8c3c3c', // tiefling rubi
];

export const HAIR_COLORS = [
  '#1f1612',
  '#3b2416',
  '#6a3d20',
  '#a5632a',
  '#d9a94f',
  '#efe1b8',
  '#8f261e',
  '#5d234a',
  '#264b5c',
  '#2c523c',
  '#9ca3af',
  '#f8fafc',
];

export const HAIR_STYLE_NAMES = [
  'Raspado',
  'Longo Solto',
  'Trançado',
  'Rabo de Cavalo',
  'Ondulado',
  'Moicano Medieval',
  'Franja Lateral',
  'Nobre Real',
  'Despenteado',
  'Coque Alto',
  'Cachos Densos',
  'Corte de Escudeiro',
  'Meia-Trança Élfica',
  'Curto Espetado',
  'Místico Caído',
  'Coroa de Tranças',
];

interface EquippedVisuals {
  head?: string | null;
  armor?: string | null;
  melee?: string | null;
  ranged?: string | null;
  offhand?: string | null;
}

interface CharacterAvatarRendererProps {
  appearance: CharacterAppearance;
  equipped?: EquippedVisuals;
  hpRatio?: number;
  blessed?: boolean;
  stealth?: boolean;
  size?: number;
  viewModeOverride?: 'bust' | 'full';
  className?: string;
}

const FRAME_COLORS: Record<CharacterAppearance['frameKey'], string> = {
  bronze: '#8c6239',
  prata: '#cbd5e1',
  ouro_draconico: '#f2c96b',
  runas_elficas: '#6ee7b7',
};

export function CharacterAvatarRenderer({
  appearance,
  equipped = {},
  hpRatio = 1,
  blessed = false,
  stealth = false,
  size = 180,
  viewModeOverride,
  className = '',
}: CharacterAvatarRendererProps) {
  const mode = viewModeOverride || appearance.viewMode;
  const viewBox = mode === 'full' ? '0 0 140 220' : '0 0 140 140';
  const bodyScaleX =
    appearance.bodyType === 'robusto' ? 1.14 : appearance.bodyType === 'esguio' ? 0.9 : 1;

  const hasHelmet = Boolean(equipped.head) && !appearance.hideHelmet;
  const isHood = Boolean(equipped.head && /capuz|chap[eé]u/i.test(equipped.head));
  const hasShield = Boolean(equipped.offhand && /escudo|broquel/i.test(equipped.offhand));
  const hasStaff = Boolean(equipped.melee && /cajado|bast[aã]o|varinha|foco/i.test(equipped.melee));
  const hasSword = Boolean(equipped.melee && !hasStaff);
  const hasBow = Boolean(equipped.ranged);
  const isWounded = hpRatio < 0.4;

  const frameColor = FRAME_COLORS[appearance.frameKey] || FRAME_COLORS.bronze;

  return (
    <div
      style={{
        width: size,
        height: mode === 'full' ? Math.round(size * 1.45) : size,
        borderColor: frameColor,
      }}
      className={`relative shrink-0 overflow-hidden rounded-lg border-2 shadow-lg transition-all ${
        blessed ? 'ring-2 ring-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.55)]' : ''
      } ${stealth ? 'opacity-70 grayscale-[35%]' : ''} ${className}`}
    >
      <svg viewBox={viewBox} className="h-full w-full" role="img" aria-label="Retrato do Personagem">
        {/* Fundo */}
        <defs>
          <linearGradient id={`bg-${appearance.backdrop}`} x1="0" y1="0" x2="0" y2="1">
            {appearance.backdrop === 'bosque' && (
              <>
                <stop offset="0%" stopColor="#1b3b2b" />
                <stop offset="100%" stopColor="#0d1e15" />
              </>
            )}
            {appearance.backdrop === 'fortaleza' && (
              <>
                <stop offset="0%" stopColor="#353d47" />
                <stop offset="100%" stopColor="#161a20" />
              </>
            )}
            {appearance.backdrop === 'taverna' && (
              <>
                <stop offset="0%" stopColor="#5c361c" />
                <stop offset="100%" stopColor="#231209" />
              </>
            )}
            {appearance.backdrop === 'noite_estrelada' && (
              <>
                <stop offset="0%" stopColor="#1d1b42" />
                <stop offset="100%" stopColor="#090914" />
              </>
            )}
            {appearance.backdrop === 'caverna_brasas' && (
              <>
                <stop offset="0%" stopColor="#4c1914" />
                <stop offset="100%" stopColor="#160706" />
              </>
            )}
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="140" height={mode === 'full' ? 220 : 140} fill={`url(#bg-${appearance.backdrop})`} />

        {/* Detalhes de fundo */}
        {appearance.backdrop === 'noite_estrelada' && (
          <g fill="#fde68a" opacity="0.7">
            <circle cx="24" cy="22" r="1.5" />
            <circle cx="112" cy="30" r="1.2" />
            <circle cx="42" cy="18" r="1" />
            <circle cx="96" cy="16" r="1.8" />
          </g>
        )}
        {appearance.backdrop === 'caverna_brasas' && (
          <g fill="#fb923c" opacity="0.5">
            <circle cx="22" cy="112" r="2" />
            <circle cx="118" cy="84" r="1.6" />
            <circle cx="30" cy="40" r="1.3" />
          </g>
        )}

        {/* Capa / Manto atrás */}
        <path
          d={
            mode === 'full'
              ? 'M42 84 L20 198 Q70 212 120 198 L98 84 Z'
              : 'M38 84 L18 140 L122 140 L102 84 Z'
          }
          fill={appearance.cloakColor}
          stroke={appearance.secondaryColor}
          strokeWidth="1.4"
        />

        {/* Arco nas costas (paper-doll) */}
        {hasBow && (
          <path
            d="M28 48 Q10 92 34 134"
            fill="none"
            stroke="#b57c42"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}

        {/* Corpo / Armadura */}
        <g transform={`translate(70,0) scale(${bodyScaleX},1) translate(-70,0)`}>
          {mode === 'full' && (
            <>
              {/* Pernas e Botas */}
              <rect x="52" y="148" width="14" height="44" rx="4" fill="#2c2119" stroke="#111" />
              <rect x="74" y="148" width="14" height="44" rx="4" fill="#2c2119" stroke="#111" />
              <rect x="50" y="182" width="18" height="22" rx="4" fill={appearance.primaryColor} stroke={appearance.secondaryColor} strokeWidth="1.2" />
              <rect x="72" y="182" width="18" height="22" rx="4" fill={appearance.primaryColor} stroke={appearance.secondaryColor} strokeWidth="1.2" />
            </>
          )}
          {/* Torso */}
          <path
            d="M42 90 Q70 80 98 90 L106 148 L34 148 Z"
            fill={equipped.armor && /malha|placas/i.test(equipped.armor) ? '#737d88' : appearance.primaryColor}
            stroke={appearance.secondaryColor}
            strokeWidth="2"
          />
          {/* Ombreiras */}
          <ellipse cx="42" cy="96" rx="14" ry="9" fill={appearance.secondaryColor} opacity="0.88" />
          <ellipse cx="98" cy="96" rx="14" ry="9" fill={appearance.secondaryColor} opacity="0.88" />
          {/* Cinto */}
          <rect x="44" y="124" width="52" height="8" rx="2" fill="#26170e" stroke={appearance.secondaryColor} strokeWidth="1.2" />
          <rect x="65" y="122" width="10" height="12" rx="1" fill="#e3b34c" />
        </g>

        {/* Cajado Arcano na mão direita (para Magos/Feiticeiros/Druidas) */}
        {hasStaff && (
          <g transform="translate(106, 95) rotate(10)">
            <rect x="0" y="-48" width="5" height="58" rx="2" fill="#5c3a1f" stroke="#2d1a0c" />
            <circle cx="2.5" cy="-50" r="5" fill="#7ee6ff" stroke="#e3b34c" strokeWidth="1.5" />
          </g>
        )}

        {/* Espada na mão direita */}
        {hasSword && (
          <g transform="translate(106, 95) rotate(14)">
            <rect x="0" y="-44" width="6" height="46" rx="2" fill="#cbd5e1" stroke="#64748b" />
            <rect x="-7" y="0" width="20" height="4" rx="1" fill="#e3b34c" />
            <rect x="1" y="4" width="4" height="16" rx="1" fill="#5c3a21" />
          </g>
        )}

        {/* Escudo na mão esquerda */}
        {hasShield && (
          <path
            d="M28 106 L52 112 V132 C52 146 40 156 28 160 C16 156 4 146 4 132 V112 Z"
            transform="translate(12,-4)"
            fill="#6c4223"
            stroke="#e3b34c"
            strokeWidth="2"
          />
        )}

        {/* Pescoço */}
        <rect x="62" y="76" width="16" height="18" rx="4" fill={appearance.skinTone} />

        {/* Cabelo de fundo */}
        {appearance.hairStyle >= 1 && appearance.hairStyle <= 4 && (
          <path
            d="M44 50 Q70 22 96 50 L102 96 Q70 104 38 96 Z"
            fill={appearance.hairColor}
          />
        )}

        {/* Orelhas (pontudas p/ Elfo) */}
        {appearance.raceVisual === 'elfo' ? (
          <>
            <polygon points="46,56 32,48 46,66" fill={appearance.skinTone} stroke="#00000030" />
            <polygon points="94,56 108,48 94,66" fill={appearance.skinTone} stroke="#00000030" />
          </>
        ) : (
          <>
            <circle cx="46" cy="60" r="5" fill={appearance.skinTone} />
            <circle cx="94" cy="60" r="5" fill={appearance.skinTone} />
          </>
        )}

        {/* Chifres p/ Draconato/Tiefling */}
        {(appearance.raceVisual === 'draconato' || appearance.raceVisual === 'tiefling') && (
          <>
            <path d="M52 38 Q42 18 32 22 Q44 26 48 42 Z" fill={appearance.raceVisual === 'tiefling' ? '#3a1a1a' : '#d8c49e'} stroke="#00000040" />
            <path d="M88 38 Q98 18 108 22 Q96 26 92 42 Z" fill={appearance.raceVisual === 'tiefling' ? '#3a1a1a' : '#d8c49e'} stroke="#00000040" />
          </>
        )}

        {/* Rosto */}
        <ellipse cx="70" cy="58" rx="24" ry="27" fill={appearance.skinTone} stroke="#00000025" />

        {/* Olhos */}
        {appearance.facialDetail === 'tapa_olho' ? (
          <>
            <path d="M54 52 L88 64" stroke="#1f1612" strokeWidth="2.5" />
            <ellipse cx="60" cy="56" rx="5" ry="4" fill="#1b1412" />
            <circle cx="80" cy="56" r="2.6" fill="#1f1612" />
          </>
        ) : (
          <>
            <circle
              cx="60"
              cy="56"
              r="2.8"
              fill={appearance.facialDetail === 'olhos_arcanos' ? '#38bdf8' : '#1f1612'}
            />
            <circle
              cx="80"
              cy="56"
              r="2.8"
              fill={appearance.facialDetail === 'olhos_arcanos' ? '#38bdf8' : '#1f1612'}
            />
          </>
        )}

        {/* Sobrancelhas / Expressão */}
        <g stroke="#2a1b12" strokeWidth="2.2" strokeLinecap="round" fill="none">
          {appearance.expression === 'feroz' || appearance.expression === 'sombrio' ? (
            <>
              <path d="M53 49 L65 52" />
              <path d="M87 49 L75 52" />
            </>
          ) : (
            <>
              <path d="M54 50 Q60 47 65 50" />
              <path d="M75 50 Q80 47 86 50" />
            </>
          )}
          {/* Boca */}
          {appearance.expression === 'ladino' && <path d="M63 72 Q72 76 79 69" />}
          {appearance.expression === 'sereno' && <path d="M63 71 Q70 75 77 71" />}
          {appearance.expression === 'determinado' && <path d="M63 72 L77 72" />}
          {appearance.expression === 'sombrio' && <path d="M63 74 Q70 71 77 74" />}
          {appearance.expression === 'feroz' && <path d="M62 72 Q70 67 78 72" />}
        </g>

        {/* Presas Meio-Orc */}
        {appearance.raceVisual === 'meio-orc' && (
          <>
            <polygon points="64,73 66,68 68,73" fill="#fffdf5" />
            <polygon points="72,73 74,68 76,73" fill="#fffdf5" />
          </>
        )}

        {/* Detalhes faciais */}
        {appearance.facialDetail === 'cicatriz' && (
          <path d="M78 44 L83 68" stroke="#9b2c2c" strokeWidth="2" strokeLinecap="round" />
        )}
        {appearance.facialDetail === 'tatuagem_runica' && (
          <path d="M54 64 L57 70 L53 74" stroke="#38bdf8" strokeWidth="1.6" fill="none" />
        )}
        {appearance.facialDetail === 'pintura_guerra' && (
          <path d="M50 61 H64 M76 61 H90" stroke="#b91c1c" strokeWidth="2.5" opacity="0.7" />
        )}
        {appearance.facialDetail === 'sardas' && (
          <g fill="#7c4a2e" opacity="0.55">
            <circle cx="56" cy="63" r="1" />
            <circle cx="60" cy="65" r="1" />
            <circle cx="80" cy="65" r="1" />
            <circle cx="84" cy="63" r="1" />
          </g>
        )}

        {/* Barbas */}
        {appearance.beardStyle === 'trancada' && (
          <path d="M50 66 Q70 106 90 66 L84 88 L70 96 L56 88 Z" fill={appearance.hairColor} />
        )}
        {appearance.beardStyle === 'cerrada' && (
          <path d="M50 66 Q70 94 90 66 L86 78 Q70 86 54 78 Z" fill={appearance.hairColor} />
        )}
        {appearance.beardStyle === 'cavanhaque' && (
          <path d="M62 74 Q70 90 78 74 Z" fill={appearance.hairColor} />
        )}
        {appearance.beardStyle === 'bigode' && (
          <path d="M58 68 Q70 62 82 68 Q70 72 58 68 Z" fill={appearance.hairColor} />
        )}

        {/* Cabelo frontal (16 variações via hairStyle) */}
        {!hasHelmet && appearance.hairStyle > 0 && (
          <path
            d={
              appearance.hairStyle % 3 === 0
                ? 'M45 50 Q52 24 70 22 Q92 24 96 50 Q80 34 70 38 Q56 34 45 50 Z'
                : appearance.hairStyle % 3 === 1
                  ? 'M44 52 Q46 22 70 24 Q94 22 96 52 Q86 38 70 36 Q54 38 44 52 Z'
                  : 'M46 48 Q70 14 94 48 L88 38 Q70 32 52 38 Z'
            }
            fill={appearance.hairColor}
          />
        )}

        {/* Elmo ou Capuz (paper-doll reativo) */}
        {hasHelmet &&
          (isHood ? (
            <path
              d="M36 66 Q38 18 70 16 Q102 18 104 66 L96 54 Q70 26 44 54 Z"
              fill={appearance.cloakColor}
              stroke={appearance.secondaryColor}
              strokeWidth="1.6"
            />
          ) : (
            <g>
              <path
                d="M42 52 Q44 20 70 18 Q96 20 98 52 Z"
                fill="#7d8792"
                stroke="#e3b34c"
                strokeWidth="1.6"
              />
              <rect x="68" y="22" width="4" height="36" fill="#e3b34c" />
            </g>
          ))}

        {/* Escoriações quando ferido (<40% PV) */}
        {isWounded && (
          <g stroke="#b91c1c" strokeWidth="1.8" opacity="0.75">
            <path d="M54 62 L60 66" />
            <path d="M76 70 L82 67" />
          </g>
        )}

        {/* Moldura Runas Élficas / Ouro */}
        {appearance.frameKey === 'runas_elficas' && (
          <rect
            x="3"
            y="3"
            width="134"
            height={mode === 'full' ? 214 : 134}
            fill="none"
            stroke="#6ee7b7"
            strokeWidth="1.5"
            strokeDasharray="6 4"
            opacity="0.7"
          />
        )}
      </svg>
    </div>
  );
}
