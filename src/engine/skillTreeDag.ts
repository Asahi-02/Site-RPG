import { getClassTreeForPreset } from '../data/classTrees';
import type { ClassTreeDef, TalentNode } from '../types/expansion';

export interface EnrichedTalentNode extends TalentNode {
  maxRank: number;
  tier: 1 | 2 | 3 | 4 | 5;
  gridCol: number;
  gridRow: number;
  nodeType: 'active' | 'passive' | 'reaction' | 'mastery';
  branchLabel: string;
}

export interface EnrichedClassTree extends Omit<ClassTreeDef, 'nodes'> {
  nodes: EnrichedTalentNode[];
  branchPlates: Array<{ label: string; col: number; row: number }>;
}

const MARTIAL_MASTERIES: Array<{
  id: string;
  name: string;
  weaponMastery: NonNullable<TalentNode['weaponMastery']>;
  desc: string;
  row: number;
}> = [
  {
    id: 'm_nick',
    name: 'Cutucar (Nick)',
    weaponMastery: 'Nick',
    desc: 'Permite golpe extra leve na mesma ação de ataque.',
    row: 0,
  },
  {
    id: 'm_topple',
    name: 'Derrubar (Topple)',
    weaponMastery: 'Topple',
    desc: 'Inimigo atingido pode cair (Caído) falhando salvaguarda de CON.',
    row: 1,
  },
  {
    id: 'm_push',
    name: 'Empurrar (Push)',
    weaponMastery: 'Push',
    desc: 'Empurra o alvo até 3m (2 casas) para longe.',
    row: 2,
  },
  {
    id: 'm_vex',
    name: 'Vexar (Vex)',
    weaponMastery: 'Vex',
    desc: 'Acerto concede Vantagem no próximo ataque contra o mesmo alvo.',
    row: 3,
  },
  {
    id: 'm_slow',
    name: 'Lentidão (Slow)',
    weaponMastery: 'Slow',
    desc: 'Reduz o deslocamento do alvo em 3m até seu próximo turno.',
    row: 4,
  },
  {
    id: 'm_cleave',
    name: 'Fender (Cleave)',
    weaponMastery: 'Cleave',
    desc: 'Atinge um segundo inimigo adjacente causando dano da arma.',
    row: 5,
  },
];

function computeTierFromLevel(levelReq: number, shape: TalentNode['shape']): 1 | 2 | 3 | 4 | 5 {
  if (shape === 'ultimate' || levelReq >= 10) return 5;
  if (levelReq >= 8) return 4;
  if (levelReq >= 5) return 3;
  if (levelReq >= 3) return 2;
  return 1;
}

export function getEnrichedClassTree(presetId?: string): EnrichedClassTree {
  const mappedId =
    presetId === 'feiticeiro'
      ? 'elyndra'
      : presetId === 'bruxo'
        ? 'miriam'
        : presetId;
  const baseTree = getClassTreeForPreset(mappedId);
  const baseNodes = baseTree.nodes.filter((n) => n.branch === 'base');
  const sub1Nodes = baseTree.nodes.filter((n) => n.branch === 'sub1');
  const sub2Nodes = baseTree.nodes.filter((n) => n.branch === 'sub2');

  const isMartial = ['kaelen', 'torvin', 'veyra', 'paladin', 'barbarian'].includes(baseTree.presetId);
  const masteryCount = isMartial ? 3 : 2;
  const pickedMasteries = MARTIAL_MASTERIES.slice(0, masteryCount);

  const enriched: EnrichedTalentNode[] = [];

  // Base chain horizontally across cols 0 -> 1
  baseNodes.forEach((n, idx) => {
    enriched.push({
      ...n,
      maxRank: n.maxRank ?? (n.shape === 'passive' ? 3 : 1),
      tier: computeTierFromLevel(n.levelReq, n.shape),
      gridCol: idx,
      gridRow: 2,
      nodeType: n.nodeType ?? (n.shape === 'passive' ? 'passive' : 'active'),
      branchLabel: 'TRONCO DA CLASSE',
    });
  });

  // Subclass 1 upper branch (rows 0-1, cols 2 -> 5)
  const sub1Anchor = baseNodes[baseNodes.length - 1]?.id;
  sub1Nodes.forEach((n, idx) => {
    enriched.push({
      ...n,
      maxRank: n.maxRank ?? (n.shape === 'ultimate' ? 1 : n.shape === 'passive' ? 3 : 2),
      tier: computeTierFromLevel(n.levelReq, n.shape),
      gridCol: 2 + idx,
      gridRow: idx === 0 ? 1 : 0,
      nodeType: n.nodeType ?? (n.shape === 'passive' ? 'passive' : 'active'),
      requires: n.requires && n.requires.length > 0 ? n.requires : sub1Anchor ? [sub1Anchor] : undefined,
      branchLabel: baseTree.subclasses[0].name.toUpperCase(),
    });
  });

  // Subclass 2 lower branch (rows 3-4, cols 2 -> 5)
  sub2Nodes.forEach((n, idx) => {
    enriched.push({
      ...n,
      maxRank: n.maxRank ?? (n.shape === 'ultimate' ? 1 : n.shape === 'passive' ? 3 : 2),
      tier: computeTierFromLevel(n.levelReq, n.shape),
      gridCol: 2 + idx,
      gridRow: idx === 0 ? 3 : 4,
      nodeType: n.nodeType ?? (n.shape === 'passive' ? 'passive' : 'active'),
      requires: n.requires && n.requires.length > 0 ? n.requires : sub1Anchor ? [sub1Anchor] : undefined,
      branchLabel: baseTree.subclasses[1].name.toUpperCase(),
    });
  });

  // [17] D&D 5.5e Weapon Masteries as starter side-nodes in col 0-2 bottom/top
  const rootId = baseNodes[0]?.id;
  pickedMasteries.forEach((m, idx) => {
    enriched.push({
      id: `${baseTree.presetId}_${m.id}`,
      name: m.name,
      branch: 'base',
      branchName: 'Maestrias 5.5e',
      branchLabel: 'MAESTRIAS 5.5e',
      levelReq: 1,
      shape: 'passive',
      costPoints: 1,
      resourceCost: 0,
      description: m.desc,
      requires: idx === 0 ? undefined : rootId ? [rootId] : undefined,
      weaponMastery: m.weaponMastery,
      nodeType: 'mastery',
      maxRank: 1,
      tier: 1,
      gridCol: idx === 0 ? 0 : idx,
      gridRow: idx === 0 ? 0 : 4,
      synergyTag: `Maestria: ${m.weaponMastery}`,
    });
  });

  const branchPlates = [
    { label: 'MAESTRIAS 5.5e', col: 0, row: 0 },
    { label: baseTree.subclasses[0].name.toUpperCase(), col: 2, row: 0 },
    { label: baseTree.subclasses[1].name.toUpperCase(), col: 2, row: 3 },
  ];

  return {
    ...baseTree,
    nodes: enriched,
    branchPlates,
  };
}

export function hydrateRanks(
  unlockedTalents: string[] = [],
  talentRanks?: Record<string, number>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of unlockedTalents) {
    out[id] = Math.max(1, talentRanks?.[id] ?? 1);
  }
  if (talentRanks) {
    for (const [id, r] of Object.entries(talentRanks)) {
      if (r > 0) out[id] = r;
    }
  }
  return out;
}

export function flattenRanks(ranks: Record<string, number>): string[] {
  return Object.entries(ranks)
    .filter(([, r]) => r > 0)
    .map(([id]) => id);
}

export function getMissingRequirements(
  tree: EnrichedClassTree,
  ranks: Record<string, number>,
  nodeId: string,
  heroLevel: number,
): string[] {
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) return ['Nó inválido'];
  const missing: string[] = [];
  if (heroLevel < node.levelReq) {
    missing.push(`Requer Nível ${node.levelReq}`);
  }
  if (node.requires) {
    for (const reqId of node.requires) {
      if ((ranks[reqId] || 0) <= 0) {
        const reqNode = tree.nodes.find((n) => n.id === reqId);
        missing.push(`Pré-requisito: ${reqNode?.name || reqId}`);
      }
    }
  }
  return missing;
}

export function canAllocateNode(
  tree: EnrichedClassTree,
  ranks: Record<string, number>,
  nodeId: string,
  heroLevel: number,
  pointsRemaining: number,
): boolean {
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) return false;
  const curRank = ranks[nodeId] || 0;
  if (curRank >= node.maxRank) return false;
  const cost = curRank === 0 ? node.costPoints : 1;
  if (pointsRemaining < cost) return false;
  if (heroLevel < node.levelReq) return false;
  if (node.requires && !node.requires.every((r) => (ranks[r] || 0) > 0)) return false;
  return true;
}

export function canDeallocateNode(
  tree: EnrichedClassTree,
  ranks: Record<string, number>,
  nodeId: string,
): { ok: boolean; blockedBy?: string[] } {
  const curRank = ranks[nodeId] || 0;
  if (curRank <= 0) return { ok: false };
  // If dropping from 1 -> 0, ensure no unlocked child depends on this node [12]
  if (curRank === 1) {
    const dependents = tree.nodes
      .filter((n) => (ranks[n.id] || 0) > 0 && n.requires?.includes(nodeId))
      .map((n) => n.name);
    if (dependents.length > 0) {
      return { ok: false, blockedBy: dependents };
    }
  }
  return { ok: true };
}

export function getPrerequisiteTrail(
  tree: EnrichedClassTree,
  nodeId: string,
): { nodeIds: Set<string>; edgeKeys: Set<string> } {
  const nodeIds = new Set<string>();
  const edgeKeys = new Set<string>();
  const stack = [nodeId];

  while (stack.length > 0) {
    const curId = stack.pop()!;
    if (nodeIds.has(curId)) continue;
    nodeIds.add(curId);
    const node = tree.nodes.find((n) => n.id === curId);
    if (!node?.requires) continue;
    for (const reqId of node.requires) {
      edgeKeys.add(`${reqId}->${curId}`);
      stack.push(reqId);
    }
  }
  return { nodeIds, edgeKeys };
}

export function computePointsSpent(tree: EnrichedClassTree, ranks: Record<string, number>): number {
  let spent = 0;
  for (const node of tree.nodes) {
    const r = ranks[node.id] || 0;
    if (r > 0) {
      spent += node.costPoints + Math.max(0, r - 1);
    }
  }
  return spent;
}

export interface PassiveBuildSummary {
  totalUnlocked: number;
  totalRanks: number;
  acBonus: number;
  atkBonus: number;
  critExpanded: boolean;
  masteries: string[];
  tags: string[];
}

export function computePassiveBuildSummary(
  tree: EnrichedClassTree,
  ranks: Record<string, number>,
): PassiveBuildSummary {
  let totalUnlocked = 0;
  let totalRanks = 0;
  let acBonus = 0;
  let atkBonus = 0;
  let critExpanded = false;
  const masteries: string[] = [];
  const tags: string[] = [];

  for (const node of tree.nodes) {
    const r = ranks[node.id] || 0;
    if (r <= 0) continue;
    totalUnlocked += 1;
    totalRanks += r;
    if (/\+\d+\s*CA/i.test(node.description)) acBonus += r;
    if (/\+\d+.*ataque/i.test(node.description)) atkBonus += r;
    if (/19[–-]20/i.test(node.description)) critExpanded = true;
    if (node.weaponMastery) masteries.push(node.weaponMastery);
    if (node.synergyTag && !tags.includes(node.synergyTag)) tags.push(node.synergyTag);
  }

  return { totalUnlocked, totalRanks, acBonus, atkBonus, critExpanded, masteries, tags };
}
