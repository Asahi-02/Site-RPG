import { useState } from 'react';
import { getClassTreeForPreset } from '../data/classTrees';
import type { TalentNode } from '../types/expansion';

interface ClassTreePanelProps {
  presetId?: string;
  heroLevel: number;
  talentPoints: number;
  unlockedTalents: string[];
  currentResource: number;
  maxResource: number;
  gold: number;
  previewOnly?: boolean;
  onUnlockTalent?: (node: TalentNode) => void;
  onRespec?: () => void;
}

export function ClassTreePanel({
  presetId,
  heroLevel,
  talentPoints,
  unlockedTalents,
  currentResource,
  maxResource,
  gold,
  previewOnly = false,
  onUnlockTalent,
  onRespec,
}: ClassTreePanelProps) {
  const tree = getClassTreeForPreset(presetId);
  const [selectedId, setSelectedId] = useState<string>(tree.nodes[0]?.id || '');

  const selectedNode = tree.nodes.find((n) => n.id === selectedId) || tree.nodes[0];

  const isNodeAvailable = (node: TalentNode) => {
    if (unlockedTalents.includes(node.id)) return false;
    if (heroLevel < node.levelReq) return false;
    if (talentPoints < node.costPoints) return false;
    if (node.requires && !node.requires.every((r) => unlockedTalents.includes(r))) return false;
    return true;
  };

  const branches: Array<{ key: TalentNode['branch']; title: string; subtitle: string }> = [
    { key: 'base', title: 'Ramo Base', subtitle: `Recurso: ${tree.resourceType}` },
    { key: 'sub1', title: tree.subclasses[0].name, subtitle: tree.subclasses[0].desc },
    { key: 'sub2', title: tree.subclasses[1].name, subtitle: tree.subclasses[1].desc },
  ];

  const shapeClass = (shape: TalentNode['shape']) => {
    if (shape === 'ultimate') return 'rotate-45 rounded-sm';
    if (shape === 'active') return 'rounded-lg';
    return 'rounded-full';
  };

  return (
    <section className="ornate-frame flex flex-col gap-4 rounded-lg bg-[var(--bg-scroll)] p-4">
      {/* Breadcrumb & Recurso */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-faint)] pb-2.5">
        <div>
          <span className="font-heading text-[10px] tracking-wider uppercase text-[var(--text-faint)]">
            Árvore de Classe / {tree.className}
          </span>
          <h3 className="font-heading text-base font-bold text-[var(--border-brass-bright)]">
            Class Tree — {tree.className}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-heading rounded border border-[var(--sem-arcane)]/70 bg-indigo-950/60 px-2.5 py-1 text-indigo-200">
            {tree.resourceType}: {currentResource}/{maxResource}
          </span>
          {!previewOnly && (
            <span className="font-heading rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-2.5 py-1 font-bold text-[var(--border-brass-bright)]">
              Pontos: {talentPoints}
            </span>
          )}
          {!previewOnly && onRespec && (
            <button
              type="button"
              disabled={gold < 25 || unlockedTalents.length === 0}
              onClick={onRespec}
              title="Redistribuir pontos por 25 PO"
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] uppercase text-[var(--text-sub)] disabled:opacity-40"
            >
              Respec (25 PO)
            </button>
          )}
        </div>
      </div>

      {/* Legenda de Formatos */}
      <div className="flex flex-wrap gap-3 text-[10px] text-[var(--text-faint)]">
        <span>● Círculo: Passiva</span>
        <span>■ Hexágono/Card: Ativa</span>
        <span>◆ Diamante: Ultimate (Nv. 8–10)</span>
        <span className="text-amber-300">★ Recomendado</span>
      </div>

      {/* Colunas dos Ramos */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {branches.map((br) => {
          const nodes = tree.nodes.filter((n) => n.branch === br.key);
          return (
            <div
              key={br.key}
              className="flex flex-col gap-2.5 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3"
            >
              <div>
                <strong className="font-heading block text-xs text-[var(--border-brass-bright)]">
                  {br.title}
                </strong>
                <span className="block text-[10.5px] italic text-[var(--text-faint)]">
                  {br.subtitle}
                </span>
              </div>
              <div className="flex flex-col items-center gap-3 pt-1">
                {nodes.map((node, idx) => {
                  const unlocked = unlockedTalents.includes(node.id);
                  const available = !previewOnly && isNodeAvailable(node);
                  const isSel = selectedNode?.id === node.id;
                  return (
                    <div key={node.id} className="flex w-full flex-col items-center gap-1.5">
                      {idx > 0 && (
                        <span
                          className={`h-4 w-0.5 ${
                            unlocked ? 'bg-amber-300 shadow-[0_0_8px_#fcd34d]' : 'bg-[var(--border-faint)]'
                          }`}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedId(node.id)}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition ${
                          unlocked
                            ? 'border-amber-300 bg-amber-950/35 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                            : available
                              ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] animate-pulse'
                              : 'border-[var(--border-faint)] bg-[var(--bg-scroll)]/50 opacity-75'
                        } ${isSel ? 'ring-2 ring-amber-300/80' : ''}`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center border text-[10px] font-bold ${shapeClass(node.shape)} ${
                            unlocked
                              ? 'border-amber-200 bg-amber-500 text-black'
                              : available
                                ? 'border-amber-300 bg-amber-900/60 text-amber-200'
                                : 'border-stone-600 bg-stone-800 text-stone-400'
                          }`}
                        >
                          <span className={node.shape === 'ultimate' ? '-rotate-45' : ''}>
                            Nv{node.levelReq}
                          </span>
                        </span>
                        <div className="min-w-0 flex-1">
                          <strong className="font-heading block truncate text-[11px] text-[var(--text-ink)]">
                            {node.recommended ? '★ ' : ''}
                            {node.name}
                          </strong>
                          <span className="block truncate text-[10px] text-[var(--text-faint)]">
                            {node.resourceCost > 0 ? `${node.resourceCost} ${tree.resourceType}` : 'Passiva'}
                            {node.synergyTag ? ` • ${node.synergyTag}` : ''}
                          </span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Inspetor do Nó Selecionado (inclui futuro da classe desde Nv 1!) */}
      {selectedNode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] p-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="font-heading text-sm text-[var(--border-brass-bright)]">
                {selectedNode.name}
              </strong>
              <span className="font-heading rounded bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] uppercase text-[var(--text-sub)]">
                {selectedNode.shape === 'ultimate'
                  ? 'Ultimate'
                  : selectedNode.shape === 'active'
                    ? 'Ativa'
                    : 'Passiva'}{' '}
                • Nv.{selectedNode.levelReq}
              </span>
              {selectedNode.damageDice && (
                <span className="rounded bg-rose-950/60 px-2 py-0.5 text-[10px] text-rose-200">
                  Dano: 1{selectedNode.damageDice} ({selectedNode.element || 'físico'})
                </span>
              )}
              {selectedNode.synergyTag && (
                <span className="rounded bg-emerald-950/60 px-2 py-0.5 text-[10px] text-emerald-200">
                  Sinergia: {selectedNode.synergyTag}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--text-sub)]">{selectedNode.description}</p>
          </div>
          {!previewOnly && onUnlockTalent && (
            <button
              type="button"
              disabled={!isNodeAvailable(selectedNode)}
              onClick={() => onUnlockTalent(selectedNode)}
              className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {unlockedTalents.includes(selectedNode.id)
                ? '✓ Desbloqueado'
                : `Desbloquear (${selectedNode.costPoints} pt)`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
