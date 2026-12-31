import type { CampaignState } from '../../types/rpg';
import { Modal } from '../ui/Modal';

interface RunRecapModalProps {
  open: boolean;
  campaign: CampaignState;
  unlockedSkinLabel?: string | null;
  onContinueVeteran: () => void;
  onBackHome: () => void;
  onClose: () => void;
}

export function RunRecapModal({
  open,
  campaign,
  unlockedSkinLabel,
  onContinueVeteran,
  onBackHome,
  onClose,
}: RunRecapModalProps) {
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
    <Modal open={open} onClose={onClose} title="🏆 Crônica Concluída — Pôster da Jornada" maxWidthClass="max-w-lg">
      <div className="flex flex-col items-center gap-3 p-6 text-center">
        <span className="font-heading text-xs tracking-[0.2em] uppercase text-emerald-300">
          ❖ Vitória Lendária ❖
        </span>
        <h3 className="font-display text-2xl text-[var(--border-brass-bright)]">
          {campaign.hero.name} — {campaign.title}
        </h3>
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
            🎲 Nova Skin Desbloqueada: <strong>{unlockedSkinLabel}</strong>
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={downloadPosterPng}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs uppercase text-[var(--text-ink)]"
          >
            Exportar Pôster PNG
          </button>
          <button
            type="button"
            onClick={onContinueVeteran}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)]"
          >
            Levar Veterano (NG+) →
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-3.5 py-2 text-xs uppercase text-[var(--text-sub)]"
          >
            Salão Inicial
          </button>
        </div>
      </div>
    </Modal>
  );
}
