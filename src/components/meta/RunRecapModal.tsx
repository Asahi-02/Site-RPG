import type { CampaignState, ScenarioKey } from '../../types/rpg';
import { Modal } from '../ui/Modal';

const NEXT_ACT_BRIDGE: Partial<Record<ScenarioKey, { nextKey: ScenarioKey; title: string; clue: string }>> = {
  general: {
    nextKey: 'tavern',
    title: 'Ato II — Taverna da Névoa Rubra',
    clue: 'O despacho selado em sangue cita um informante oculto na Taverna da Névoa Rubra.',
  },
  tavern: {
    nextKey: 'port',
    title: 'Ato III — Porto dos Corsários',
    clue: 'Um bilhete queimado revela que a carga clandestina partiu para o Porto dos Corsários.',
  },
  port: {
    nextKey: 'citadel',
    title: 'Ato IV — A Cidadela Sem Estrelas',
    clue: 'A carta náutica aponta para os penhascos da Cidadela Sem Estrelas.',
  },
  citadel: {
    nextKey: 'catacombs',
    title: 'Ato V — Catacumbas do Rei Sem Coroa',
    clue: 'O Astrolábio ecoa runas funerárias ligadas às Catacumbas do Rei Sem Coroa.',
  },
  catacombs: {
    nextKey: 'dragon',
    title: 'Ato VI — O Tesouro de Ignis',
    clue: 'Nas cinzas do Rei jaz a chave do covil de Ignis no Monte Brasa.',
  },
  dragon: {
    nextKey: 'eclipse',
    title: 'Endgame — Abismo do Eclipse',
    clue: 'O Cálice Solar abre a fenda astral para o Abismo do Eclipse.',
  },
};

interface RunRecapModalProps {
  open: boolean;
  campaign: CampaignState;
  unlockedSkinLabel?: string | null;
  onContinueVeteran: () => void;
  onStartNextAct?: (nextKey: ScenarioKey) => void;
  onBackHome: () => void;
  onClose: () => void;
}

export function RunRecapModal({
  open,
  campaign,
  unlockedSkinLabel,
  onContinueVeteran,
  onStartNextAct,
  onBackHome,
  onClose,
}: RunRecapModalProps) {
  const bridge = NEXT_ACT_BRIDGE[campaign.scenarioKey];
  const rep = campaign.reputation || { honra: 50, astucia: 50, compaixao: 50, temor: 20 };
  const flags = campaign.consequenceFlags || [];
  const hasParley = flags.some((f) => f.startsWith('parley_') || f.startsWith('subornou_'));
  const endingKind =
    rep.temor >= 60 ? 'Sombrio / Brutal' : rep.honra >= 60 || hasParley ? 'Heroico / Diplomático' : 'Sobrevivente';
  const endingNarrative =
    endingKind === 'Sombrio / Brutal'
      ? `Seu nome ressoa com receio pelas estradas de ${campaign.title}. As facções respeitam seu aço, mas observam cada passo à distância.`
      : endingKind === 'Heroico / Diplomático'
        ? `${hasParley ? 'Sua palavra venceu onde o aço sangraria.' : 'Sua coragem devolveu a paz.'} O povo de ${campaign.title} celebra seu feito.`
        : `Você sobreviveu aos horrores de ${campaign.title} — cicatrizes e segredos não resolvidos seguirão no próximo ato.`;
  const downloadPosterPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#1b120b';
    ctx.fillRect(0, 0, 640, 420);
    ctx.strokeStyle = '#cfa246';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 612, 392);
    ctx.fillStyle = '#f2c96b';
    ctx.font = 'bold 28px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('RESUMO DA JORNADA', 320, 74);
    ctx.fillStyle = '#f3e6ca';
    ctx.font = 'bold 22px Georgia';
    ctx.fillText(`${campaign.hero.name} — Nv. ${campaign.hero.level}`, 320, 125);
    ctx.font = '18px Georgia';
    ctx.fillStyle = '#ccb793';
    ctx.fillText(campaign.title, 320, 162);
    ctx.fillText(
      `Turnos: ${campaign.turnCount}  |  Inimigos: ${campaign.enemiesDefeated || 0}  |  Ouro: ${campaign.hero.currency.gold} PO`,
      320,
      225,
    );
    if (unlockedSkinLabel) {
      ctx.fillStyle = '#7be8ad';
      ctx.fillText(`Skin Desbloqueada: ${unlockedSkinLabel}`, 320, 275);
    }
    ctx.fillStyle = '#cfa246';
    ctx.font = '14px Georgia';
    ctx.fillText('CRÔNICAS D20', 320, 360);

    const a = document.createElement('a');
    a.download = `resumo-${campaign.hero.name.toLowerCase().replace(/\s+/g, '-')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  return (
    <Modal open={open} onClose={onClose} title="Crônica Concluída — Pôster da Jornada" maxWidthClass="max-w-lg">
      <div className="flex flex-col items-center gap-3 p-6 text-center">
        <span className="font-heading text-xs tracking-[0.2em] uppercase text-emerald-300">
          ❖ Final: {endingKind} ❖
        </span>
        <h3 className="font-display text-2xl text-[var(--border-brass-bright)]">
          {campaign.hero.name} — {campaign.title}
        </h3>
        <p className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2 text-xs italic text-[var(--text-sub)]">
          {endingNarrative}
        </p>
        {(campaign.decisionsLog || []).length > 0 && (
          <div className="w-full rounded border border-[var(--border-brass)]/55 bg-[var(--bg-inset)] p-2.5 text-left text-[11px]">
            <strong className="font-heading mb-1 block text-[10px] uppercase text-[var(--border-brass-bright)]">
              Pergaminho de Crônica Final
            </strong>
            <ul className="space-y-0.5 text-[var(--text-sub)]">
              {(campaign.decisionsLog || []).slice(-3).map((d) => (
                <li key={d.id}>• <strong>{d.title}:</strong> {d.choice}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid w-full grid-cols-3 gap-2 text-xs">
          <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2">
            <span className="block text-[10px] text-[var(--text-faint)]">Nível</span>
            <strong className="font-heading text-base text-amber-300">{campaign.hero.level}</strong>
          </div>
          <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2">
            <span className="block text-[10px] text-[var(--text-faint)]">Turnos</span>
            <strong className="font-heading text-base text-[var(--text-ink)]">{campaign.turnCount}</strong>
          </div>
          <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2">
            <span className="block text-[10px] text-[var(--text-faint)]">Ouro</span>
            <strong className="font-heading text-base text-amber-300">{campaign.hero.currency.gold} PO</strong>
          </div>
        </div>
        {unlockedSkinLabel && (
          <p className="rounded border border-emerald-500/50 bg-emerald-950/35 px-3 py-1.5 text-xs text-emerald-200">
            Nova Skin Desbloqueada: <strong>{unlockedSkinLabel}</strong>
          </p>
        )}
        {bridge && (
          <p className="rounded border border-[#cfa246]/55 bg-[#24160b] px-3 py-2 text-xs italic text-[#f3e6ca]">
            <strong className="font-heading not-italic text-[#f2c96b]">Gancho para o Próximo Ato:</strong>{' '}
            {bridge.clue}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={downloadPosterPng}
            className="font-heading min-h-[44px] cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs uppercase text-[var(--text-ink)] md:min-h-0"
          >
            Exportar Pôster PNG
          </button>
          {bridge && onStartNextAct ? (
            <button
              type="button"
              onClick={() => onStartNextAct(bridge.nextKey)}
              className="font-heading min-h-[44px] cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] md:min-h-0"
            >
              Seguir: {bridge.title} →
            </button>
          ) : (
            <button
              type="button"
              onClick={onContinueVeteran}
              className="font-heading min-h-[44px] cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] md:min-h-0"
            >
              Levar Veterano (NG+) →
            </button>
          )}
          <button
            type="button"
            onClick={onBackHome}
            className="font-heading min-h-[44px] cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-3.5 py-2 text-xs uppercase text-[var(--text-sub)] md:min-h-0"
          >
            Salão Inicial
          </button>
        </div>
      </div>
    </Modal>
  );
}
