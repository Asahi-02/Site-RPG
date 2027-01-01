import { useEffect, useState } from 'react';
import { rollDie } from '../../data/rules';
import type { DungeonRoom } from '../../types/expansion';
import type { MapNode } from '../../types/rpg';
import { generateId } from '../../utils/id';

interface WorldAndDungeonMapProps {
  nodes: MapNode[];
  discoveredNodeIds?: string[];
  collectedNodeIds?: string[];
  dungeonRooms?: DungeonRoom[];
  trackedContractId?: string | null;
  dexMod?: number;
  hasLockpickProf?: boolean;
  mapPins?: Array<{ id: string; label: string; x: number; y: number }>;
  inCombat?: boolean;
  inCity?: boolean;
  onTravel: (node: MapNode) => void;
  onAddPin?: (pin: { id: string; label: string; x: number; y: number }) => void;
  onGatherReward?: (materialName: string, qty: number, msg: string, nodeId?: string) => void;
  onUpdateDungeonRooms?: (rooms: DungeonRoom[]) => void;
  onDungeonTrapDamage?: (damage: number, msg: string) => void;
  onDungeonShrineHeal?: (heal: number, msg: string) => void;
  onTriggerDungeonBoss?: () => void;
}

const INITIAL_ROOMS: DungeonRoom[] = [
  { id: 'r1', name: 'Entrada', x: 1, y: 2, kind: 'start', visited: true, locked: false, connections: ['r2', 'r3'] },
  { id: 'r2', name: 'Corredor', x: 2, y: 1, kind: 'normal', visited: true, locked: false, connections: ['r1', 'r4'] },
  { id: 'r3', name: 'Armadilha', x: 2, y: 3, kind: 'trap', visited: false, locked: false, connections: ['r1', 'r5'] },
  { id: 'r4', name: 'Santuário', x: 3, y: 1, kind: 'shrine', visited: false, locked: false, connections: ['r2', 'r6'] },
  { id: 'r5', name: 'Tesouro', x: 3, y: 3, kind: 'treasure', visited: false, locked: true, connections: ['r3', 'r6'] },
  { id: 'r6', name: 'Chefe', x: 4, y: 2, kind: 'boss', visited: false, locked: false, connections: ['r4', 'r5'] },
];

export function WorldAndDungeonMap({
  nodes,
  discoveredNodeIds,
  collectedNodeIds = [],
  dungeonRooms,
  trackedContractId = null,
  dexMod = 0,
  hasLockpickProf = false,
  mapPins = [],
  inCombat = false,
  inCity = false,
  onTravel,
  onAddPin,
  onGatherReward,
  onUpdateDungeonRooms,
  onDungeonTrapDamage,
  onDungeonShrineHeal,
  onTriggerDungeonBoss,
}: WorldAndDungeonMapProps) {
  const [tab, setTab] = useState<'world' | 'dungeon' | 'lockpick'>('world');
  const [filter, setFilter] = useState<'all' | 'discovered' | 'boss'>('all');
  const [pinLabel, setPinLabel] = useState('');
  const [localRooms, setLocalRooms] = useState<DungeonRoom[]>(INITIAL_ROOMS);
  const rooms = dungeonRooms && dungeonRooms.length > 0 ? dungeonRooms : localRooms;
  const updateRooms = (next: DungeonRoom[]) => {
    setLocalRooms(next);
    onUpdateDungeonRooms?.(next);
  };
  const [footprintAnim, setFootprintAnim] = useState<string | null>(null);
  const [trailLine, setTrailLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const currentNode = nodes.find((n) => n.status === 'current') || nodes[0];
  const currentNodeId = currentNode?.id || 'default_node';
  const alreadyCollected = collectedNodeIds.includes(currentNodeId);

  // Lockpicking timing bar state
  const [needle, setNeedle] = useState(10);
  const [dir, setDir] = useState(1);
  const [lockActive, setLockActive] = useState(false);

  useEffect(() => {
    if (!lockActive) return;
    const t = window.setInterval(() => {
      setNeedle((n) => {
        const next = n + dir * 6;
        if (next >= 96) {
          setDir(-1);
          return 96;
        }
        if (next <= 4) {
          setDir(1);
          return 4;
        }
        return next;
      });
    }, 35);
    return () => window.clearInterval(t);
  }, [lockActive, dir]);

  const filteredNodes = nodes.filter((n) => {
    const disc = discoveredNodeIds ? discoveredNodeIds.includes(n.id) || n.status !== 'locked' : n.status !== 'locked';
    if (filter === 'discovered') return disc;
    if (filter === 'boss') return n.status === 'locked' || /covil|observat|câmara|trono|final/i.test(n.name);
    return true;
  });

  const handleGather = () => {
    if (inCombat) {
      setStatusMsg('Não há tempo para coletar recursos durante combate ativo!');
      return;
    }
    if (inCity) {
      setStatusMsg('Coleta selvagem indisponível dentro da cidade — visite o Mercado ou explore a estrada.');
      return;
    }
    if (alreadyCollected) {
      setStatusMsg('Este local já foi saqueado. Viaje para outro nó do mapa para encontrar novos suprimentos.');
      return;
    }
    const pool = ['Erva Vermelha', 'Ferro Bruto', 'Couro Curtido', 'Madeira Antiga', 'Óleo Mineral', 'Ração Seca'];
    const mat = pool[Math.floor(Math.random() * pool.length)];
    const qty = rollDie('d4') > 2 ? 2 : 1;
    const msg = `Coleta concluída em ${currentNode?.name || 'estrada'}: +${qty}x ${mat}!`;
    setStatusMsg(msg);
    onGatherReward?.(mat, qty, msg, currentNodeId);
  };

  const handleTryLockpick = () => {
    setLockActive(false);
    const prof = hasLockpickProf ? 2 : 0;
    const d20 = rollDie('d20');
    const timingBonus = needle >= 42 && needle <= 58 ? 4 : 0;
    const total = d20 + dexMod + prof + timingBonus;
    if (total >= 12 || (needle >= 42 && needle <= 58)) {
      setStatusMsg(
        `Fechadura aberta! (d20=${d20} ${dexMod >= 0 ? `+${dexMod}` : dexMod}${prof ? `+${prof} Prof.` : ''}${timingBonus ? '+4 Precisão' : ''} = ${total}). Baú destrancado (+1 Essência Arcana)!`,
      );
      updateRooms(rooms.map((r) => (r.id === 'r5' ? { ...r, locked: false, visited: true } : r)));
      onGatherReward?.('Essência Arcana', 1, 'Baú trancado aberto na masmorra: +1 Essência Arcana!', 'dungeon_treasure_r5');
    } else {
      setStatusMsg(
        `A gazua escorregou (d20=${d20}, total=${total} vs CD 12). Alinhe na faixa dourada (42%–58%) para ganhar +4!`,
      );
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          {[
            { id: 'world' as const, label: 'Mapa-Múndi' },
            { id: 'dungeon' as const, label: 'Masmorra' },
            { id: 'lockpick' as const, label: 'Gazua' },
          ].map((t) => {
            const dungeonReady =
              t.id === 'dungeon' &&
              nodes.some((n) => n.status === 'discovered' || /torre|catacumb|ruína|fortalez/i.test(n.name));
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`font-heading relative min-h-[40px] cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase md:min-h-0 ${
                  tab === t.id
                    ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                    : 'border border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
                }`}
              >
                {t.label}
                {dungeonReady && tab !== 'dungeon' && (
                  <span
                    title="Masmorra disponível para exploração!"
                    className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#1a110a] bg-amber-400 animate-pulse"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={inCombat || inCity || alreadyCollected}
          title={
            inCombat
              ? 'Indisponível durante combate ativo'
              : inCity
                ? 'Indisponível dentro da cidade'
                : alreadyCollected
                  ? 'Este local já foi saqueado'
                  : 'Coletar materiais da região'
          }
          onClick={handleGather}
          className="font-heading min-h-[38px] cursor-pointer rounded border border-emerald-500/60 bg-emerald-950/40 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-200 disabled:cursor-not-allowed disabled:opacity-45 md:min-h-0"
        >
          {alreadyCollected ? 'Saqueado' : 'Coletar / Rastrear'}
        </button>
      </div>

      {trackedContractId && (
        <div className="rounded border border-amber-400/60 bg-amber-950/35 px-2.5 py-1 text-[10.5px] text-amber-200">
          Contrato rastreado ativo: avance pela estrada ou procure emboscadas para concluir a caçada!
        </div>
      )}

      {statusMsg && (
        <div className="rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px] text-amber-200">
          {statusMsg}
        </div>
      )}

      {tab === 'world' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
            <div className="flex gap-1">
              {(['all', 'discovered', 'boss'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`cursor-pointer rounded border px-2 py-0.5 uppercase ${
                    filter === f
                      ? 'border-[var(--border-brass-bright)] text-[var(--border-brass-bright)]'
                      : 'border-[var(--border-faint)] text-[var(--text-faint)]'
                  }`}
                >
                  {f === 'all' ? 'Todos' : f === 'discovered' ? 'Descobertos' : 'Chefes'}
                </button>
              ))}
            </div>
            {onAddPin && (
              <form
                className="flex gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!pinLabel.trim()) return;
                  onAddPin({ id: generateId(), label: pinLabel.trim(), x: 140 + (mapPins.length * 32) % 120, y: 120 });
                  setPinLabel('');
                }}
              >
                <input
                  type="text"
                  value={pinLabel}
                  onChange={(e) => setPinLabel(e.target.value)}
                  placeholder="Marcador..."
                  className="w-24 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-ink)]"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded border border-[var(--border-brass)] px-1.5 py-0.5 text-[10px] text-[var(--border-brass-bright)]"
                >
                  + Pin
                </button>
              </form>
            )}
          </div>

          <svg viewBox="0 0 360 230" className="w-full rounded-md border-2 border-[#8b6830] shadow-inner">
            <defs>
              <radialGradient id="parchMapGrad" cx="50%" cy="48%" r="72%">
                <stop offset="0%" stopColor="#efe0be" />
                <stop offset="72%" stopColor="#d9be8b" />
                <stop offset="100%" stopColor="#9f7d4b" />
              </radialGradient>
            </defs>
            {/* Pergaminho Cartográfico Envelhecido (HELENA-10) */}
            <rect width="360" height="230" fill="url(#parchMapGrad)" />
            {/* Curvas sutis de relevo e margem de carta náutica */}
            <rect x="8" y="8" width="344" height="214" fill="none" stroke="#6e4f27" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.65" />
            <path d="M22,188 Q85,150 140,170 T260,145 T345,175" fill="none" stroke="#5b7e8a" strokeWidth="6" opacity="0.28" />
            <path d="M40,42 Q90,26 130,52" fill="none" stroke="#785830" strokeWidth="1.4" opacity="0.4" />
            <path d="M235,38 Q275,20 318,48" fill="none" stroke="#785830" strokeWidth="1.4" opacity="0.4" />
            {/* Rosa dos Ventos */}
            <g transform="translate(322,38)" opacity="0.72">
              <circle r="15" fill="none" stroke="#5a3d1c" strokeWidth="1" />
              <polygon points="0,-13 3,-2 0,0 -3,-2" fill="#8e241d" />
              <polygon points="0,13 3,2 0,0 -3,2" fill="#4f3618" />
              <polygon points="13,0 2,3 0,0 2,-3" fill="#4f3618" />
              <polygon points="-13,0 -2,3 0,0 -2,-3" fill="#4f3618" />
              <text y="-17" textAnchor="middle" fill="#4f3618" fontSize="6.5" fontWeight="bold">N</text>
            </g>
            {nodes.map((node) =>
              node.connections.map((cid) => {
                const target = nodes.find((n) => n.id === cid);
                if (!target) return null;
                return (
                  <line
                    key={`${node.id}-${cid}`}
                    x1={node.x}
                    y1={node.y}
                    x2={target.x}
                    y2={target.y}
                    stroke="#6b4420"
                    strokeWidth="2.2"
                    strokeDasharray="5 4"
                  />
                );
              }),
            )}
            {filteredNodes.map((node) => {
              const isCurrent = node.status === 'current';
              const isDisc = discoveredNodeIds ? discoveredNodeIds.includes(node.id) || node.status !== 'locked' : node.status !== 'locked';
              const labelText = isDisc ? node.name : '???';
              const hasNeighborBelow = filteredNodes.some(
                (other) =>
                  other.id !== node.id &&
                  Math.abs(other.x - node.x) < 58 &&
                  other.y > node.y &&
                  other.y - node.y < 52,
              );
              const isBosque = /bosque dos sussurros/i.test(node.name);
              const labelAbove = hasNeighborBelow || isBosque;
              const labelY = labelAbove ? Math.max(20, node.y - 18) : Math.min(216, node.y + 24);
              const ribbonW = Math.max(46, Math.min(132, labelText.length * 5.8 + 12));
              const ribbonX = Math.max(10, Math.min(350 - ribbonW, node.x - ribbonW / 2));
              const textCenterX = ribbonX + ribbonW / 2;
              return (
                <g
                  key={node.id}
                  onClick={() => {
                    if (!isCurrent) {
                      const cur = nodes.find((n) => n.status === 'current');
                      if (cur) {
                        setTrailLine({ x1: cur.x, y1: cur.y, x2: node.x, y2: node.y });
                        window.setTimeout(() => setTrailLine(null), 2200);
                      }
                      setFootprintAnim(`Viajando até ${node.name}... (~${Math.max(1, Math.round(Math.abs(node.x - 60) / 80))}h)`);
                      window.setTimeout(() => setFootprintAnim(null), 2000);
                      onTravel(node);
                    }
                  }}
                  className="cursor-pointer"
                >
                  {/* Pino em Selo de Cera */}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isCurrent ? 13 : 10}
                    fill={isCurrent ? '#9d241c' : isDisc ? '#5c3c1b' : '#3a2d1f'}
                    stroke={isCurrent ? '#f4d378' : isDisc ? '#cfa246' : '#5e4b35'}
                    strokeWidth={isCurrent ? '2.5' : '1.8'}
                  />
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isCurrent ? 4.5 : 3}
                    fill={isCurrent ? '#f8df95' : isDisc ? '#efe0be' : '#7b6c55'}
                  />
                  {/* Fita de Pergaminho anti-colisão para rótulo do local */}
                  <rect
                    x={ribbonX}
                    y={labelY - 9}
                    width={ribbonW}
                    height={13}
                    rx="2"
                    fill={isDisc ? '#f7ecd0' : '#d8c5a0'}
                    stroke={isCurrent ? '#8e241d' : '#7b5b2a'}
                    strokeWidth="0.9"
                    opacity="0.95"
                  />
                  <text
                    x={textCenterX}
                    y={labelY + 0.5}
                    textAnchor="middle"
                    fill={isDisc ? '#26170b' : '#5a4630'}
                    fontSize="8.5"
                    fontWeight="bold"
                  >
                    {labelText}
                  </text>
                </g>
              );
            })}
            {trailLine && (
              <line
                x1={trailLine.x1}
                y1={trailLine.y1}
                x2={trailLine.x2}
                y2={trailLine.y2}
                stroke="#f2c96b"
                strokeWidth="3.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="24"
                  to="0"
                  dur="0.6s"
                  repeatCount="indefinite"
                />
              </line>
            )}
            {mapPins.map((pin) => (
              <g key={pin.id}>
                <circle cx={pin.x} cy={pin.y} r="5" fill="#f43f5e" />
                <text x={pin.x + 7} y={pin.y + 3} fill="#fda4af" fontSize="8">
                  {pin.label}
                </text>
              </g>
            ))}
          </svg>
          {footprintAnim && (
            <p className="text-center text-[11px] font-bold text-amber-300">{footprintAnim}</p>
          )}
        </div>
      )}

      {tab === 'dungeon' && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {rooms.map((rm) => {
            const kindPt: Record<DungeonRoom['kind'], string> = {
              start: 'Início',
              normal: 'Câmara',
              trap: 'Armadilha',
              shrine: 'Santuário',
              treasure: 'Tesouro',
              boss: 'Chefe',
            };
            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => {
                  if (rm.locked) {
                    setTab('lockpick');
                    setStatusMsg(`A sala "${rm.name}" está trancada! Use a gazua (teste de Prestidigitação).`);
                    return;
                  }
                  const wasVisited = rm.visited;
                  updateRooms(rooms.map((x) => (x.id === rm.id ? { ...x, visited: true } : x)));
                  if (rm.kind === 'boss') {
                    setStatusMsg('Câmara do Chefe alcançada! Preparando encontro tático...');
                    onTriggerDungeonBoss?.();
                    return;
                  }
                  if (!wasVisited && rm.kind === 'trap') {
                    const save = rollDie('d20') + dexMod;
                    if (save >= 12) {
                      setStatusMsg(`Você desarmou a armadilha de "${rm.name}" (DES ${save} vs CD 12)!`);
                    } else {
                      onDungeonTrapDamage?.(3, `Armadilha ativada em ${rm.name}: -3 PV (DES ${save} vs CD 12)!`);
                      setStatusMsg(`Armadilha ativada! Você sofreu -3 PV (DES ${save} vs CD 12).`);
                    }
                    return;
                  }
                  if (!wasVisited && rm.kind === 'shrine') {
                    onDungeonShrineHeal?.(4, `Bênção do Santuário em ${rm.name}: +4 PV restaurados!`);
                    setStatusMsg('Santuário ativado! +4 PV restaurados (uso único).');
                    return;
                  }
                  if (!wasVisited && rm.kind === 'treasure') {
                    onGatherReward?.('Essência Arcana', 1, 'Tesouro encontrado na masmorra: +1 Essência Arcana!', 'dungeon_treasure_r5');
                    setStatusMsg('Tesouro recolhido: +1 Essência Arcana!');
                    return;
                  }
                  setStatusMsg(`Explorou: ${rm.name} (${kindPt[rm.kind]}).`);
                }}
                className={`cursor-pointer rounded-md border p-2.5 text-left text-xs ${
                  rm.visited
                    ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)]'
                    : 'border-[var(--border-faint)] bg-[var(--bg-inset)] opacity-80'
                }`}
              >
                <strong className="font-heading block text-[11px] text-[var(--border-brass-bright)]">
                  {rm.locked ? '[Trancada] ' : rm.kind === 'boss' ? '❖ ' : rm.kind === 'treasure' ? '✦ ' : ''}
                  {rm.name}
                </strong>
                <span className="text-[10px] text-[var(--text-sub)]">{kindPt[rm.kind]}</span>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'lockpick' && (
        <div className="flex flex-col items-center gap-3 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-4 text-center">
          <p className="text-xs text-[var(--text-sub)]">
            Pare o pino dentro da <strong>zona dourada central</strong> para destrancar a fechadura!
          </p>
          <div className="relative h-7 w-full max-w-xs overflow-hidden rounded-full border border-[var(--border-brass)] bg-black/60">
            <div className="absolute inset-y-0 left-[42%] w-[16%] bg-amber-400/45" />
            <div
              className="absolute inset-y-0 w-2 -translate-x-1/2 rounded bg-white shadow"
              style={{ left: `${needle}%` }}
            />
          </div>
          <div className="flex gap-2">
            {!lockActive ? (
              <button
                type="button"
                onClick={() => setLockActive(true)}
                className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-4 py-1.5 text-xs font-bold uppercase text-[var(--gold-ink)]"
              >
                Iniciar Gazua
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTryLockpick}
                className="font-heading cursor-pointer rounded bg-emerald-500 px-4 py-1.5 text-xs font-bold uppercase text-black"
              >
                Destrancar Agora!
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
