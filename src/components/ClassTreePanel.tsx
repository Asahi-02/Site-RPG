import { useMemo, useRef, useState } from 'react';
import { playSoundCue } from '../engine/audio';
import {
  canAllocateNode,
  canDeallocateNode,
  computePassiveBuildSummary,
  computePointsSpent,
  flattenRanks,
  getEnrichedClassTree,
  getMissingRequirements,
  getPrerequisiteTrail,
  hydrateRanks,
  type EnrichedTalentNode,
} from '../engine/skillTreeDag';
import type { TalentNode } from '../types/expansion';

interface ClassTreePanelProps {
  presetId?: string;
  heroLevel: number;
  talentPoints: number;
  unlockedTalents: string[];
  talentRanks?: Record<string, number>;
  currentResource: number;
  maxResource: number;
  gold: number;
  heroName?: string;
  previewOnly?: boolean;
  onUnlockTalent?: (node: TalentNode) => void;
  onConfirmBuild?: (nextUnlocked: string[], nextRanks: Record<string, number>, pointsSpentDelta: number) => void;
  onRespec?: () => void;
}

const COL_W = 138;
const ROW_H = 98;
const PAD_X = 64;
const PAD_Y = 58;
const NODE_SZ = 58;

const TIER_LABELS: Array<{ tier: number; label: string; col: number }> = [
  { tier: 1, label: 'Tier 1 • Nv.1', col: 0 },
  { tier: 2, label: 'Tier 2 • Nv.3', col: 2 },
  { tier: 3, label: 'Tier 3 • Nv.5', col: 3 },
  { tier: 4, label: 'Tier 4 • Nv.8', col: 4 },
  { tier: 5, label: 'Ultimate • Nv.10', col: 5 },
];

function nodeCenter(node: EnrichedTalentNode) {
  return {
    cx: PAD_X + node.gridCol * COL_W + NODE_SZ / 2,
    cy: PAD_Y + node.gridRow * ROW_H + NODE_SZ / 2,
  };
}

function tierBorderClass(tier: number, unlocked: boolean, available: boolean) {
  if (tier === 5) {
    return unlocked
      ? 'border-amber-200 ring-2 ring-amber-400/90 shadow-[0_0_20px_rgba(251,191,36,0.65)]'
      : 'border-amber-500/80 ring-1 ring-amber-500/40';
  }
  if (tier >= 3) {
    return unlocked
      ? 'border-[#f4cb6b] shadow-[0_0_16px_rgba(244,203,107,0.45)]'
      : available
        ? 'border-[#cfa246] animate-pulse'
        : 'border-[#8f7438]';
  }
  if (tier === 2) {
    return unlocked
      ? 'border-slate-200 shadow-[0_0_12px_rgba(226,232,240,0.4)]'
      : available
        ? 'border-[#cfa246] animate-pulse'
        : 'border-slate-500';
  }
  return unlocked
    ? 'border-[#f2c96b] shadow-[0_0_14px_rgba(242,201,107,0.45)]'
    : available
      ? 'border-[#e6be5c] animate-pulse'
      : 'border-[#7c5c34]';
}

function glyphForNode(node: EnrichedTalentNode): string {
  if (node.weaponMastery) return '⚔';
  if (node.element === 'fogo') return '🔥';
  if (node.element === 'raio') return '⚡';
  if (node.element === 'gelo') return '❄';
  if (node.element === 'veneno') return '☠';
  if (node.element === 'sagrado') return '✦';
  if (node.element === 'sombrio') return '☽';
  if (node.shape === 'ultimate') return '★';
  if (node.shape === 'active') return '🏹';
  return '🛡';
}

export function ClassTreePanel({
  presetId,
  heroLevel,
  talentPoints,
  unlockedTalents,
  talentRanks,
  currentResource,
  maxResource,
  gold,
  heroName = 'Herói',
  previewOnly = false,
  onUnlockTalent,
  onConfirmBuild,
  onRespec,
}: ClassTreePanelProps) {
  const tree = useMemo(() => getEnrichedClassTree(presetId), [presetId]);
  const committedRanks = useMemo(
    () => hydrateRanks(unlockedTalents, talentRanks),
    [unlockedTalents, talentRanks],
  );
  const [draftRanks, setDraftRanks] = useState<Record<string, number> | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'passive' | 'available'>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(tree.nodes[0]?.id || '');
  const [justUnlockedFlash, setJustUnlockedFlash] = useState(false);
  const [dagError, setDagError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const activeRanks = draftRanks ?? committedRanks;
  const committedSpent = computePointsSpent(tree, committedRanks);
  const draftSpent = computePointsSpent(tree, activeRanks);
  const pendingDelta = draftSpent - committedSpent;
  const pointsRemaining = Math.max(0, talentPoints - pendingDelta);

  const hoveredNode = tree.nodes.find((n) => n.id === hoveredId) || null;
  const selectedNode = tree.nodes.find((n) => n.id === selectedId) || tree.nodes[0];
  const trail = useMemo(
    () => (hoveredId ? getPrerequisiteTrail(tree, hoveredId) : { nodeIds: new Set<string>(), edgeKeys: new Set<string>() }),
    [tree, hoveredId],
  );
  const buildSummary = useMemo(() => computePassiveBuildSummary(tree, activeRanks), [tree, activeRanks]);

  const canvasW = PAD_X * 2 + 5 * COL_W + NODE_SZ;
  const canvasH = PAD_Y * 2 + 4 * ROW_H + NODE_SZ + 28;

  const edges = useMemo(() => {
    const list: Array<{ key: string; from: EnrichedTalentNode; to: EnrichedTalentNode; unlocked: boolean }> = [];
    for (const node of tree.nodes) {
      if (!node.requires) continue;
      for (const reqId of node.requires) {
        const parent = tree.nodes.find((n) => n.id === reqId);
        if (!parent) continue;
        list.push({
          key: `${parent.id}->${node.id}`,
          from: parent,
          to: node,
          unlocked: (activeRanks[parent.id] || 0) > 0 && (activeRanks[node.id] || 0) > 0,
        });
      }
    }
    return list;
  }, [tree.nodes, activeRanks]);

  const handleAllocate = (node: EnrichedTalentNode) => {
    setSelectedId(node.id);
    setDagError(null);
    if (previewOnly) return;

    if (!canAllocateNode(tree, activeRanks, node.id, heroLevel, pointsRemaining)) {
      const missing = getMissingRequirements(tree, activeRanks, node.id, heroLevel);
      if (missing.length > 0) setDagError(missing[0]);
      else if (pointsRemaining <= 0) setDagError('Sem pontos restantes.');
      return;
    }

    const base = draftRanks ? { ...draftRanks } : { ...committedRanks };
    base[node.id] = (base[node.id] || 0) + 1;
    setDraftRanks(base);
  };

  const handleDeallocate = (node: EnrichedTalentNode) => {
    setDagError(null);
    if (previewOnly) return;
    const committedR = committedRanks[node.id] || 0;
    const curR = activeRanks[node.id] || 0;
    if (curR <= committedR) {
      setDagError('Use Respec para remover talentos já confirmados.');
      return;
    }
    const check = canDeallocateNode(tree, activeRanks, node.id);
    if (!check.ok) {
      setDagError(`Bloqueado por dependentes: ${(check.blockedBy || []).join(', ')}`);
      return;
    }
    const base = draftRanks ? { ...draftRanks } : { ...committedRanks };
    base[node.id] = Math.max(0, curR - 1);
    if (base[node.id] === 0) delete base[node.id];
    setDraftRanks(base);
  };

  const handleConfirm = () => {
    if (!draftRanks || pendingDelta <= 0) return;
    const nextUnlocked = flattenRanks(draftRanks);
    if (onConfirmBuild) {
      onConfirmBuild(nextUnlocked, draftRanks, pendingDelta);
    } else if (onUnlockTalent) {
      for (const node of tree.nodes) {
        if ((draftRanks[node.id] || 0) > (committedRanks[node.id] || 0)) {
          onUnlockTalent(node);
          break;
        }
      }
    }
    setDraftRanks(null);
    setJustUnlockedFlash(true);
    playSoundCue('fanfare');
    window.setTimeout(() => setJustUnlockedFlash(false), 900);
  };

  const handleUndo = () => {
    setDraftRanks(null);
    setDagError(null);
  };

  const matchesFilter = (node: EnrichedTalentNode) => {
    if (filter === 'all') return true;
    if (filter === 'active') return node.shape !== 'passive';
    if (filter === 'passive') return node.shape === 'passive';
    return canAllocateNode(tree, activeRanks, node.id, heroLevel, pointsRemaining);
  };

  return (
    <section
      className={`ornate-frame relative flex flex-col overflow-hidden rounded-lg bg-[#1b120b] text-[#f3e6ca] shadow-2xl ${
        justUnlockedFlash ? 'ring-2 ring-amber-300' : ''
      }`}
    >
      {/* Topo Ornamentado */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cfa246]/55 bg-gradient-to-r from-[#281b11] via-[#342316] to-[#281b11] px-4 py-2.5">
        <div>
          <span className="font-heading block text-[9.5px] tracking-[0.2em] uppercase text-[#cfa246]">
            Árvore de Habilidades / {tree.className}
          </span>
          <h3 className="font-display text-lg tracking-wide text-[#f2c96b]">
            RAMIFICAÇÕES DE CLASSE — {tree.className.toUpperCase()}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="font-heading rounded border border-indigo-400/60 bg-indigo-950/60 px-2 py-0.5 text-indigo-200">
            {tree.resourceType}: {currentResource}/{maxResource}
          </span>
          {!previewOnly && onRespec && (
            <button
              type="button"
              disabled={gold < 25 || committedSpent === 0}
              onClick={onRespec}
              className="font-heading cursor-pointer rounded border border-[#cfa246]/60 bg-[#140d08] px-2 py-0.5 uppercase text-[#ccb793] disabled:opacity-40"
            >
              Respec (25 PO)
            </button>
          )}
        </div>
      </div>

      {/* Filtros & Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cfa246]/25 bg-[#140d08]/90 px-3 py-1.5 text-[10px]">
        <div className="flex flex-wrap gap-1">
          {([
            { id: 'all', label: 'Todas' },
            { id: 'active', label: 'Ativas' },
            { id: 'passive', label: 'Passivas' },
            { id: 'available', label: 'Disponíveis Agora' },
          ] as const).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`font-heading cursor-pointer rounded border px-2 py-0.5 uppercase transition ${
                filter === f.id
                  ? 'border-[#f2c96b] bg-[#cfa246] font-bold text-[#190f05]'
                  : 'border-[#5a4326] bg-[#21160e] text-[#ccb793]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
            className="cursor-pointer rounded border border-[#5a4326] bg-[#21160e] px-2 py-0.5 text-[#f2c96b]"
            title="Reduzir zoom"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(0.92);
              setPan({ x: 0, y: 0 });
            }}
            className="cursor-pointer rounded border border-[#5a4326] bg-[#21160e] px-2 py-0.5 text-[#ccb793]"
            title="Centralizar árvore"
          >
            ⌖
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className="cursor-pointer rounded border border-[#5a4326] bg-[#21160e] px-2 py-0.5 text-[#f2c96b]"
            title="Aumentar zoom"
          >
            +
          </button>
        </div>
      </div>

      {/* Canvas Pan & Zoom */}
      <div
        className="relative h-[380px] w-full cursor-grab overflow-hidden active:cursor-grabbing sm:h-[440px]"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(207,162,70,0.14) 0%, #1b120b 62%, #110b07 100%)',
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          setPan({
            x: dragRef.current.px + (e.clientX - dragRef.current.x),
            y: dragRef.current.py + (e.clientY - dragRef.current.y),
          });
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
        onWheel={(e) => {
          setZoom((z) => Math.max(0.55, Math.min(1.4, Number((z - e.deltaY * 0.0008).toFixed(2)))));
        }}
      >
        {/* [14] Silhueta/Emblema Translúcido ao Fundo */}
        <svg
          aria-hidden="true"
          viewBox="0 0 260 260"
          className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 opacity-[0.09]"
        >
          <circle cx="130" cy="130" r="118" stroke="#cfa246" strokeWidth="2" strokeDasharray="8 6" fill="none" />
          <circle cx="130" cy="130" r="88" stroke="#cfa246" strokeWidth="1.5" fill="none" />
          <path d="M130 34L202 74V186L130 226L58 186V74L130 34Z" stroke="#cfa246" strokeWidth="2" fill="none" />
          <text x="130" y="142" textAnchor="middle" fill="#cfa246" fontSize="30" fontFamily="Georgia, serif">
            {heroName.slice(0, 1).toUpperCase()}
          </text>
        </svg>

        <div
          className="relative"
          style={{
            width: `${canvasW}px`,
            height: `${canvasH}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
          {/* Marcadores de Tier */}
          {TIER_LABELS.map((tl) => (
            <span
              key={tl.tier}
              style={{ left: `${PAD_X + tl.col * COL_W}px`, top: '14px' }}
              className="font-heading absolute rounded border border-[#cfa246]/30 bg-black/50 px-2 py-0.5 text-[9px] uppercase text-[#cfa246]/80"
            >
              {tl.label}
            </span>
          ))}

          {/* Placas de Ramo */}
          {tree.branchPlates.map((plate) => (
            <span
              key={plate.label}
              style={{
                left: `${PAD_X + plate.col * COL_W - 8}px`,
                top: `${PAD_Y + plate.row * ROW_H - 22}px`,
              }}
              className="font-heading pointer-events-none absolute z-10 rounded-sm border border-[#cfa246] bg-gradient-to-b from-[#3d2b1b] to-[#23170e] px-2 py-0.5 text-[8.5px] font-bold tracking-wider text-[#f2c96b] shadow"
            >
              {plate.label}
            </span>
          ))}

          {/* [01][03][11] Caminhos Ortogonais SVG */}
          <svg
            width={canvasW}
            height={canvasH}
            className="pointer-events-none absolute inset-0"
          >
            {edges.map((edge) => {
              const a = nodeCenter(edge.from);
              const b = nodeCenter(edge.to);
              const midX = (a.cx + b.cx) / 2;
              const d = `M ${a.cx} ${a.cy} H ${midX} V ${b.cy} H ${b.cx}`;
              const highlighted = trail.edgeKeys.has(edge.key);
              const stroke = highlighted
                ? '#fff1a8'
                : edge.unlocked
                  ? '#f2c96b'
                  : '#5a4a38';
              const strokeW = highlighted ? 5 : edge.unlocked ? 4 : 3;
              return (
                <g key={edge.key}>
                  {(edge.unlocked || highlighted) && (
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(242,201,107,0.35)"
                      strokeWidth={strokeW + 5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <path
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={strokeW}
                    strokeDasharray={edge.unlocked || highlighted ? undefined : '6 4'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
          </svg>

          {/* Nós da Árvore */}
          {tree.nodes.map((node) => {
            const rank = activeRanks[node.id] || 0;
            const unlocked = rank > 0;
            const available = !previewOnly && canAllocateNode(tree, activeRanks, node.id, heroLevel, pointsRemaining);
            const locked = !unlocked && !available;
            const inTrail = trail.nodeIds.has(node.id);
            const faded = !matchesFilter(node);
            const x = PAD_X + node.gridCol * COL_W;
            const y = PAD_Y + node.gridRow * ROW_H;

            return (
              <div
                key={node.id}
                style={{ left: `${x}px`, top: `${y}px`, width: `${NODE_SZ}px` }}
                className={`absolute flex flex-col items-center transition-opacity ${faded ? 'opacity-25' : 'opacity-100'}`}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <button
                  type="button"
                  aria-label={`${node.name} ${rank}/${node.maxRank}`}
                  onClick={() => handleAllocate(node)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    handleDeallocate(node);
                  }}
                  className={`relative flex h-[58px] w-[58px] cursor-pointer items-center justify-center rounded-md border-2 bg-gradient-to-b transition-transform hover:scale-105 ${
                    unlocked
                      ? 'from-[#4b3519] to-[#23170b]'
                      : available
                        ? 'from-[#3a2815] to-[#1a1109]'
                        : 'from-[#221d1a] to-[#13100e]'
                  } ${tierBorderClass(node.tier, unlocked, available)} ${
                    inTrail ? 'ring-2 ring-[#fff1a8]' : ''
                  } ${selectedId === node.id ? 'scale-105' : ''}`}
                >
                  <span className={`text-2xl ${locked ? 'opacity-45 grayscale' : ''}`}>
                    {glyphForNode(node)}
                  </span>

                  {/* [02] Correntes Metálicas e Cadeado Dourado em Nós Bloqueados */}
                  {locked && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 60 60"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <line x1="2" y1="6" x2="58" y2="54" stroke="#7f8791" strokeWidth="4" strokeDasharray="6 3" />
                      <line x1="58" y1="6" x2="2" y2="54" stroke="#7f8791" strokeWidth="4" strokeDasharray="6 3" />
                      <rect x="21" y="26" width="18" height="15" rx="2.5" fill="#cfa246" stroke="#3b260c" strokeWidth="1.5" />
                      <path d="M24 26v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#9ea6b0" strokeWidth="2.5" />
                      <circle cx="30" cy="33" r="2" fill="#2b1b0a" />
                    </svg>
                  )}

                  {node.recommended && !unlocked && (
                    <span className="absolute -top-1.5 -right-1.5 rounded-full bg-amber-400 px-1 text-[8px] font-bold text-black">
                      ★
                    </span>
                  )}
                </button>

                {/* [04] Selo Numérico de Rank na Base */}
                <span
                  className={`font-heading -mt-2 z-10 rounded border px-1.5 py-px text-[9px] font-bold ${
                    unlocked
                      ? 'border-[#f2c96b] bg-[#362411] text-[#f2c96b]'
                      : 'border-[#5a4a38] bg-[#16120e] text-[#9b8d79]'
                  }`}
                >
                  {rank}/{node.maxRank}
                </span>
              </div>
            );
          })}
        </div>

        {/* [09] Tooltip Rico Flutuante */}
        {hoveredNode && (
          <div className="pointer-events-none absolute top-3 right-3 z-20 w-64 rounded-md border border-[#cfa246] bg-[#1a120b]/95 p-3 text-xs shadow-2xl">
            <strong className="font-heading block text-sm text-[#f2c96b]">
              {hoveredNode.name} ({activeRanks[hoveredNode.id] || 0}/{hoveredNode.maxRank})
            </strong>
            <span className="block text-[10px] uppercase text-[#cfa246]/80">
              {hoveredNode.nodeType} • Tier {hoveredNode.tier} • Nv.{hoveredNode.levelReq}
              {hoveredNode.resourceCost > 0 ? ` • ${hoveredNode.resourceCost} ${tree.resourceType}` : ''}
              {hoveredNode.range ? ` • Alcance ${hoveredNode.range}` : ''}
            </span>
            <p className="mt-1.5 text-[11px] text-[#f3e6ca]">{hoveredNode.description}</p>
            {getMissingRequirements(tree, activeRanks, hoveredNode.id, heroLevel).map((m) => (
              <span key={m} className="mt-1 block text-[10px] text-rose-300">
                🔒 {m}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* [20] Resumo Lateral / Faixa de Bônus Passivos + Detalhe do Selecionado */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#cfa246]/30 bg-[#140d08] px-3.5 py-2 text-[11px]">
        <div className="min-w-0 flex-1">
          {selectedNode && (
            <>
              <strong className="font-heading text-[#f2c96b]">{selectedNode.name}</strong>
              <span className="ml-2 text-[#ccb793]">{selectedNode.description}</span>
            </>
          )}
          {dagError && <span className="ml-2 font-bold text-rose-300">⚠ {dagError}</span>}
        </div>
        <div className="flex flex-wrap gap-1.5 text-[9.5px]">
          {buildSummary.acBonus > 0 && (
            <span className="rounded border border-emerald-500/40 bg-emerald-950/40 px-1.5 py-0.5 text-emerald-200">
              +{buildSummary.acBonus} CA
            </span>
          )}
          {buildSummary.atkBonus > 0 && (
            <span className="rounded border border-amber-500/40 bg-amber-950/40 px-1.5 py-0.5 text-amber-200">
              +{buildSummary.atkBonus} ATQ
            </span>
          )}
          {buildSummary.critExpanded && (
            <span className="rounded border border-rose-500/40 bg-rose-950/40 px-1.5 py-0.5 text-rose-200">
              Crítico 19–20
            </span>
          )}
          {buildSummary.masteries.length > 0 && (
            <span className="rounded border border-sky-500/40 bg-sky-950/40 px-1.5 py-0.5 text-sky-200">
              Maestrias: {buildSummary.masteries.join(', ')}
            </span>
          )}
        </div>
      </div>

      {/* [05][06] Barra Inferior Fixa: PONTOS RESTANTES • Desfazer • Confirmar */}
      {!previewOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#cfa246] bg-gradient-to-r from-[#22160d] via-[#2e1e12] to-[#22160d] px-4 py-2.5">
          <div className="font-heading rounded border border-[#cfa246]/60 bg-[#120b07] px-3 py-1 text-xs font-bold tracking-wider uppercase text-[#f2c96b]">
            {pointsRemaining} PONTOS RESTANTES
            <span className="ml-2 text-[10px] font-normal text-[#ccb793]">(Nv. {heroLevel})</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!draftRanks && !dagError}
              onClick={handleUndo}
              className="font-heading cursor-pointer rounded border border-[#cfa246]/60 bg-[#1b120b] px-4 py-1.5 text-xs font-bold uppercase text-[#ccb793] disabled:opacity-40"
            >
              ✕ Desfazer
            </button>
            <button
              type="button"
              disabled={pendingDelta <= 0}
              onClick={handleConfirm}
              className="font-heading cursor-pointer rounded border border-[#f8df95] bg-gradient-to-b from-[#e4be63] to-[#b4862d] px-5 py-1.5 text-xs font-bold uppercase text-[#190f05] shadow-lg disabled:opacity-40"
            >
              Confirmar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
