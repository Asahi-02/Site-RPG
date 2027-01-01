import { useReducer } from 'react';
import {
  MAX_BAG_SLOTS,
  createItem,
  currencyToGoldFloat,
  getItemSoundCue,
  getSellValueGold,
  isItemStackable,
  normalizeCurrency,
  statMod,
} from '../data/items';
import { createCampaignState } from '../data/presets';
import {
  CONDITION_META,
  advanceWorldTime,
  getNextLevelXp,
  rollDie,
} from '../data/rules';
import { canEquipInSlot } from '../engine/srd52/heroSelectors';
import type {
  CampaignState,
  DMResponse,
  Hero,
  InventoryItem,
  MapNode,
  NPCRelation,
  PersonalNote,
  QuestStatus,
  RollHistoryEntry,
  SideEffect,
  SlotKey,
  StatKey,
  StoryMessage,
} from '../types/rpg';
import { clamp, generateId } from '../utils/id';

const MAX_UNDO_STACK = 5;

export interface CampaignStoreState {
  campaign: CampaignState;
  undoStack: CampaignState[];
  effects: SideEffect[];
}

export type CampaignAction =
  | { type: 'LOAD_CAMPAIGN'; campaign: CampaignState }
  | { type: 'PATCH_CAMPAIGN'; updater: (prev: CampaignState) => CampaignState }
  | { type: 'CLEAR_EFFECTS' }
  | { type: 'PUSH_PLAYER_MESSAGE'; text: string }
  | { type: 'APPLY_DM_RESPONSE'; response: DMResponse; isCombatRoll?: boolean }
  | { type: 'APPLY_ROLL_RECORD'; entry: RollHistoryEntry; clearPending: boolean }
  | { type: 'APPLY_DAMAGE_TO_ENEMY'; damage: number; isCrit: boolean }
  | { type: 'ENEMY_COUNTER_ATTACK' }
  | { type: 'FLEE_COMBAT'; success: boolean }
  | { type: 'ADD_ITEM'; name: string; announce?: boolean; overrides?: Partial<Omit<InventoryItem, 'id'>> }
  | { type: 'ADD_ITEM_OBJECT'; item: InventoryItem; announce?: boolean }
  | { type: 'UNEQUIP_SLOT'; slot: SlotKey }
  | { type: 'EQUIP_FROM_BAG'; bagItemId: string; targetSlot?: SlotKey | null }
  | { type: 'CONSUME_ITEM'; bagItemId: string }
  | { type: 'DROP_ITEM'; bagItemId: string }
  | { type: 'REPLACE_BACKPACK_ITEM'; dropItemId: string; incomingItem: InventoryItem; unequipSlot?: SlotKey; source: 'unequip' | 'loot' | 'forge' | 'buy' }
  | { type: 'SHARPEN_ITEM'; itemId: string; isEquipped: boolean; slot?: SlotKey }
  | { type: 'EDIT_FORGED_ITEM'; itemId: string; isEquipped: boolean; slot?: SlotKey; name: string; desc: string }
  | { type: 'BUY_ITEM'; name: string; costGold: number; quantity?: number; rarity?: InventoryItem['rarity']; desc?: string }
  | { type: 'SELL_ITEM'; bagItemId: string }
  | { type: 'REST_SHORT' }
  | { type: 'REST_LONG' }
  | { type: 'USE_CLASS_ABILITY' }
  | { type: 'APPLY_LEVEL_UP'; stat: StatKey; multiclassId?: string }
  | { type: 'APPLY_COOK_BUFF'; buffLabel: string; heal: number; bonusMaxHp?: number; tempHp?: number; saveConBonus?: number; perceptionAdv?: boolean; useGoldCost?: number }
  | { type: 'COLLECT_MAP_NODE'; nodeId: string; material: string; qty: number; note: string }
  | { type: 'ACCEPT_CONTRACT'; contractId: string; title: string; acceptedAtDefeated: number }
  | { type: 'TRACK_CONTRACT'; contractId: string | null }
  | { type: 'CLAIM_CONTRACT_REWARD'; contractId: string; title: string; rewardGold: number; rewardXp: number; factionId?: 'guarda' | 'guilda' | 'arcano' | 'sombras' }
  | { type: 'RECORD_CONSEQUENCE_FLAG'; flag: string; label?: string; factionId?: 'guarda' | 'guilda' | 'arcano' | 'sombras'; repDelta?: number }
  | { type: 'RECORD_DEATH_SAVE'; raw: number }
  | { type: 'WAKE_AT_CAMP' }
  | { type: 'UNDO_TURN' }
  | { type: 'PREPARE_REGENERATE' }
  | { type: 'MARK_MESSAGES_SEEN' }
  | { type: 'UPDATE_MEMORY'; memory: string }
  | { type: 'TRAVEL_TO_NODE'; nodeId: string }
  | { type: 'ADD_QUEST'; title: string; description: string }
  | { type: 'UPDATE_QUEST_STATUS'; questId: string; status: QuestStatus }
  | { type: 'ADD_NPC'; name: string; role: string; relation: NPCRelation; location: string }
  | { type: 'ADD_NOTE'; title: string; body: string }
  | { type: 'UPDATE_NOTE'; noteId: string; title: string; body: string }
  | { type: 'DELETE_NOTE'; noteId: string }
  | { type: 'SET_HERO_PORTRAIT'; portraitUrl: string };

function tryAddItemPure(
  backpack: InventoryItem[],
  itemToAdd: InventoryItem,
): { backpack: InventoryItem[]; stacked: boolean; overflow: boolean; addedId: string } {
  if (itemToAdd.stackable || isItemStackable(itemToAdd.name)) {
    const existingIdx = backpack.findIndex(
      (b) => b.name.toLowerCase() === itemToAdd.name.toLowerCase() && (b.stackable || isItemStackable(b.name)),
    );
    if (existingIdx >= 0) {
      const next = [...backpack];
      const existing = next[existingIdx];
      next[existingIdx] = {
        ...existing,
        stackable: true,
        quantity: existing.quantity + (itemToAdd.quantity || 1),
      };
      return { backpack: next, stacked: true, overflow: false, addedId: existing.id };
    }
  }

  if (backpack.length >= MAX_BAG_SLOTS) {
    return { backpack, stacked: false, overflow: true, addedId: itemToAdd.id };
  }

  return {
    backpack: [itemToAdd, ...backpack],
    stacked: false,
    overflow: false,
    addedId: itemToAdd.id,
  };
}

function tickConditions(campaign: CampaignState): {
  hp: number;
  conditions: CampaignState['hero']['conditions'];
  dotDamage: number;
  abilityBuffActive: CampaignState['abilityBuffActive'];
} {
  let dotDamage = 0;
  const nextConditions = campaign.hero.conditions
    .map((c) => {
      const meta = CONDITION_META[c.type];
      if (meta?.dotDamage) dotDamage += meta.dotDamage;
      return { ...c, turnsRemaining: c.turnsRemaining - 1 };
    })
    .filter((c) => c.turnsRemaining > 0);

  const nextBuff = campaign.abilityBuffActive
    ? campaign.abilityBuffActive.turns > 1
      ? { ...campaign.abilityBuffActive, turns: campaign.abilityBuffActive.turns - 1 }
      : null
    : null;

  return {
    hp: clamp(campaign.hero.hp - dotDamage, 0, campaign.hero.maxHp),
    conditions: nextConditions,
    dotDamage,
    abilityBuffActive: nextBuff,
  };
}

export function applyXpGain(hero: CampaignState['hero'], xpGain: number): {
  hero: CampaignState['hero'];
  leveledUp: boolean;
} {
  if (xpGain <= 0) return { hero, leveledUp: false };
  let xp = hero.xp + xpGain;
  let nextLevelXp = hero.nextLevelXp;
  let pendingLevelUps = hero.pendingLevelUps;
  let leveledUp = false;
  while (xp >= nextLevelXp) {
    xp -= nextLevelXp;
    pendingLevelUps += 1;
    nextLevelXp = getNextLevelXp(hero.level + pendingLevelUps);
    leveledUp = true;
  }
  return {
    hero: { ...hero, xp, nextLevelXp, pendingLevelUps },
    leveledUp,
  };
}

export function pushUndoSnapshot(stack: CampaignState[], current: CampaignState): CampaignState[] {
  const snapshot: CampaignState = {
    ...current,
    messages: current.messages.map((m) => ({ ...m, isNew: false })),
  };
  return [snapshot, ...stack].slice(0, MAX_UNDO_STACK);
}

export function campaignReducer(
  store: CampaignStoreState,
  action: CampaignAction,
): CampaignStoreState {
  const { campaign, undoStack } = store;

  switch (action.type) {
    case 'CLEAR_EFFECTS':
      return store.effects.length === 0 ? store : { ...store, effects: [] };

    case 'LOAD_CAMPAIGN':
      return {
        campaign: action.campaign,
        undoStack: [],
        effects: [],
      };

    case 'PATCH_CAMPAIGN': {
      const next = action.updater(campaign);
      if (next === campaign) return store;
      return {
        ...store,
        campaign: {
          ...next,
          lastUpdatedAt: Date.now(),
        },
      };
    }

    case 'MARK_MESSAGES_SEEN':
      return {
        ...store,
        campaign: {
          ...campaign,
          messages: campaign.messages.map((m) => (m.isNew ? { ...m, isNew: false } : m)),
        },
      };

    case 'UPDATE_MEMORY':
      return {
        ...store,
        campaign: {
          ...campaign,
          memory: action.memory,
          lastUpdatedAt: Date.now(),
        },
      };

    case 'PUSH_PLAYER_MESSAGE': {
      const text = action.text.trim();
      if (!text) return store;
      const nextTurnCount = campaign.turnCount + 1;
      const nextTime =
        nextTurnCount % 4 === 0 ? advanceWorldTime(campaign.worldTime, 1) : campaign.worldTime;
      return {
        campaign: {
          ...campaign,
          turnCount: nextTurnCount,
          worldTime: nextTime,
          lastActionText: text,
          lastUpdatedAt: Date.now(),
          messages: [
            ...campaign.messages.map((m) => ({ ...m, isNew: false })),
            {
              id: generateId(),
              role: 'player',
              text,
              timestamp: Date.now(),
            },
          ],
        },
        undoStack: pushUndoSnapshot(undoStack, campaign),
        effects: [],
      };
    }

    case 'APPLY_DM_RESPONSE': {
      const r = action.response;
      const effects: SideEffect[] = [{ type: 'sound', cue: 'pageTurn' }];
      const ticked = tickConditions(campaign);

      let hero = {
        ...campaign.hero,
        hp: ticked.hp,
        conditions: ticked.conditions,
        backpack: [...campaign.hero.backpack],
        equipped: { ...campaign.hero.equipped },
        currency: { ...campaign.hero.currency },
      };

      const messages: StoryMessage[] = [...campaign.messages.map((m) => ({ ...m, isNew: false }))];
      const codex = [...campaign.codex];
      const quests = [...campaign.quests];
      const npcs = [...campaign.npcs];
      let activeEnemy = campaign.activeEnemy;

      if (ticked.dotDamage > 0) {
        messages.push({
          id: generateId(),
          role: 'system',
          text: `Efeitos ativos causaram -${ticked.dotDamage} PV neste turno.`,
          timestamp: Date.now(),
        });
      }

      // HP delta
      if (typeof r.hpDelta === 'number' && r.hpDelta !== 0) {
        hero.hp = clamp(hero.hp + r.hpDelta, 0, hero.maxHp);
        if (r.hpDelta < 0) {
          effects.push({ type: 'sound', cue: 'damageHit' });
        } else {
          effects.push({ type: 'sound', cue: 'potion' });
        }
      }

      // Gold delta
      if (typeof r.goldDelta === 'number' && r.goldDelta !== 0) {
        hero.currency = normalizeCurrency({
          ...hero.currency,
          gold: Math.max(0, hero.currency.gold + r.goldDelta),
        });
        if (r.goldDelta > 0) {
          effects.push({ type: 'sound', cue: 'coins' });
          messages.push({
            id: generateId(),
            role: 'loot',
            text: `[Ouro] Você recebeu +${r.goldDelta} PO!`,
            timestamp: Date.now(),
          });
        } else {
          messages.push({
            id: generateId(),
            role: 'system',
            text: `[Ouro] Você gastou/perdeu ${Math.abs(r.goldDelta)} PO.`,
            timestamp: Date.now(),
          });
        }
      }

      // XP delta
      if (typeof r.xpDelta === 'number' && r.xpDelta > 0) {
        const xpRes = applyXpGain(hero, r.xpDelta);
        hero = xpRes.hero;
        if (xpRes.leveledUp) {
          effects.push({ type: 'sound', cue: 'fanfare' });
          effects.push({
            type: 'toast',
            kind: 'success',
            title: 'Subida de Nível!',
            message: `${hero.name} acumulou experiência suficiente para evoluir!`,
          });
        }
      }

      // Items removed by AI
      if (Array.isArray(r.itemsRemoved) && r.itemsRemoved.length > 0) {
        r.itemsRemoved.forEach((rawName) => {
          const target = rawName.trim().toLowerCase();
          if (!target) return;
          const bagIdx = hero.backpack.findIndex((i) => i.name.toLowerCase().includes(target));
          if (bagIdx >= 0) {
            const found = hero.backpack[bagIdx];
            if (found.quantity > 1) {
              hero.backpack[bagIdx] = { ...found, quantity: found.quantity - 1 };
            } else {
              hero.backpack.splice(bagIdx, 1);
            }
            messages.push({
              id: generateId(),
              role: 'system',
              text: `↺ Item removido da mochila: ${found.name}`,
              timestamp: Date.now(),
            });
          } else {
            const slotMatch = (Object.keys(hero.equipped) as SlotKey[]).find((s) =>
              hero.equipped[s]?.name.toLowerCase().includes(target),
            );
            if (slotMatch && hero.equipped[slotMatch]) {
              const eqName = hero.equipped[slotMatch]!.name;
              hero.equipped[slotMatch] = null;
              messages.push({
                id: generateId(),
                role: 'system',
                text: `↺ Item removido do equipamento: ${eqName}`,
                timestamp: Date.now(),
              });
            }
          }
        });
      }

      // Multiple items added by AI
      const itemsToAdd =
        r.itemsAdded && r.itemsAdded.length > 0
          ? r.itemsAdded
          : r.itemAdded
            ? [r.itemAdded]
            : [];
      itemsToAdd.forEach((rawName) => {
        const clean = String(rawName || '').trim();
        if (!clean) return;
        const newItem = createItem(clean);
        const addRes = tryAddItemPure(hero.backpack, newItem);
        if (addRes.overflow) {
          effects.push({
            type: 'backpackFull',
            pendingItem: newItem,
            source: 'loot',
          });
          effects.push({
            type: 'toast',
            kind: 'warning',
            title: 'Mochila Cheia (12/12)',
            message: `Escolha um item para substituir por "${newItem.name}".`,
          });
        } else {
          hero.backpack = addRes.backpack;
          effects.push({ type: 'highlightAdded', itemId: addRes.addedId });
          effects.push({ type: 'mobileBadge', tab: 'inventory' });
          effects.push({ type: 'sound', cue: getItemSoundCue(newItem) });
          messages.push({
            id: generateId(),
            role: 'loot',
            text: `✦ Guardado na Mochila: ${newItem.name}${newItem.quantity > 1 ? ` x${newItem.quantity}` : ''}`,
            timestamp: Date.now(),
          });
        }
      });

      // Conditions added
      if (r.conditionAdded) {
        const meta = CONDITION_META[r.conditionAdded.type];
        const exists = hero.conditions.some((c) => c.type === r.conditionAdded!.type);
        if (!exists && meta) {
          hero.conditions = [
            ...hero.conditions,
            {
              id: generateId(),
              type: r.conditionAdded.type,
              label: r.conditionAdded.label || meta.label,
              turnsRemaining: r.conditionAdded.turnsRemaining || 3,
              description: r.conditionAdded.description || meta.description,
            },
          ];
        }
      }

      // Codex entry (ARTHUR-07: deduplicate by normalized name so "Marco Conquistado" never duplicates)
      const nextCluesDiscovered =
        r.clueId && !(campaign.cluesDiscovered || []).includes(r.clueId)
          ? [...(campaign.cluesDiscovered || []), r.clueId]
          : campaign.cluesDiscovered;
      const nextConsequenceFlags =
        r.consequenceFlag && !(campaign.consequenceFlags || []).includes(r.consequenceFlag)
          ? [...(campaign.consequenceFlags || []), r.consequenceFlag]
          : campaign.consequenceFlags;
      let nextFactionRep = campaign.factionReputation;
      if (r.factionDelta) {
        const curFac = {
          guarda: 50,
          guilda: 50,
          arcano: 50,
          sombras: 30,
          ...(campaign.factionReputation || {}),
        };
        curFac[r.factionDelta.factionId] = clamp(
          curFac[r.factionDelta.factionId] + r.factionDelta.delta,
          -100,
          100,
        );
        nextFactionRep = curFac;
      }

      if (r.codexEntry?.name) {
        const normName = r.codexEntry.name.trim().toLowerCase();
        const existingIdx = codex.findIndex((c) => c.name.trim().toLowerCase() === normName);
        if (existingIdx >= 0) {
          codex[existingIdx] = {
            ...codex[existingIdx],
            note: r.codexEntry.note,
          };
        } else {
          codex.unshift({
            id: generateId(),
            name: r.codexEntry.name,
            note: r.codexEntry.note,
          });
          effects.push({ type: 'mobileBadge', tab: 'codex' });
        }
      }

      // Quest update
      if (r.questUpdate?.title) {
        const idx = quests.findIndex(
          (q) => q.title.toLowerCase() === r.questUpdate!.title.toLowerCase(),
        );
        if (idx >= 0) {
          quests[idx] = {
            ...quests[idx],
            status: r.questUpdate.status,
            description: r.questUpdate.description || quests[idx].description,
          };
          if (r.questUpdate.status === 'concluida') {
            effects.push({ type: 'sound', cue: 'fanfare' });
          }
        } else {
          quests.unshift({
            id: generateId(),
            title: r.questUpdate.title,
            description: r.questUpdate.description || 'Missão registrada durante a crônica.',
            status: r.questUpdate.status,
            xpReward: 75,
          });
          effects.push({ type: 'mobileBadge', tab: 'codex' });
        }
      }

      // NPC met
      if (r.npcMet?.name) {
        const existingIdx = npcs.findIndex(
          (n) => n.name.toLowerCase() === r.npcMet!.name.toLowerCase(),
        );
        if (existingIdx >= 0) {
          npcs[existingIdx] = {
            ...npcs[existingIdx],
            ...r.npcMet,
          };
        } else {
          npcs.unshift({
            id: generateId(),
            ...r.npcMet,
          });
          effects.push({ type: 'mobileBadge', tab: 'codex' });
        }
      }

      // Enemy encounter
      const bestiary = [...campaign.bestiary];
      if (r.enemyEncounter && !activeEnemy) {
        activeEnemy = {
          id: generateId(),
          name: r.enemyEncounter.name,
          hp: r.enemyEncounter.hp,
          maxHp: r.enemyEncounter.hp,
          ac: r.enemyEncounter.ac,
          intent: r.enemyEncounter.intent,
          damageDice: r.enemyEncounter.damageDice,
          atkBonus: r.enemyEncounter.atkBonus ?? 2,
          xpReward: r.enemyEncounter.xpReward ?? 50,
          goldReward: r.enemyEncounter.goldReward ?? 15,
          lootItem: r.enemyEncounter.lootItem,
        };
        if (!bestiary.some((b) => b.name.toLowerCase() === activeEnemy!.name.toLowerCase())) {
          bestiary.unshift({
            id: generateId(),
            name: activeEnemy.name,
            ac: activeEnemy.ac,
            damageObserved: `1${activeEnemy.damageDice}`,
            victories: 0,
          });
        }
      }

      // Unlock next map node gradually
      const mapNodes: MapNode[] = campaign.mapNodes.map((n) => ({ ...n }));
      if (r.nextLocalProgress && r.nextLocalProgress >= 4) {
        const lockedIdx = mapNodes.findIndex((n) => n.status === 'locked');
        if (lockedIdx >= 0) {
          mapNodes[lockedIdx] = { ...mapNodes[lockedIdx], status: 'discovered' };
        }
      }

      messages.push({
        id: generateId(),
        role: 'dm',
        text: r.narration || 'O pergaminho aguarda sua próxima decisão.',
        timestamp: Date.now(),
        isNew: true,
      });

      return {
        ...store,
        campaign: {
          ...campaign,
          hero,
          codex,
          quests,
          npcs,
          bestiary,
          mapNodes,
          activeEnemy,
          cluesDiscovered: nextCluesDiscovered,
          consequenceFlags: nextConsequenceFlags,
          factionReputation: nextFactionRep,
          memory: r.memoryUpdate || campaign.memory,
          pendingCheck: r.skillCheck || null,
          suggestions:
            Array.isArray(r.suggestions) && r.suggestions.length > 0
              ? r.suggestions
              : campaign.suggestions,
          messages,
          weather: r.weatherChange || campaign.weather,
          localStage: r.nextLocalStage || campaign.localStage,
          localStageProgress:
            r.nextLocalProgress !== undefined
              ? r.nextLocalProgress
              : campaign.localStageProgress,
          abilityBuffActive: ticked.abilityBuffActive,
          lastUpdatedAt: Date.now(),
        },
        effects,
      };
    }

    case 'APPLY_ROLL_RECORD': {
      const e = action.entry;
      const summary =
        e.targetDc !== null
          ? `❖ ${e.label} [${e.stat}]: ${e.dieType}(${e.raw}${
              e.rawSecondary !== undefined ? `, ${e.rawSecondary}` : ''
            }) ${e.mod >= 0 ? `+${e.mod}` : e.mod} = ${e.total} vs CD ${e.targetDc} — ${e.verdictLabel}`
          : `❖ ${e.label} [${e.stat}]: ${e.dieType}(${e.raw}${
              e.rawSecondary !== undefined ? `, ${e.rawSecondary}` : ''
            }) ${e.mod >= 0 ? `+${e.mod}` : e.mod} = ${e.total}`;

      return {
        ...store,
        campaign: {
          ...campaign,
          pendingCheck: action.clearPending ? null : campaign.pendingCheck,
          rollHistory: [e, ...campaign.rollHistory].slice(0, 10),
          messages: [
            ...campaign.messages.map((m) => ({ ...m, isNew: false })),
            {
              id: generateId(),
              role: 'roll',
              text: summary,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
      };
    }

    case 'APPLY_DAMAGE_TO_ENEMY': {
      if (!campaign.activeEnemy) return store;
      const effects: SideEffect[] = [];
      const enemy = { ...campaign.activeEnemy };
      enemy.hp = Math.max(0, enemy.hp - Math.max(0, action.damage));
      const messages: StoryMessage[] = [...campaign.messages.map((m) => ({ ...m, isNew: false }))];
      const bestiary = [...campaign.bestiary];
      let hero: Hero = { ...campaign.hero, currency: { ...campaign.hero.currency }, backpack: [...campaign.hero.backpack] };
      const quests = [...campaign.quests];

      messages.push({
        id: generateId(),
        role: 'roll',
        text: `⚔ ${action.isCrit ? 'GOLPE CRÍTICO! ' : ''}Você causa ${action.damage} de dano em ${enemy.name} (${enemy.hp}/${enemy.maxHp} PV restantes).`,
        timestamp: Date.now(),
      });

      if (enemy.hp <= 0) {
        effects.push({ type: 'sound', cue: 'fanfare' });
        const xpRes = applyXpGain(hero, enemy.xpReward);
        hero = xpRes.hero;
        hero.currency = normalizeCurrency({
          ...hero.currency,
          gold: hero.currency.gold + enemy.goldReward,
        });

        messages.push({
          id: generateId(),
          role: 'dm',
          text: `**${enemy.name} cai derrotado!** Você conquista **+${enemy.xpReward} XP** e **+${enemy.goldReward} PO** dos despojos.`,
          timestamp: Date.now(),
          isNew: true,
        });

        const bIdx = bestiary.findIndex((b) => b.name.toLowerCase() === enemy.name.toLowerCase());
        if (bIdx >= 0) {
          bestiary[bIdx] = { ...bestiary[bIdx], victories: bestiary[bIdx].victories + 1 };
        } else {
          bestiary.unshift({
            id: generateId(),
            name: enemy.name,
            ac: enemy.ac,
            damageObserved: `1${enemy.damageDice}`,
            victories: 1,
          });
        }

        if (enemy.lootItem) {
          const lootObj = createItem(enemy.lootItem);
          const addRes = tryAddItemPure(hero.backpack, lootObj);
          if (addRes.overflow) {
            effects.push({ type: 'backpackFull', pendingItem: lootObj, source: 'loot' });
          } else {
            hero.backpack = addRes.backpack;
            effects.push({ type: 'highlightAdded', itemId: addRes.addedId });
            effects.push({ type: 'mobileBadge', tab: 'inventory' });
            messages.push({
              id: generateId(),
              role: 'loot',
              text: `✦ Saque de Combate: ${lootObj.name}`,
              timestamp: Date.now(),
            });
          }
        }

        // Complete first active quest on boss defeat
        if (campaign.localStage === 'boss') {
          const qIdx = quests.findIndex((q) => q.status === 'ativa');
          if (qIdx >= 0) {
            quests[qIdx] = { ...quests[qIdx], status: 'concluida' };
          }
        }

        return {
          ...store,
          campaign: {
            ...campaign,
            hero,
            activeEnemy: null,
            pendingCheck: null,
            bestiary,
            quests,
            messages,
            localStage: campaign.localStage === 'boss' ? 'exploration' : campaign.localStage,
            suggestions: [
              'Investigar os despojos e o local',
              'Fazer Descanso Curto',
              'Abrir Mapa para viajar',
            ],
            lastUpdatedAt: Date.now(),
          },
          effects,
        };
      }

      return {
        ...store,
        campaign: {
          ...campaign,
          activeEnemy: enemy,
          messages,
          lastUpdatedAt: Date.now(),
        },
        effects,
      };
    }

    case 'ENEMY_COUNTER_ATTACK': {
      if (!campaign.activeEnemy) return store;
      const enemy = campaign.activeEnemy;
      const dmg = Math.max(1, rollDie(enemy.damageDice));
      const newHp = clamp(campaign.hero.hp - dmg, 0, campaign.hero.maxHp);
      const effects: SideEffect[] = [{ type: 'sound', cue: 'damageHit' }];
      const messages = [
        ...campaign.messages.map((m) => ({ ...m, isNew: false })),
        {
          id: generateId(),
          role: 'system' as const,
          text: `⚔ Contra-ataque de ${enemy.name}: "${enemy.intent}" (-${dmg} PV).`,
          timestamp: Date.now(),
        },
      ];
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: { ...campaign.hero, hp: newHp },
          messages,
          lastUpdatedAt: Date.now(),
        },
        effects,
      };
    }

    case 'FLEE_COMBAT': {
      if (action.success) {
        return {
          ...store,
          campaign: {
            ...campaign,
            activeEnemy: null,
            activeTacticalBattle: null,
            pendingCheck: null,
            suggestions: [
              'Investigar uma rota alternativa',
              'Esconder-se e observar os arredores',
              'Seguir até o próximo marco',
            ],
            messages: [
              ...campaign.messages,
              {
                id: generateId(),
                role: 'dm',
                text: 'Você se desvencilha das sombras e escapa ileso do combate!',
                timestamp: Date.now(),
                isNew: true,
              },
            ],
            lastUpdatedAt: Date.now(),
          },
          effects: [{ type: 'sound', cue: 'step' }],
        };
      }
      const dmg = campaign.activeEnemy ? Math.max(1, Math.floor(rollDie(campaign.activeEnemy.damageDice) / 2)) : 1;
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: { ...campaign.hero, hp: clamp(campaign.hero.hp - dmg, 0, campaign.hero.maxHp) },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'system',
              text: `Fuga bloqueada! Você sofreu -${dmg} PV ao recuar.`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'damageHit' }],
      };
    }

    case 'ADD_ITEM': {
      const clean = action.name.trim();
      if (!clean) return store;
      const item = createItem(clean, action.overrides);
      return campaignReducer(store, { type: 'ADD_ITEM_OBJECT', item, announce: action.announce });
    }

    case 'ADD_ITEM_OBJECT': {
      const addRes = tryAddItemPure(campaign.hero.backpack, action.item);
      if (addRes.overflow) {
        return {
          ...store,
          effects: [
            {
              type: 'backpackFull',
              pendingItem: action.item,
              source: action.item.customForged ? 'forge' : 'loot',
            },
            {
              type: 'toast',
              kind: 'warning',
              title: 'Mochila Cheia (12/12)',
              message: `Escolha qual item descartar para guardar "${action.item.name}".`,
            },
          ],
        };
      }
      const messages = action.announce
        ? [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'loot' as const,
              text: `✦ Guardado na Mochila: ${action.item.name}${action.item.quantity > 1 ? ` x${action.item.quantity}` : ''}`,
              timestamp: Date.now(),
            },
          ]
        : campaign.messages;

      return {
        ...store,
        campaign: {
          ...campaign,
          hero: { ...campaign.hero, backpack: addRes.backpack },
          messages,
          lastUpdatedAt: Date.now(),
        },
        effects: [
          { type: 'highlightAdded', itemId: addRes.addedId },
          { type: 'highlightEquipped', slot: null },
          { type: 'sound', cue: getItemSoundCue(action.item) },
          { type: 'mobileBadge', tab: 'inventory' },
        ],
      };
    }

    case 'UNEQUIP_SLOT': {
      const item = campaign.hero.equipped[action.slot];
      if (!item) return store;
      const addRes = tryAddItemPure(campaign.hero.backpack, item);
      if (addRes.overflow) {
        return {
          ...store,
          effects: [
            {
              type: 'backpackFull',
              pendingItem: item,
              source: 'unequip',
              unequipSlot: action.slot,
            },
            {
              type: 'toast',
              kind: 'warning',
              title: 'Mochila Cheia (12/12)',
              message: `Escolha um item para substituir ao desequipar "${item.name}".`,
            },
          ],
        };
      }
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: {
            ...campaign.hero,
            equipped: { ...campaign.hero.equipped, [action.slot]: null },
            backpack: addRes.backpack,
          },
          lastUpdatedAt: Date.now(),
        },
        effects: [
          { type: 'highlightAdded', itemId: addRes.addedId },
          { type: 'highlightEquipped', slot: null },
          { type: 'sound', cue: getItemSoundCue(item) },
        ],
      };
    }

    case 'EQUIP_FROM_BAG': {
      const bagIdx = campaign.hero.backpack.findIndex((i) => i.id === action.bagItemId);
      if (bagIdx < 0) return store;
      const item = campaign.hero.backpack[bagIdx];
      const slot = action.targetSlot || item.slot;
      if (!slot || !canEquipInSlot(item, slot)) {
        return {
          ...store,
          effects: [
            {
              type: 'toast',
              kind: 'warning',
              title: 'Slot Incompatível',
              message: `"${item.name}" não pode ser equipado em "${slot || 'nenhum espaço'}".`,
            },
          ],
        };
      }

      const nextBag = [...campaign.hero.backpack];
      nextBag.splice(bagIdx, 1);
      const prevEquipped = campaign.hero.equipped[slot];
      if (prevEquipped) {
        nextBag.unshift(prevEquipped);
      }

      return {
        ...store,
        campaign: {
          ...campaign,
          hero: {
            ...campaign.hero,
            equipped: { ...campaign.hero.equipped, [slot]: item },
            backpack: nextBag,
          },
          lastUpdatedAt: Date.now(),
        },
        effects: [
          { type: 'highlightEquipped', slot },
          { type: 'highlightAdded', itemId: null },
          { type: 'sound', cue: getItemSoundCue(item) },
        ],
      };
    }

    case 'CONSUME_ITEM': {
      const bagIdx = campaign.hero.backpack.findIndex((i) => i.id === action.bagItemId);
      if (bagIdx < 0) return store;
      const item = campaign.hero.backpack[bagIdx];
      const nextBag = [...campaign.hero.backpack];
      if (item.quantity > 1) {
        nextBag[bagIdx] = { ...item, quantity: item.quantity - 1 };
      } else {
        nextBag.splice(bagIdx, 1);
      }

      const heal = item.healAmount || 6;
      const actualHeal = Math.min(campaign.hero.maxHp - campaign.hero.hp, heal);
      const nextHp = campaign.hero.hp + actualHeal;
      const isPotion = item.icon === 'potion';

      return {
        ...store,
        campaign: {
          ...campaign,
          hero: {
            ...campaign.hero,
            hp: nextHp,
            backpack: nextBag,
            deathSaves:
              nextHp > 0 ? { successes: 0, failures: 0, stabilized: false } : campaign.hero.deathSaves,
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'loot',
              text: isPotion
                ? `Você bebeu ${item.name} e recuperou +${actualHeal} PV!`
                : `✦ Você usou ${item.name}.`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: isPotion ? 'potion' : 'step' }],
      };
    }

    case 'DROP_ITEM': {
      const nextBag = campaign.hero.backpack.filter((i) => i.id !== action.bagItemId);
      if (nextBag.length === campaign.hero.backpack.length) return store;
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: { ...campaign.hero, backpack: nextBag },
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'leather' }],
      };
    }

    case 'REPLACE_BACKPACK_ITEM': {
      const nextBag = campaign.hero.backpack.filter((i) => i.id !== action.dropItemId);
      nextBag.unshift(action.incomingItem);
      const nextEquipped = { ...campaign.hero.equipped };
      if (action.source === 'unequip' && action.unequipSlot) {
        nextEquipped[action.unequipSlot] = null;
      }
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: {
            ...campaign.hero,
            equipped: nextEquipped,
            backpack: nextBag.slice(0, MAX_BAG_SLOTS),
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'loot',
              text: `✦ Substituído na Mochila: ${action.incomingItem.name}`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [
          { type: 'highlightAdded', itemId: action.incomingItem.id },
          { type: 'sound', cue: getItemSoundCue(action.incomingItem) },
        ],
      };
    }

    case 'SHARPEN_ITEM': {
      const hero = { ...campaign.hero, equipped: { ...campaign.hero.equipped }, backpack: [...campaign.hero.backpack] };
      const applyEnchant = (it: InventoryItem): InventoryItem => {
        const isWeapon = it.slot === 'melee' || it.slot === 'ranged' || it.atk > 0;
        return {
          ...it,
          durability: it.maxDurability ?? 100,
          enchantment: {
            label: isWeapon ? 'Afiada (+1 ATQ)' : 'Reforçada (+1 CA)',
            atkBonus: isWeapon ? 1 : 0,
            acBonus: isWeapon ? 0 : 1,
            turnsRemaining: 5,
          },
        };
      };
      if (action.isEquipped && action.slot && hero.equipped[action.slot]) {
        hero.equipped[action.slot] = applyEnchant(hero.equipped[action.slot]!);
      } else {
        const idx = hero.backpack.findIndex((i) => i.id === action.itemId);
        if (idx >= 0) hero.backpack[idx] = applyEnchant(hero.backpack[idx]);
      }

      // Consume one whetstone if present
      const stoneIdx = hero.backpack.findIndex((i) => i.icon === 'whetstone');
      if (stoneIdx >= 0) {
        const st = hero.backpack[stoneIdx];
        if (st.quantity > 1) hero.backpack[stoneIdx] = { ...st, quantity: st.quantity - 1 };
        else hero.backpack.splice(stoneIdx, 1);
      }

      return {
        ...store,
        campaign: { ...campaign, hero, lastUpdatedAt: Date.now() },
        effects: [
          { type: 'sound', cue: 'metal' },
          { type: 'toast', kind: 'success', title: 'Item Aprimorado', message: 'Bônus temporário aplicado por 5 turnos!' },
        ],
      };
    }

    case 'EDIT_FORGED_ITEM': {
      const cleanName = action.name.trim();
      if (!cleanName) return store;
      const hero = { ...campaign.hero, equipped: { ...campaign.hero.equipped }, backpack: [...campaign.hero.backpack] };
      if (action.isEquipped && action.slot && hero.equipped[action.slot]) {
        hero.equipped[action.slot] = {
          ...hero.equipped[action.slot]!,
          name: cleanName,
          desc: action.desc.trim() || hero.equipped[action.slot]!.desc,
        };
      } else {
        const idx = hero.backpack.findIndex((i) => i.id === action.itemId);
        if (idx >= 0) {
          hero.backpack[idx] = {
            ...hero.backpack[idx],
            name: cleanName,
            desc: action.desc.trim() || hero.backpack[idx].desc,
          };
        }
      }
      return {
        ...store,
        campaign: { ...campaign, hero, lastUpdatedAt: Date.now() },
        effects: [{ type: 'toast', kind: 'info', title: 'Item Atualizado', message: `"${cleanName}" renomeado com sucesso.` }],
      };
    }

    case 'BUY_ITEM': {
      if (currencyToGoldFloat(campaign.hero.currency) < action.costGold) {
        return {
          ...store,
          effects: [{ type: 'toast', kind: 'warning', title: 'Ouro Insuficiente', message: `Você precisa de ${action.costGold} PO para comprar este item.` }],
        };
      }
      const bought = createItem(action.name, {
        rarity: action.rarity,
        quantity: action.quantity ?? 1,
        value: action.costGold,
        desc: action.desc,
      });
      const addRes = tryAddItemPure(campaign.hero.backpack, bought);
      if (addRes.overflow) {
        return {
          ...store,
          effects: [
            { type: 'backpackFull', pendingItem: bought, source: 'buy' },
            { type: 'toast', kind: 'warning', title: 'Mochila Cheia (12/12)', message: 'Libere espaço antes de comprar.' },
          ],
        };
      }
      const totalCopper = Math.max(
        0,
        Math.round(
          campaign.hero.currency.gold * 100 +
            campaign.hero.currency.silver * 10 +
            campaign.hero.currency.copper -
            action.costGold * 100,
        ),
      );
      const nextCurrency = normalizeCurrency({ gold: 0, silver: 0, copper: totalCopper });

      return {
        ...store,
        campaign: {
          ...campaign,
          hero: {
            ...campaign.hero,
            backpack: addRes.backpack,
            currency: nextCurrency,
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'loot',
              text: `[Ouro] Comprado do Mercador: ${bought.name}${bought.quantity > 1 ? ` x${bought.quantity}` : ''} (-${action.costGold} PO).`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [
          { type: 'sound', cue: 'coins' },
          { type: 'highlightAdded', itemId: addRes.addedId },
        ],
      };
    }

    case 'SELL_ITEM': {
      const idx = campaign.hero.backpack.findIndex((i) => i.id === action.bagItemId);
      if (idx < 0) return store;
      const item = campaign.hero.backpack[idx];
      const gain = getSellValueGold(item);
      const nextBag = [...campaign.hero.backpack];
      if (item.quantity > 1 && item.stackable) {
        nextBag[idx] = { ...item, quantity: item.quantity - 1 };
      } else {
        nextBag.splice(idx, 1);
      }
      const nextCurrency = normalizeCurrency({
        ...campaign.hero.currency,
        gold: campaign.hero.currency.gold + gain,
      });

      return {
        ...store,
        campaign: {
          ...campaign,
          hero: { ...campaign.hero, backpack: nextBag, currency: nextCurrency },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'loot',
              text: `[Ouro] Vendido: ${item.name} (+${gain} PO).`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'coins' }],
      };
    }

    case 'REST_SHORT': {
      if (campaign.activeEnemy) {
        return {
          ...store,
          effects: [{ type: 'toast', kind: 'warning', title: 'Em Combate!', message: 'Não é possível descansar com um inimigo ativo.' }],
        };
      }
      const archLow = (campaign.hero.archetype || '').toLowerCase();
      const shortRestDie = /b[aá]rbar/.test(archLow)
        ? 'd12'
        : /guerreir|paladin|patrulh|arqueir/.test(archLow)
          ? 'd10'
          : /mago|maga|feiticeir/.test(archLow)
            ? 'd6'
            : 'd8';
      const healRoll = rollDie(shortRestDie) + Math.max(0, statMod(campaign.hero.stats.CON));
      const actual = Math.min(campaign.hero.maxHp - campaign.hero.hp, healRoll);
      const ability = campaign.hero.classAbility
        ? {
            ...campaign.hero.classAbility,
            charges:
              campaign.hero.classAbility.restType === 'short'
                ? campaign.hero.classAbility.maxCharges
                : campaign.hero.classAbility.charges,
          }
        : null;
      const isWarlock = /bruxo/i.test(campaign.hero.archetype || '');
      const restoredSlots =
        isWarlock && campaign.hero.spellSlots
          ? Object.fromEntries(
              Object.entries(campaign.hero.spellSlots).map(([k, v]) => [k, { ...v, used: 0 }]),
            )
          : campaign.hero.spellSlots;
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: {
            ...campaign.hero,
            hp: campaign.hero.hp + actual,
            secondWindUsed: false,
            classAbility: ability,
            spellSlots: restoredSlots,
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'dm',
              text: `Você faz um **Descanso Curto** junto à fogueira, recuperando **+${actual} PV** (1d6+CON) e retomando o fôlego.`,
              timestamp: Date.now(),
              isNew: true,
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [
          { type: 'sound', cue: 'potion' },
          { type: 'toast', kind: 'success', title: 'Descanso Curto', message: `+${actual} PV recuperados.` },
        ],
      };
    }

    case 'REST_LONG': {
      if (campaign.activeEnemy) {
        return {
          ...store,
          effects: [{ type: 'toast', kind: 'warning', title: 'Em Combate!', message: 'Derrote ou fuja do inimigo antes de acampar.' }],
        };
      }
      const nextTime = advanceWorldTime(campaign.worldTime, 2);
      const ability = campaign.hero.classAbility
        ? { ...campaign.hero.classAbility, charges: campaign.hero.classAbility.maxCharges }
        : null;
      const clearedConditions = campaign.hero.conditions.filter((c) => c.type === 'abencoado');
      const prevBonusMaxHp = campaign.hero.campBuffEffect?.bonusMaxHp || 0;
      const restoredMaxHp = Math.max(1, campaign.hero.maxHp - prevBonusMaxHp);
      const restoredAllSlots = campaign.hero.spellSlots
        ? Object.fromEntries(
            Object.entries(campaign.hero.spellSlots).map(([k, v]) => [k, { ...v, used: 0 }]),
          )
        : undefined;
      return {
        ...store,
        campaign: {
          ...campaign,
          worldTime: nextTime,
          hero: {
            ...campaign.hero,
            maxHp: restoredMaxHp,
            hp: restoredMaxHp,
            tempHp: 0,
            campBuff: null,
            campBuffEffect: null,
            secondWindUsed: false,
            rageActive: false,
            rageTurnsLeft: 0,
            ragesRemaining: campaign.hero.ragesMax ?? campaign.hero.ragesRemaining,
            conditions: clearedConditions,
            deathSaves: { successes: 0, failures: 0, stabilized: false },
            classAbility: ability,
            spellSlots: restoredAllSlots,
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'dm',
              text: `Após um **Descanso Longo**, você desperta no período da **${nextTime}** com vitalidade plena (**${restoredMaxHp}/${restoredMaxHp} PV**) e habilidades renovadas.`,
              timestamp: Date.now(),
              isNew: true,
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [
          { type: 'sound', cue: 'fanfare' },
          { type: 'toast', kind: 'success', title: 'Descanso Longo', message: `Vitalidade restaurada! Agora é ${nextTime}.` },
        ],
      };
    }

    case 'USE_CLASS_ABILITY': {
      const ab = campaign.hero.classAbility;
      if (!ab || ab.charges <= 0) {
        return {
          ...store,
          effects: [{ type: 'toast', kind: 'warning', title: 'Habilidade Esgotada', message: 'Descanse para recarregar sua habilidade de classe.' }],
        };
      }
      if (
        campaign.activeTacticalBattle?.active &&
        campaign.activeTacticalBattle.bonusActionAvailable === false
      ) {
        return {
          ...store,
          effects: [
            {
              type: 'toast',
              kind: 'warning',
              title: 'Ação Bônus Esgotada',
              message: 'Encerre o turno na Arena Tática antes de usar outra habilidade de classe.',
            },
          ],
        };
      }
      const nextTacticalAfterAbility = campaign.activeTacticalBattle?.active
        ? { ...campaign.activeTacticalBattle, bonusActionAvailable: false }
        : campaign.activeTacticalBattle;
      let hero: Hero = {
        ...campaign.hero,
        classAbility: { ...ab, charges: ab.charges - 1 },
        classResource: Math.max(0, (campaign.hero.classResource ?? 0) - 1),
        conditions: [...campaign.hero.conditions],
      };
      let activeEnemy = campaign.activeEnemy ? { ...campaign.activeEnemy } : null;
      let buff = campaign.abilityBuffActive;
      let extraText = '';
      const effects: SideEffect[] = [{ type: 'sound', cue: 'crit' }];

      if (ab.effectType === 'attack_buff') {
        buff = { atkBonus: 2, acBonus: 0, advantage: true, turns: 2 };
        extraText = 'Você ganha **Vantagem** e **+2** nos próximos ataques!';
      } else if (ab.effectType === 'defense_buff') {
        hero.hp = clamp(hero.hp + 3, 0, hero.maxHp);
        hero.conditions.push({
          id: generateId(),
          type: 'abencoado',
          label: 'Abençoado',
          turnsRemaining: 3,
          description: '+1 CA e +2 em testes.',
        });
        extraText = 'Você ergue sua guarda (**+3 PV** e **Abençoado** por 3 turnos)!';
      } else if (ab.effectType === 'heal') {
        const healAmt = 6;
        hero.hp = clamp(hero.hp + healAmt, 0, hero.maxHp);
        hero.conditions = hero.conditions.filter((c) => c.type !== 'envenenado' && c.type !== 'sangrando');
        extraText = `Uma luz restauradora cura **+${healAmt} PV** e purifica ferimentos!`;
        effects.push({ type: 'sound', cue: 'potion' });
      } else if (ab.effectType === 'stealth') {
        hero.conditions.push({
          id: generateId(),
          type: 'furtivo',
          label: 'Furtivo',
          turnsRemaining: 2,
          description: 'Vantagem no próximo ataque/teste.',
        });
        buff = { atkBonus: 2, acBonus: 0, advantage: true, turns: 1 };
        extraText = 'Você desaparece nas sombras (**Furtivo** e **+2** no próximo golpe)!';
      } else if (ab.effectType === 'arcane_burst') {
        const intMod = Math.max(1, statMod(hero.stats.INT));
        const dmg = rollDie('d8') + intMod;
        if (activeEnemy) {
          activeEnemy.hp = Math.max(0, activeEnemy.hp - dmg);
          extraText = `Uma **Seta Rúnica** acerta **${activeEnemy.name}** causando **${dmg}** de dano arcano!`;
          if (activeEnemy.hp <= 0) {
            const defeated = activeEnemy;
            const xpRes = applyXpGain(hero, defeated.xpReward);
            hero = xpRes.hero;
            hero.currency = normalizeCurrency({
              ...hero.currency,
              gold: hero.currency.gold + defeated.goldReward,
            });
            extraText += ` **${defeated.name}** foi derrotado (+${defeated.xpReward} XP, +${defeated.goldReward} PO)!`;
            activeEnemy = null;
          }
        } else {
          buff = { atkBonus: 3, acBonus: 0, advantage: false, turns: 2 };
          extraText = 'Energia arcana envolve suas mãos (**+3** nos próximos testes de ataque).';
        }
      } else if (ab.effectType === 'inspire') {
        hero.hp = clamp(hero.hp + 3, 0, hero.maxHp);
        buff = { atkBonus: 2, acBonus: 0, advantage: true, turns: 2 };
        extraText = 'Sua melodia inspira coragem (**+3 PV**, **Vantagem** e **+2**)!';
      }

      return {
        ...store,
        campaign: {
          ...campaign,
          hero,
          activeEnemy,
          activeTacticalBattle: nextTacticalAfterAbility,
          abilityBuffActive: buff,
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'dm',
              text: `✦ **${ab.name}!** ${extraText}`,
              timestamp: Date.now(),
              isNew: true,
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects,
      };
    }

    case 'APPLY_LEVEL_UP': {
      if (campaign.hero.pendingLevelUps <= 0) return store;
      const newLevel = campaign.hero.level + 1;
      const hpBoost = 4 + Math.max(1, statMod(campaign.hero.stats.CON));
      const newMaxHp = campaign.hero.maxHp + hpBoost;
      const newStats = {
        ...campaign.hero.stats,
        [action.stat]: Math.min(20, campaign.hero.stats[action.stat] + 1),
      };
      const prevMulticlass = campaign.hero.multiclassLevels || {};
      const nextMulticlass = action.multiclassId
        ? {
            ...prevMulticlass,
            [action.multiclassId]: (prevMulticlass[action.multiclassId] || 0) + 1,
          }
        : prevMulticlass;
      const nextSpellSlots =
        action.multiclassId === 'wizard' ||
        action.multiclassId === 'sorcerer' ||
        action.multiclassId === 'cleric' ||
        action.multiclassId === 'druid' ||
        action.multiclassId === 'bard'
          ? {
              ...(campaign.hero.spellSlots || {}),
              1: {
                used: campaign.hero.spellSlots?.[1]?.used || 0,
                max: Math.max(2, (campaign.hero.spellSlots?.[1]?.max || 0) + 1),
              },
            }
          : campaign.hero.spellSlots;
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: {
            ...campaign.hero,
            level: newLevel,
            maxHp: newMaxHp,
            hp: Math.min(newMaxHp, campaign.hero.hp + hpBoost),
            stats: newStats,
            talentPoints: (campaign.hero.talentPoints || 0) + 1,
            multiclassLevels: action.multiclassId ? nextMulticlass : campaign.hero.multiclassLevels,
            spellSlots: nextSpellSlots,
            pendingLevelUps: Math.max(0, campaign.hero.pendingLevelUps - 1),
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'loot',
              text: `★ Nível ${newLevel} alcançado! +${hpBoost} PV máximos, +1 Ponto de Talento e +1 em ${action.stat}${action.multiclassId ? ` (Multiclasse: ${action.multiclassId})` : ''}.`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'fanfare' }],
      };
    }

    case 'APPLY_COOK_BUFF': {
      const prevBonus = campaign.hero.campBuffEffect?.bonusMaxHp || 0;
      const newBonus = action.bonusMaxHp || 0;
      const nextMaxHp = Math.max(1, campaign.hero.maxHp - prevBonus + newBonus);
      const nextHp = clamp(campaign.hero.hp + action.heal + Math.max(0, newBonus - prevBonus), 0, nextMaxHp);
      const nextTempHp = Math.max(campaign.hero.tempHp || 0, action.tempHp || 0);
      const prov = campaign.materials?.provisoes || campaign.materials?.['Provisões'] || 0;
      const goldCost = action.useGoldCost ?? 5;
      if (prov <= 0 && campaign.hero.currency.gold < goldCost) {
        return {
          ...store,
          effects: [{ type: 'toast', kind: 'warning', title: 'Recursos Insuficientes', message: `Você precisa de 1 Provisão ou ${goldCost} PO.` }],
        };
      }
      const nextMats =
        prov > 0
          ? {
              ...(campaign.materials || {}),
              provisoes: Math.max(0, (campaign.materials?.provisoes || 0) - 1),
            }
          : campaign.materials;
      const nextGold =
        prov > 0 ? campaign.hero.currency.gold : Math.max(0, campaign.hero.currency.gold - goldCost);
      return {
        ...store,
        campaign: {
          ...campaign,
          materials: nextMats,
          hero: {
            ...campaign.hero,
            maxHp: nextMaxHp,
            hp: nextHp,
            tempHp: nextTempHp,
            campBuff: action.buffLabel,
            campBuffEffect: {
              label: action.buffLabel,
              bonusMaxHp: newBonus,
              tempHp: action.tempHp,
              saveConBonus: action.saveConBonus,
              perceptionAdv: action.perceptionAdv,
            },
            currency: { ...campaign.hero.currency, gold: nextGold },
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'system',
              text: `Refeição preparada na fogueira: ${action.buffLabel} (+${action.heal} PV${newBonus ? `, +${newBonus} PV Máx` : ''}${action.tempHp ? `, +${action.tempHp} PV Temp.` : ''}).`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'potion' }],
      };
    }

    case 'COLLECT_MAP_NODE': {
      const collected = campaign.collectedNodeIds || [];
      if (collected.includes(action.nodeId)) return store;
      return {
        ...store,
        campaign: {
          ...campaign,
          collectedNodeIds: [...collected, action.nodeId],
          materials: {
            ...(campaign.materials || {}),
            [action.material]: (campaign.materials?.[action.material] || 0) + action.qty,
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'loot',
              text: action.note,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'coins' }],
      };
    }

    case 'ACCEPT_CONTRACT': {
      const active = campaign.activeContracts || [];
      if (active.includes(action.contractId)) return store;
      return {
        ...store,
        campaign: {
          ...campaign,
          activeContracts: [...active, action.contractId],
          contractProgress: {
            ...(campaign.contractProgress || {}),
            [action.contractId]: action.acceptedAtDefeated,
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'system',
              text: `Contrato aceito na Guilda: ${action.title}.`,
              timestamp: Date.now(),
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'pageTurn' }],
      };
    }

    case 'TRACK_CONTRACT':
      return {
        ...store,
        campaign: {
          ...campaign,
          trackedContractId: action.contractId,
          lastUpdatedAt: Date.now(),
        },
      };

    case 'CLAIM_CONTRACT_REWARD': {
      const completed = campaign.completedContracts || [];
      if (completed.includes(action.contractId)) return store;
      if (action.contractId === 'bounty_bandits') {
        const baseline = campaign.contractProgress?.[action.contractId] ?? 0;
        const defeatedSince = Math.max(0, (campaign.enemiesDefeated || 0) - baseline);
        if (defeatedSince < 3) {
          return {
            ...store,
            effects: [
              {
                type: 'toast',
                kind: 'warning',
                title: 'Contrato Incompleto',
                message: `Derrote ${3 - defeatedSince} bandido(s) restante(s) antes de entregar (${defeatedSince}/3).`,
              },
            ],
          };
        }
      }
      const active = (campaign.activeContracts || []).filter((id) => id !== action.contractId);
      const xpRes = applyXpGain(campaign.hero, action.rewardXp);
      const facRep = {
        guarda: 50,
        guilda: 50,
        arcano: 50,
        sombras: 30,
        ...(campaign.factionReputation || {}),
      };
      if (action.factionId) {
        facRep[action.factionId] = clamp(facRep[action.factionId] + 10, -100, 100);
      }
      return {
        ...store,
        campaign: {
          ...campaign,
          activeContracts: active,
          completedContracts: [...completed, action.contractId],
          trackedContractId:
            campaign.trackedContractId === action.contractId ? null : campaign.trackedContractId,
          factionReputation: facRep,
          hero: {
            ...xpRes.hero,
            currency: normalizeCurrency({
              ...xpRes.hero.currency,
              gold: xpRes.hero.currency.gold + action.rewardGold,
            }),
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'dm',
              text: `Contrato **${action.title}** concluído e selado pela Guilda! Você recebe **+${action.rewardGold} PO** e **+${action.rewardXp} XP** — e seu nome ganha força nas ruas da cidade.`,
              timestamp: Date.now(),
              isNew: true,
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'fanfare' }],
      };
    }

    case 'RECORD_CONSEQUENCE_FLAG': {
      const flags = campaign.consequenceFlags || [];
      const nextFlags = flags.includes(action.flag) ? flags : [...flags, action.flag];
      const facRep = {
        guarda: 50,
        guilda: 50,
        arcano: 50,
        sombras: 30,
        ...(campaign.factionReputation || {}),
      };
      if (action.factionId && action.repDelta) {
        facRep[action.factionId] = clamp(facRep[action.factionId] + action.repDelta, -100, 100);
      }
      return {
        ...store,
        campaign: {
          ...campaign,
          consequenceFlags: nextFlags,
          factionReputation: facRep,
          lastUpdatedAt: Date.now(),
        },
      };
    }

    case 'RECORD_DEATH_SAVE': {
      const ds = { ...campaign.hero.deathSaves };
      let hp = campaign.hero.hp;
      let heroFallen = campaign.heroFallen;
      const effects: SideEffect[] = [];
      let text = '';

      if (action.raw === 20) {
        hp = 1;
        ds.successes = 0;
        ds.failures = 0;
        ds.stabilized = true;
        text = '✦ **20 Natural contra a Morte!** Você recobra a consciência com 1 PV!';
        effects.push({ type: 'sound', cue: 'crit' });
      } else if (action.raw === 1) {
        ds.failures = Math.min(3, ds.failures + 2);
        text = `**1 Natural!** Duas falhas contra a morte (${ds.failures}/3).`;
        effects.push({ type: 'sound', cue: 'fail' });
      } else if (action.raw >= 10) {
        ds.successes = Math.min(3, ds.successes + 1);
        text = `✦ Sucesso contra a morte (${ds.successes}/3).`;
        effects.push({ type: 'sound', cue: 'success' });
      } else {
        ds.failures = Math.min(3, ds.failures + 1);
        text = `✖ Falha contra a morte (${ds.failures}/3).`;
        effects.push({ type: 'sound', cue: 'fail' });
      }

      if (ds.successes >= 3) {
        hp = 1;
        ds.stabilized = true;
        ds.successes = 0;
        ds.failures = 0;
        text += ' Você se estabiliza e desperta com 1 PV!';
      } else if (ds.failures >= 3) {
        heroFallen = true;
        text += ' Seu herói caiu em combate.';
      }

      return {
        ...store,
        campaign: {
          ...campaign,
          hero: { ...campaign.hero, hp, deathSaves: ds },
          heroFallen,
          messages: [
            ...campaign.messages,
            { id: generateId(), role: 'system', text, timestamp: Date.now() },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects,
      };
    }

    case 'WAKE_AT_CAMP': {
      const goldPenalty = Math.floor(campaign.hero.currency.gold * 0.25);
      const nextCurrency = normalizeCurrency({
        ...campaign.hero.currency,
        gold: Math.max(0, campaign.hero.currency.gold - goldPenalty),
      });
      const recoveredHp = Math.max(1, Math.ceil(campaign.hero.maxHp * 0.5));
      const nextTime = advanceWorldTime(campaign.worldTime, 2);
      return {
        ...store,
        campaign: {
          ...campaign,
          heroFallen: false,
          activeEnemy: null,
          activeTacticalBattle: null,
          pendingCheck: null,
          worldTime: nextTime,
          hero: {
            ...campaign.hero,
            hp: recoveredHp,
            currency: nextCurrency,
            deathSaves: { successes: 0, failures: 0, stabilized: false },
            conditions: [],
          },
          messages: [
            ...campaign.messages,
            {
              id: generateId(),
              role: 'dm',
              text: `Você desperta em um **acampamento improvável** no período da **${nextTime}**, com **${recoveredHp} PV**. Viajantes o resgataram, mas **${goldPenalty} PO** ficaram pelo caminho.`,
              timestamp: Date.now(),
              isNew: true,
            },
          ],
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'pageTurn' }],
      };
    }

    case 'UNDO_TURN': {
      if (undoStack.length === 0) return store;
      const [previous, ...rest] = undoStack;
      return {
        campaign: { ...previous, lastUpdatedAt: Date.now() },
        undoStack: rest,
        effects: [{ type: 'toast', kind: 'info', title: 'Turno Desfeito', message: 'A crônica retornou ao estado anterior.' }],
      };
    }

    case 'PREPARE_REGENERATE': {
      const msgs = [...campaign.messages];
      if (msgs.length > 0 && msgs[msgs.length - 1].role === 'dm') {
        msgs.pop();
      }
      return {
        ...store,
        campaign: {
          ...campaign,
          messages: msgs,
          lastUpdatedAt: Date.now(),
        },
      };
    }

    case 'TRAVEL_TO_NODE': {
      const target = campaign.mapNodes.find((n) => n.id === action.nodeId);
      if (!target || target.status === 'locked') return store;
      const nextNodes: MapNode[] = campaign.mapNodes.map((n) => {
        if (n.id === action.nodeId) return { ...n, status: 'current' };
        if (n.status === 'current') return { ...n, status: 'discovered' };
        if (target.connections.includes(n.id) && n.status === 'locked') {
          return { ...n, status: 'discovered' };
        }
        return n;
      });
      return {
        ...store,
        campaign: {
          ...campaign,
          mapNodes: nextNodes,
          worldTime: advanceWorldTime(campaign.worldTime, 1),
          lastUpdatedAt: Date.now(),
        },
        effects: [{ type: 'sound', cue: 'step' }],
      };
    }

    case 'ADD_QUEST': {
      if (!action.title.trim()) return store;
      return {
        ...store,
        campaign: {
          ...campaign,
          quests: [
            {
              id: generateId(),
              title: action.title.trim(),
              description: action.description.trim() || 'Objetivo adicionado pelo jogador.',
              status: 'ativa',
              xpReward: 50,
            },
            ...campaign.quests,
          ],
          lastUpdatedAt: Date.now(),
        },
      };
    }

    case 'UPDATE_QUEST_STATUS': {
      const effects: SideEffect[] =
        action.status === 'concluida' ? [{ type: 'sound', cue: 'fanfare' }] : [];
      return {
        ...store,
        campaign: {
          ...campaign,
          quests: campaign.quests.map((q) =>
            q.id === action.questId ? { ...q, status: action.status } : q,
          ),
          lastUpdatedAt: Date.now(),
        },
        effects,
      };
    }

    case 'ADD_NPC': {
      if (!action.name.trim()) return store;
      return {
        ...store,
        campaign: {
          ...campaign,
          npcs: [
            {
              id: generateId(),
              name: action.name.trim(),
              role: action.role.trim() || 'Viajante',
              relation: action.relation,
              location: action.location.trim() || campaign.title,
            },
            ...campaign.npcs,
          ],
          lastUpdatedAt: Date.now(),
        },
      };
    }

    case 'ADD_NOTE': {
      if (!action.title.trim() && !action.body.trim()) return store;
      const note: PersonalNote = {
        id: generateId(),
        title: action.title.trim() || 'Anotação',
        body: action.body.trim(),
        updatedAt: Date.now(),
      };
      return {
        ...store,
        campaign: {
          ...campaign,
          notes: [note, ...campaign.notes],
          lastUpdatedAt: Date.now(),
        },
      };
    }

    case 'UPDATE_NOTE':
      return {
        ...store,
        campaign: {
          ...campaign,
          notes: campaign.notes.map((n) =>
            n.id === action.noteId
              ? { ...n, title: action.title.trim() || n.title, body: action.body, updatedAt: Date.now() }
              : n,
          ),
          lastUpdatedAt: Date.now(),
        },
      };

    case 'DELETE_NOTE':
      return {
        ...store,
        campaign: {
          ...campaign,
          notes: campaign.notes.filter((n) => n.id !== action.noteId),
          lastUpdatedAt: Date.now(),
        },
      };

    case 'SET_HERO_PORTRAIT':
      return {
        ...store,
        campaign: {
          ...campaign,
          hero: { ...campaign.hero, portraitUrl: action.portraitUrl },
          lastUpdatedAt: Date.now(),
        },
      };

    default:
      return store;
  }
}

export function useCampaignReducer(initialCampaign?: CampaignState | (() => CampaignState)) {
  return useReducer(campaignReducer, undefined, () => ({
    campaign:
      typeof initialCampaign === 'function'
        ? initialCampaign()
        : initialCampaign || createCampaignState(),
    undoStack: [],
    effects: [],
  }));
}
