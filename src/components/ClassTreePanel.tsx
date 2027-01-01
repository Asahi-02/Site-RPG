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
import {
  BoltEmblem,
  BowEmblem,
  CrownEmblem,
  FlameEmblem,
  LockEmblem,
  ShieldEmblem,
  SkullEmblem,
  SnowflakeEmblem,
  SparkleEmblem,
  SwordsEmblem,
} from './icons/UiEmblems';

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
  expanded?: boolean;
  onUnlockTalent?: (node: TalentNode) => void;
  onConfirmBuild?: (
    nextUnlocked: string[],
    nextRanks: Record<string, number>,
    pointsSpentDelta: number,
  ) => void;
  onRespec?: () => void;
}

const COL_W = 132;
const ROW_H = 82;
const PAD_X = 36;
const PAD_Y = 50;
const NODE_SZ = 56;

const TIER_LABELS: Array<{ tier: number; label: string; col: number }> = [
  { tier: 1, label: 'Tier 1 • Nv.1', col: 0 },
  { tier: 2, label: 'Tier 2 • Nv.3', col: 2 },
  { tier: 3, label: 'Tier 3 • Nv.5', col: 3 },
  { tier: 4, label: 'Ultimate • Nv.8+', col: 4 },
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
      ? 'border-[#e8be4f] ring-2 ring-[#f4d475] shadow-[0_0_22px_rgba(232,175,52,0.65)]'
      : 'border-[#a67d2e] ring-1 ring-[#cfa246]/50';
  }
  if (tier >= 3) {
    return unlocked
      ? 'border-[#d9ac4e] shadow-[0_0_16px_rgba(217,172,78,0.5)]'
      : available
        ? 'border-[#c99530] ring-2 ring-[#f2c96b]/60'
        : 'border-[#7a6136]';
  }
  if (tier === 2) {
    return unlocked
      ? 'border-[#d4dbe3] shadow-[0_0_14px_rgba(212,219,227,0.5)]'
      : available
        ? 'border-[#c99530] ring-2 ring-[#f2c96b]/60'
        : 'border-[#5a6066]';
  }
  return unlocked
    ? 'border-[#d9ac4e] shadow-[0_0_14px_rgba(217,172,78,0.5)]'
    : available
      ? 'border-[#b98628] ring-2 ring-[#f2c96b]/70'
      : 'border-[#6d502e]';
}

function NodeGlyph({ node, locked }: { node: EnrichedTalentNode; locked: boolean }) {
  const cls = `transition ${locked ? 'text-stone-400 opacity-50' : 'text-[#f8e1a2]'}`;
  const label = `${node.name} ${node.branchLabel}`.toLowerCase();
  if (node.element === 'fogo') return <FlameEmblem size={24} className={locked ? cls : 'text-amber-300'} />;
  if (node.element === 'raio') return <BoltEmblem size={24} className={locked ? cls : 'text-sky-300'} />;
  if (node.element === 'gelo') return <SnowflakeEmblem size={24} className={locked ? cls : 'text-cyan-200'} />;
  if (node.element === 'veneno' || /venen|sombra|assass|furtiv|mão|mãos/.test(label)) {
    return <SkullEmblem size={24} className={locked ? cls : 'text-emerald-300'} />;
  }
  if (node.element === 'sagrado' || /luz|cura|bênç|runa|arcan|feiti/.test(label)) {
    return <SparkleEmblem size={24} className={locked ? cls : 'text-amber-200'} />;
  }
  if (node.shape === 'ultimate' || /mestre|lend|coroa|apex/.test(label)) {
    return <CrownEmblem size={24} className={locked ? cls : 'text-[#f5d06e]'} />;
  }
  if (/arco|flecha|tiro|rajada|dispar/.test(label)) return <BowEmblem size={24} className={cls} />;
  if (/escudo|muralha|postura|defes|armad|basti/.test(label)) return <ShieldEmblem size={24} className={cls} />;
  if (node.weaponMastery || /golpe|fender|espada|lâmina|adaga/.test(label)) return <SwordsEmblem size={24} className={cls} />;
  return node.shape === 'active' ? <BowEmblem size={24} className={cls} /> : <ShieldEmblem size={24} className={cls} />;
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
  expanded = false,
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
  const [zoom, setZoom] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768
      ? 0.52
      : expanded
        ? 0.96
        : 0.9,
  );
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
    () =>
      hoveredId
        ? getPrerequisiteTrail(tree, hoveredId)
        : { nodeIds: new Set<string>(), edgeKeys: new Set<string>() },
    [tree, hoveredId],
  );
  const buildSummary = useMemo(
    () => computePassiveBuildSummary(tree, activeRanks),
    [tree, activeRanks],
  );

  const canvasW = PAD_X * 2 + 4 * COL_W + NODE_SZ;
  const canvasH = PAD_Y * 2 + 4 * ROW_H + NODE_SZ + 28;

  const edges = useMemo(() => {
    const list: Array<{
      key: string;
      from: EnrichedTalentNode;
      to: EnrichedTalentNode;
      unlocked: boolean;
    }> = [];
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
      setDagError('Use Redistribuir para remover talentos já confirmados.');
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
      className={`surface-oak ornate-frame relative flex h-full max-h-[calc(100vh-115px)] min-h-0 flex-col overflow-hidden rounded-lg text-[#26170b] ${
        justUnlockedFlash ? 'ring-2 ring-[#f5d06e]' : ''
      }`}
    >
      {/* Topo em Madeira Escura & Latão */}
      <div
        className={`surface-leather flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#a98137] px-4 py-2.5 text-[#f4e8ce] ${
          expanded ? 'pr-14' : ''
        }`}
      >
        <div>
          <span className="font-heading block text-[9.5px] tracking-[0.2em] uppercase text-[#d9ac4e]">
            Árvore de Habilidades • {heroName}
          </span>
          <h3 className="font-display text-lg tracking-wide text-[#f2c96b]">
            RAMIFICAÇÕES DE CLASSE — {tree.className.toUpperCase()}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="font-heading rounded border border-[#5f82a3]/70 bg-[#13202e] px-2.5 py-0.5 font-bold text-sky-200">
            {tree.resourceType}: {currentResource}/{maxResource}
          </span>
          {!previewOnly && onRespec && (
            <button
              type="button"
              disabled={gold < 25 || committedSpent === 0}
              onClick={onRespec}
              className="font-heading cursor-pointer rounded border border-[#9d7734] bg-[#140d08] px-2.5 py-0.5 uppercase text-[#dfcbab] hover:border-[#f2c96b] disabled:opacity-40"
            >
              Redistribuir (25 PO)
            </button>
          )}
        </div>
      </div>

      {/* Filtros & Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8b6830]/50 bg-[#19110a]/95 px-3 py-1.5 text-[10px]">
        <div className="flex flex-wrap gap-1.5">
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
              className={`font-heading cursor-pointer rounded border px-2.5 py-0.5 uppercase transition ${
                filter === f.id
                  ? 'btn-brass font-bold'
                  : 'border-[#6d5029] bg-[#24180f] text-[#cbb48c] hover:border-[#cfa246]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.38, Number((z - 0.1).toFixed(2))))}
            className="min-h-[44px] min-w-[44px] cursor-pointer rounded border border-[#8b6830] bg-[#24180f] px-2 py-0.5 text-[#f2c96b] md:min-h-0 md:min-w-0"
            title="Reduzir zoom"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => {
              const fit =
                typeof window !== 'undefined' && window.innerWidth < 768
                  ? 0.48
                  : expanded
                    ? 0.92
                    : 0.85;
              setZoom(fit);
              setPan({ x: 0, y: 0 });
            }}
            className="font-heading min-h-[44px] cursor-pointer rounded border border-[#8b6830] bg-[#24180f] px-2 py-0.5 text-[10px] text-[#dfcbab] md:min-h-0"
            title="Ajustar árvore à tela"
          >
            Ajustar
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className="min-h-[44px] min-w-[44px] cursor-pointer rounded border border-[#8b6830] bg-[#24180f] px-2 py-0.5 text-[#f2c96b] md:min-h-0 md:min-w-0"
            title="Aumentar zoom"
          >
            +
          </button>
        </div>
      </div>

      {/* Pergaminho Desdobrado sobre a Mesa (Ref: ref-02-arvore-pergaminho) */}
      <div className="flex min-h-0 flex-1 flex-col p-2 sm:p-3">
        {/* Dica de arraste no mobile fora do canvas para nunca cobrir Tier 1 */}
        <div className="mb-1.5 flex shrink-0 justify-center md:hidden">
          <span className="font-heading rounded border border-[#8b6830]/70 bg-[#1a110a]/90 px-2.5 py-0.5 text-[9px] font-bold uppercase text-[#f2c96b]">
            ← Arraste para explorar a árvore →
          </span>
        </div>
        <div
          className="surface-parchment relative min-h-[240px] w-full flex-1 cursor-grab overflow-auto rounded-md border-[3px] border-[#8b6830] active:cursor-grabbing"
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
            if (!e.ctrlKey) return;
            setZoom((z) =>
              Math.max(0.55, Math.min(1.4, Number((z - e.deltaY * 0.001).toFixed(2)))),
            );
          }}
        >
          {/* Marca d'água heráldica sutil no pergaminho */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 260"
            className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 opacity-[0.07]"
          >
            <circle cx="130" cy="130" r="118" stroke="#5e3e19" strokeWidth="2" strokeDasharray="8 6" fill="none" />
            <circle cx="130" cy="130" r="88" stroke="#5e3e19" strokeWidth="1.5" fill="none" />
            <path d="M130 34L202 74V186L130 226L58 186V74L130 34Z" stroke="#5e3e19" strokeWidth="2" fill="none" />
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
            {/* Marcadores de Tier em faixa superior isolada */}
            {TIER_LABELS.map((tl) => (
              <span
                key={tl.tier}
                style={{ left: `${PAD_X + tl.col * COL_W}px`, top: '10px' }}
                className="font-heading absolute z-20 rounded border border-[#8b6830]/75 bg-[#2b1a0c]/95 px-2 py-0.5 text-[9px] font-bold uppercase text-[#f2c96b]"
              >
                {tl.label}
              </span>
            ))}

            {/* Placas de Ramo em Pergaminho (com respiro abaixo dos Tiers) */}
            {tree.branchPlates.map((plate) => (
              <span
                key={plate.label}
                style={{
                  left: `${PAD_X + plate.col * COL_W - 8}px`,
                  top: `${Math.max(32, PAD_Y + plate.row * ROW_H - 36)}px`,
                }}
                className="font-heading pointer-events-none absolute z-10 rounded-sm border border-[#8b6830] bg-gradient-to-b from-[#f8ebd0] to-[#dfd0ad] px-2 py-0.5 text-[8.5px] font-bold tracking-wider text-[#3b2510] shadow-sm"
              >
                {plate.label}
              </span>
            ))}

          {/* Caminhos Ortogonais Dourados / Ferro Forjado */}
            <svg width={canvasW} height={canvasH} className="pointer-events-none absolute inset-0">
              {edges.map((edge) => {
                const a = nodeCenter(edge.from);
                const b = nodeCenter(edge.to);
                const midX = (a.cx + b.cx) / 2;
                const d = `M ${a.cx} ${a.cy} H ${midX} V ${b.cy} H ${b.cx}`;
                const highlighted = trail.edgeKeys.has(edge.key);
                const outer = highlighted || edge.unlocked ? '#6e4910' : '#4a433d';
                const inner = highlighted ? '#ffe994' : edge.unlocked ? '#e5b84b' : '#7b746d';
                return (
                  <g key={edge.key}>
                    <path
                      d={d}
                      fill="none"
                      stroke={outer}
                      strokeWidth={highlighted ? 8 : 7}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={inner}
                      strokeWidth={highlighted ? 4.5 : 3.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={midX}
                      cy={(a.cy + b.cy) / 2}
                      r="5"
                      fill={edge.unlocked ? '#f2c96b' : '#857e76'}
                      stroke={outer}
                      strokeWidth="1.8"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Nós com Molduras Metálicas & Correntes Reais */}
            {tree.nodes.map((node) => {
              const rank = activeRanks[node.id] || 0;
              const unlocked = rank > 0;
              const available =
                !previewOnly &&
                canAllocateNode(tree, activeRanks, node.id, heroLevel, pointsRemaining);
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
                    className={`relative flex h-[60px] w-[60px] cursor-pointer items-center justify-center rounded-md border-[2.5px] bg-gradient-to-b shadow-[0_6px_14px_rgba(38,23,11,0.45)] transition-transform hover:scale-105 ${
                      unlocked
                        ? 'from-[#5a3b1a] to-[#28180a]'
                        : available
                          ? 'from-[#422b14] to-[#1f1308]'
                          : 'from-[#302b27] to-[#1a1614]'
                    } ${tierBorderClass(node.tier, unlocked, available)} ${
                      inTrail ? 'ring-2 ring-[#ffe994]' : ''
                    } ${selectedId === node.id ? 'scale-105' : ''}`}
                  >
                    <NodeGlyph node={node} locked={locked} />

                    {locked && (
                      <>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 60 60"
                          className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
                        >
                          <line x1="2" y1="8" x2="20" y2="2" stroke="#8a929c" strokeWidth="2.5" strokeDasharray="4 2" />
                          <line x1="40" y1="2" x2="58" y2="18" stroke="#8a929c" strokeWidth="2.5" strokeDasharray="4 2" />
                          <line x1="2" y1="44" x2="18" y2="58" stroke="#8a929c" strokeWidth="2.5" strokeDasharray="4 2" />
                          <line x1="42" y1="58" x2="58" y2="42" stroke="#8a929c" strokeWidth="2.5" strokeDasharray="4 2" />
                        </svg>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#cfa246]/90 bg-[#1b120b]/95 text-[#f2c96b] shadow"
                        >
                          <LockEmblem size={9} />
                        </span>
                      </>
                    )}

                    {node.recommended && !unlocked && (
                      <span className="absolute -top-2 -right-2 flex h-4 w-4 items-center justify-center rounded-full border border-[#5e3d0a] bg-[#f2c96b] text-[9px] font-bold text-[#1a1005] shadow">
                        ★
                      </span>
                    )}
                  </button>

                  {/* Selo Numérico de Rank no canto do ícone (zero colisão com linhas) */}
                  <span
                    className={`font-heading absolute -top-2 -left-2 z-20 rounded border px-1.5 py-px text-[8.5px] font-bold shadow ${
                      unlocked
                        ? 'border-[#e5b84b] bg-[#2a190a] text-[#f5d06e]'
                        : 'border-[#6d5c46] bg-[#efe1be] text-[#3b2612]'
                    }`}
                  >
                    {rank}/{node.maxRank}
                  </span>
                  <span className="font-heading z-20 mt-1 line-clamp-2 w-[104px] whitespace-normal rounded-xs bg-[#f4e8cc]/95 px-1 text-center text-[8.5px] font-bold leading-tight text-[#3b2510] shadow-xs">
                    {node.name}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Tooltip Rico Flutuante */}
          {hoveredNode && (
            <div className="surface-leather pointer-events-none absolute top-3 right-3 z-20 w-64 rounded-md border-2 border-[#cfa246] p-3 text-xs text-[#f4e8ce] shadow-2xl">
              <strong className="font-heading block text-sm text-[#f2c96b]">
                {hoveredNode.name} ({activeRanks[hoveredNode.id] || 0}/{hoveredNode.maxRank})
              </strong>
              <span className="block text-[10px] uppercase text-[#d9ac4e]">
                {hoveredNode.nodeType} • Tier {hoveredNode.tier} • Nv.{hoveredNode.levelReq}
                {hoveredNode.resourceCost > 0
                  ? ` • ${hoveredNode.resourceCost} ${tree.resourceType}`
                  : ''}
              </span>
              <p className="mt-1.5 text-[11px] text-[#efe0c4]">{hoveredNode.description}</p>
              {getMissingRequirements(tree, activeRanks, hoveredNode.id, heroLevel).map((m) => (
                <span key={m} className="mt-1 flex items-center gap-1 text-[10px] text-rose-300">
                  <LockEmblem size={10} /> {m}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Resumo de Bônus Passivos + Detalhe do Selecionado */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#8b6830]/45 bg-[#19110a] px-4 py-2 text-[11px] text-[#f3e6ca]">
        <div className="min-w-0 flex-1">
          {selectedNode && (
            <>
              <strong className="font-heading text-[#f2c96b]">{selectedNode.name}</strong>
              <span className="ml-2 text-[#d9c49d]">{selectedNode.description}</span>
            </>
          )}
          {dagError && <span className="ml-2 font-bold text-rose-300">{dagError}</span>}
        </div>
        <div className="flex flex-wrap gap-1.5 text-[9.5px]">
          {buildSummary.acBonus > 0 && (
            <span className="rounded border border-emerald-500/45 bg-emerald-950/60 px-1.5 py-0.5 text-emerald-200">
              +{buildSummary.acBonus} CA
            </span>
          )}
          {buildSummary.atkBonus > 0 && (
            <span className="rounded border border-[#cfa246]/55 bg-[#2a1b0c] px-1.5 py-0.5 text-[#f2c96b]">
              +{buildSummary.atkBonus} ATQ
            </span>
          )}
          {buildSummary.critExpanded && (
            <span className="rounded border border-rose-500/45 bg-rose-950/60 px-1.5 py-0.5 text-rose-200">
              Crítico 19–20
            </span>
          )}
          {buildSummary.masteries.length > 0 && (
            <span className="rounded border border-sky-500/45 bg-sky-950/60 px-1.5 py-0.5 text-sky-200">
              Maestrias: {buildSummary.masteries.join(', ')}
            </span>
          )}
        </div>
      </div>

      {/* Barra Inferior Fixa: PONTOS RESTANTES • Desfazer • Confirmar */}
      {!previewOnly && (
        <div className="surface-leather sticky bottom-0 z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t-2 border-[#a98137] px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="surface-parchment font-heading rounded border border-[#a98137] px-3 py-1 text-[11px] font-bold tracking-wider uppercase text-[#26170b] sm:px-4 sm:text-xs">
            {pointsRemaining} {pointsRemaining === 1 ? 'PONTO RESTANTE' : 'PONTOS RESTANTES'}
            <span className="ml-2 text-[10px] font-normal text-[#5a3d20]">(Nv. {heroLevel})</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!draftRanks}
              onClick={handleUndo}
              className="btn-wax font-heading min-h-[44px] cursor-pointer rounded px-4 py-1.5 text-xs font-bold uppercase disabled:opacity-40 md:min-h-0"
            >
              ✕ Desfazer
            </button>
            <button
              type="button"
              disabled={pendingDelta <= 0}
              onClick={handleConfirm}
              className="btn-brass font-heading min-h-[44px] cursor-pointer rounded px-5 py-1.5 text-xs font-bold uppercase disabled:opacity-40 md:min-h-0"
            >
              Confirmar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
