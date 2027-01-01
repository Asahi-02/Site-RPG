import { describe, expect, it } from 'vitest';
import {
  canAllocateNode,
  canDeallocateNode,
  computePassiveBuildSummary,
  getEnrichedClassTree,
  getPrerequisiteTrail,
} from '../engine/skillTreeDag';

describe('Grafo DAG da Árvore de Habilidades', () => {
  it('enriquece árvore com maestrias D&D 5.5e, tiers e coordenadas ramificadas', () => {
    const tree = getEnrichedClassTree('kaelen');
    expect(tree.nodes.some((n) => Boolean(n.weaponMastery))).toBe(true);
    expect(tree.branchPlates.length).toBeGreaterThanOrEqual(3);
    expect(tree.nodes.every((n) => n.maxRank >= 1 && n.tier >= 1)).toBe(true);
  });

  it('valida alocação, bloqueia remoção de pai com filhos ativos e ilumina trilha', () => {
    const tree = getEnrichedClassTree('kaelen');
    const ranks: Record<string, number> = {};

    expect(canAllocateNode(tree, ranks, 'arq_base1', 1, 2)).toBe(true);
    expect(canAllocateNode(tree, ranks, 'arq_s1_1', 3, 2)).toBe(false); // missing prereq

    ranks.arq_base1 = 1;
    ranks.arq_base2 = 1;
    const blockCheck = canDeallocateNode(tree, ranks, 'arq_base1');
    expect(blockCheck.ok).toBe(false);
    expect(blockCheck.blockedBy).toContain('Tiro Preciso');

    const okLeaf = canDeallocateNode(tree, ranks, 'arq_base2');
    expect(okLeaf.ok).toBe(true);

    const trail = getPrerequisiteTrail(tree, 'arq_s1_1');
    expect(trail.nodeIds.has('arq_base1')).toBe(true);
    expect(trail.nodeIds.has('arq_base2')).toBe(true);
    expect(trail.edgeKeys.has('arq_base1->arq_base2')).toBe(true);

    const summary = computePassiveBuildSummary(tree, ranks);
    expect(summary.totalUnlocked).toBe(2);
    expect(summary.atkBonus).toBeGreaterThanOrEqual(1);
  });
});
