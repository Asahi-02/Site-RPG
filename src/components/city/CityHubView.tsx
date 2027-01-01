import { useState } from 'react';
import { BAG_EXPANSION_TIERS, CRAFTING_RECIPES, ITEM_SETS, MATERIAL_CATALOG, RUNES_CATALOG } from '../../data/crafting';
import { INITIAL_CONTRACTS, INITIAL_FACTIONS, TAVERN_RUMORS } from '../../data/worldContent';
import { statMod } from '../../data/items';
import { rollDie } from '../../data/rules';
import { PORTRAIT_ART } from '../../utils/assets';
import type { CampaignState, InventoryItem } from '../../types/rpg';

interface CityHubViewProps {
  state: CampaignState;
  villageLevel: number;
  onSpendGold: (amount: number, reason: string) => boolean;
  onEarnGold: (amount: number, reason: string) => void;
  onAddCraftedItem: (itemName: string, qty?: number) => void;
  onConsumeMaterial: (name: string, qty: number) => void;
  onApplyRune: (itemId: string, label: string, atk: number, ac: number) => void;
  onDismantleItem: (item: InventoryItem) => void;
  onTempleHeal: () => void;
  onRespecTalents: () => void;
  onInvestVillage: () => void;
  onTavernWin: () => void;
  onUpgradeItem?: (itemId: string) => void;
  onExpandBag?: (capacity: number, costGold: number) => void;
  onBuybackItem?: (item: InventoryItem, price: number) => void;
  onTurnInTrophy?: (trophyName: string) => void;
  onReturnExploration: () => void;
  onLogMessage: (text: string) => void;
  onAcceptContract?: (contractId: string, title: string, acceptedAtDefeated: number) => void;
  onTrackContract?: (contractId: string | null) => void;
  onClaimContract?: (contractId: string, title: string, rewardGold: number, rewardXp: number, factionId?: 'guarda' | 'guilda' | 'arcano' | 'sombras') => void;
}

export function CityHubView({
  state,
  villageLevel,
  onSpendGold,
  onEarnGold,
  onAddCraftedItem,
  onConsumeMaterial,
  onApplyRune,
  onDismantleItem,
  onTempleHeal,
  onRespecTalents,
  onInvestVillage,
  onTavernWin,
  onUpgradeItem,
  onExpandBag,
  onBuybackItem,
  onTurnInTrophy,
  onReturnExploration,
  onLogMessage,
  onAcceptContract,
  onTrackContract,
  onClaimContract,
}: CityHubViewProps) {
  const [tab, setTab] = useState<'tavern' | 'forge' | 'alchemy' | 'market' | 'contracts' | 'temple'>('tavern');
  const [wager, setWager] = useState(10);
  const [diceMsg, setDiceMsg] = useState<string | null>(null);
  const activeContracts = state.activeContracts || [];
  const completedContracts = state.completedContracts || [];
  const contractProgress = state.contractProgress || {};
  const trackedContractId = state.trackedContractId || null;
  const contracts = INITIAL_CONTRACTS.map((ct) => {
    const status: 'disponivel' | 'ativo' | 'concluido' = completedContracts.includes(ct.id)
      ? 'concluido'
      : activeContracts.includes(ct.id)
        ? 'ativo'
        : 'disponivel';
    const acceptedAtDefeated = contractProgress[ct.id] ?? 0;
    const targetKills = ct.id === 'bounty_bandits' ? 3 : ct.id === 'bounty_crypt' ? 1 : 0;
    const progress =
      targetKills > 0
        ? Math.max(0, Math.min(targetKills, (state.enemiesDefeated || 0) - acceptedAtDefeated))
        : status === 'ativo'
          ? 1
          : 0;
    return { ...ct, status, acceptedAtDefeated, targetKills, progress };
  });
  const [discountPct, setDiscountPct] = useState(0);
  const [cityNotice, setCityNotice] = useState<string | null>(null);
  const [loanDebt, setLoanDebt] = useState(state.loanBalance || 0);
  const [cart, setCart] = useState<Array<{ id: string; name: string; cost: number }>>([]);
  const [barterItemId, setBarterItemId] = useState<string>('');
  const [auctionBid, setAuctionBid] = useState(45);
  const [auctionWon, setAuctionWon] = useState(false);

  const marketCatalog = [
    { id: 'mkt_pot', name: 'Poção de Cura Simples', cost: 15 },
    { id: 'mkt_elixir', name: 'Elixir Maior de Vitalidade', cost: 32 },
    { id: 'mkt_antidote', name: 'Antídoto Herbal', cost: 12 },
    { id: 'mkt_stone', name: 'Pedra de Amolar', cost: 14 },
    { id: 'mkt_ring', name: 'Anel do Guardião', cost: 75 },
  ];
  const buybackItems = state.buyback || [];
  const trophies = state.trophies || [];
  const curBagCap = state.hero.bagCapacity || 12;
  const nextBagTier = BAG_EXPANSION_TIERS.find((t) => t.capacity > curBagCap) || null;
  const heroEquippedCount = Object.values(state.hero.equipped).filter(Boolean).length;
  const localRumors = TAVERN_RUMORS.slice(0, 3);

  const materials = state.materials || {};
  const isNight = state.worldTime === 'Noite';
  const honor = state.reputation?.honra ?? 50;
  const fear = state.reputation?.temor ?? 20;
  const guildRep = state.factionReputation?.guilda ?? 50;
  const guardRep = state.factionReputation?.guarda ?? 50;
  const bossesDown = state.bossesDefeatedCount ?? 0;
  // Unified tiered reputation + haggle discount across ALL city tabs (MARINA-08)
  const repBonusPct = guildRep >= 80 ? 30 : guildRep >= 65 ? 20 : guildRep >= 55 ? 10 : 0;
  const effectiveDiscountPct = Math.min(35, Math.max(discountPct, repBonusPct));
  const priceWithDiscount = (base: number) =>
    effectiveDiscountPct > 0 ? Math.max(1, Math.round(base * (1 - effectiveDiscountPct / 100))) : base;
  const honorTempleDiscount = guardRep >= 65 || honor >= 65 ? 12 : 15;
  const finalTempleCost = priceWithDiscount(honorTempleDiscount);
  const weatherLine =
    state.weather === 'Tempestade'
      ? 'Chuva forte lá fora, moedas na mesa.'
      : state.weather === 'Nevoeiro'
        ? 'Névoa espessa cobre a estrada lá fora.'
        : state.weather === 'Neve'
          ? 'O frio e a neve apertam lá fora — aproxime-se da lareira.'
          : isNight
            ? 'Noite estrelada e céu limpo lá fora.'
            : 'Sol claro e movimento tranquilo na praça lá fora.';

  const MERCHANT_NPCS = {
    tavern: {
      name: 'Marta Cinza-Velha',
      role: 'Estalajadeira',
      portrait: PORTRAIT_ART.clericBard,
      line:
        bossesDown > 0
          ? '“Sua fama chegou antes da poeira da estrada! Hoje o primeiro copo vai por minha conta.”'
          : fear >= 50
            ? '“Fale baixo neste salão… ouvi dizer que você não poupa quem atravessa seu caminho.”'
            : `“${weatherLine} Que notícias traz de Valedor?”`,
    },
    forge: {
      name: 'Doran Forja-Negra',
      role: 'Ferreiro Anão',
      portrait: PORTRAIT_ART.dwarfWarrior,
      line:
        honor >= 65
          ? '“Um herói de palavra merece aço sem trinca. Dê-me ferro bruto e farei milagres.”'
          : '“Não desperdice meu tempo com lâminas cegas. Trouxe minério ou ouro?”',
    },
    alchemy: {
      name: 'Selene Musgo-Verde',
      role: 'Alquimista',
      portrait: PORTRAIT_ART.humanMage,
      line:
        isNight
          ? '“À noite as raízes lunares brilham mais forte. Olhe os elixires com calma.”'
          : '“Cuidado com o frasco âmbar — já vi um mercador perder as sobrancelhas hoje.”',
    },
    market: {
      name: 'Bram, o Mercador',
      role: 'Comerciante Itinerante',
      portrait: PORTRAIT_ART.humanWarrior,
      line:
        effectiveDiscountPct > 0
          ? `“Maldito carisma… leve seus -${effectiveDiscountPct}% de desconto antes que eu mude de ideia!”`
          : bossesDown > 0
            ? '“Ouvi sobre sua vitória na ponte! Quer trocar algum troféu raro?”'
            : '“Tudo que um viajante precisa — por um preço justo, claro.”',
    },
    contracts: {
      name: 'Vesper, o Escrivão',
      role: 'Guarda da Guilda',
      portrait: PORTRAIT_ART.elfRanger,
      line:
        bossesDown > 0
          ? '“Os quadros foram atualizados após sua caçada. Novos contratos esperam!”'
          : '“Escolha com cuidado. A Guilda só paga por serviço concluído após o selo.”',
    },
    temple: {
      name: 'Irmão Aldous',
      role: 'Sacerdote do Sol',
      portrait: PORTRAIT_ART.dwarfMage,
      line:
        honor >= 65 || guardRep >= 65
          ? '“A luz reconhece sua honra. Concedo-lhe nossa bênção com tarifa reduzida.”'
          : '“Ferimentos do corpo e dívidas da alma: o templo tem remédio para ambos.”',
    },
  } as const;
  const activeNpc = MERCHANT_NPCS[tab];
  const dynamicRumors = [
    ...(bossesDown > 0
      ? [`Dizem que o chefe de ${state.title} caiu e um despacho aponta novos segredos além da ponte!`]
      : []),
    ...(isNight ? ['Vozes na viela juram que o Mercado Negro trouxe uma relíquia rara esta noite.'] : []),
    ...localRumors,
  ].slice(0, 3);

  const notify = (msg: string) => {
    setCityNotice(msg);
    onLogMessage(msg);
  };

  const playKingsDice = () => {
    if (!onSpendGold(wager, 'Aposta nos Dados do Rei')) {
      setDiceMsg('Ouro insuficiente para esta aposta.');
      return;
    }
    const playerSum = rollDie('d6') + rollDie('d6');
    const houseSum = rollDie('d6') + rollDie('d6');
    if (playerSum >= houseSum) {
      const prize = wager * 2;
      onEarnGold(prize, 'Vitória nos Dados do Rei');
      setDiceMsg(`Você tirou ${playerSum} vs Casa ${houseSum}! Ganhou ${prize} PO!`);
      onTavernWin();
    } else {
      setDiceMsg(`Você tirou ${playerSum} vs Casa ${houseSum}. A taverna levou ${wager} PO.`);
    }
  };

  const tryHaggle = () => {
    const r = rollDie('d20') + statMod(state.hero.stats.CAR);
    if (r >= 13) {
      setDiscountPct(20);
      notify(`Barganha bem-sucedida (${r})! Você conseguiu 20% de desconto na cidade!`);
    } else {
      setDiscountPct(0);
      notify(`O mercador apenas riu da proposta (${r}). Preços normais.`);
    }
  };

  const craftItem = (rec: (typeof CRAFTING_RECIPES)[number]) => {
    for (const [mat, req] of Object.entries(rec.materials)) {
      if ((materials[mat] || 0) < req) {
        notify(`Faltam materiais: precisa de ${req}x ${mat}.`);
        return;
      }
    }
    for (const [mat, req] of Object.entries(rec.materials)) {
      onConsumeMaterial(mat, req);
    }
    onAddCraftedItem(rec.resultItem, rec.resultQty || 1);
    notify(`Forjado/Preparado com sucesso: ${rec.resultItem}!`);
  };

  const equippedItems = Object.values(state.hero.equipped).filter(
    (x): x is InventoryItem => Boolean(x),
  );

  return (
    <div className="ornate-frame flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto rounded-lg bg-[var(--bg-scroll)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-faint)] pb-2.5">
        <div>
          <span className="font-heading text-[10px] tracking-[0.16em] uppercase text-[var(--border-brass-bright)]">
            ❖ Cidadela & Comércio • Vila Nível {villageLevel} ❖
          </span>
          <h3 className="font-display text-base leading-tight text-[var(--text-ink)] sm:text-xl">
            Praça do Mercado &amp; Serviços
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={tryHaggle}
            className="font-heading cursor-pointer rounded border border-amber-500/50 bg-amber-950/35 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-200"
          >
            Pechinchar (CAR) {discountPct > 0 ? `-${discountPct}%` : ''}
          </button>
          <button
            type="button"
            onClick={onReturnExploration}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
          >
            ← Voltar
          </button>
        </div>
      </div>

      {cityNotice && (
        <div className="rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs text-amber-200">
          {cityNotice}
        </div>
      )}

      {/* NPC Reativo da Aba Atual com Retrato Ilustrado (HELENA-04 / ARTHUR-06) */}
      <div className="flex shrink-0 items-start gap-3 rounded-md border border-[var(--border-brass)]/70 bg-[var(--bg-inset)] px-3 py-2 text-xs">
        <img
          src={activeNpc.portrait}
          alt={activeNpc.name}
          className="h-12 w-12 shrink-0 rounded-full border-2 border-[#cfa246] object-cover object-top shadow-md"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <strong className="font-heading text-[11px] uppercase text-[#f2c96b]">{activeNpc.name}</strong>
            <span className="text-[10px] text-[var(--text-faint)]">• {activeNpc.role}</span>
            {effectiveDiscountPct > 0 && (
              <span className="rounded border border-emerald-400/60 bg-emerald-950/60 px-1.5 py-px text-[9.5px] font-bold text-emerald-200">
                -{effectiveDiscountPct}%
              </span>
            )}
          </div>
          <p className="italic text-[var(--text-sub)]">{activeNpc.line}</p>
        </div>
      </div>

      {/* CLARA-01 / DIEGO-01: Grade 3x2 tátil no Mobile (>=44px), nunca colapsa a 4px! */}
      <div
        role="tablist"
        aria-label="Estabelecimentos da Cidade"
        className="grid shrink-0 grid-cols-3 gap-1.5 sm:grid-cols-6"
      >
        {[
          { id: 'tavern' as const, label: 'Taverna', badge: isNight },
          { id: 'forge' as const, label: 'Ferreiro', badge: false },
          { id: 'alchemy' as const, label: 'Alquimia', badge: false },
          { id: 'market' as const, label: 'Mercado', badge: effectiveDiscountPct > 0 },
          { id: 'contracts' as const, label: 'Contratos', badge: contracts.some((c) => c.status === 'disponivel') },
          { id: 'temple' as const, label: 'Templo', badge: state.hero.hp < state.hero.maxHp },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`font-heading relative flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded px-2 py-2 text-[10px] font-bold uppercase transition ${
              tab === t.id
                ? 'btn-brass'
                : 'border border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)] hover:border-[var(--border-brass)]'
            }`}
          >
            {t.label}
            {t.badge && tab !== t.id && (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1 h-2 w-2 rounded-full bg-amber-400"
              />
            )}
          </button>
        ))}
      </div>

      {tab === 'tavern' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <section className="flex flex-col gap-2.5 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3.5 text-xs">
            <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
              Dados do Rei (2d6)
            </h4>
            <p className="text-[var(--text-sub)]">Empate ou supere a soma da casa para dobrar sua aposta!</p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={Math.max(5, state.hero.currency.gold)}
                value={wager}
                onChange={(e) => setWager(Math.max(5, Number(e.target.value) || 5))}
                className="w-20 rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1 text-center font-bold text-amber-300"
              />
              <button
                type="button"
                onClick={playKingsDice}
                className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-4 py-1.5 font-bold uppercase text-[var(--gold-ink)]"
              >
                Apostar & Rolar
              </button>
            </div>
            {diceMsg && <p className="font-bold text-amber-200">{diceMsg}</p>}
          </section>

          <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3.5 text-xs">
            <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
              Balcão & Estalagem
            </h4>
            <button
              type="button"
              onClick={() => {
                const cost = Math.max(4, Math.round(10 * (1 - discountPct / 100)));
                if (onSpendGold(cost, 'Quarto da Estalagem')) {
                  onTempleHeal();
                  notify(`Noite confortável na estalagem (-${cost} PO). PV restaurado!`);
                }
              }}
              className="font-heading cursor-pointer rounded border border-emerald-500/60 bg-emerald-950/35 px-3 py-2 font-bold uppercase text-emerald-200"
            >
              Alugar Quarto (
              {discountPct > 0
                ? `${Math.max(4, Math.round(10 * (1 - discountPct / 100)))} PO (-${discountPct}%)`
                : '10 PO'}
              ) — Cura Total
            </button>
            <button
              type="button"
              onClick={() => {
                const tip = dynamicRumors[Math.floor(Math.random() * dynamicRumors.length)];
                notify(`Bardo: “${tip}”`);
              }}
              className="font-heading min-h-[44px] cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-3 py-2 uppercase text-[var(--text-sub)] md:min-h-0"
            >
              Ouvir Rumor do Bardo (Grátis)
            </button>
            {isNight && (
              <div className="rounded border border-purple-500/50 bg-purple-950/35 p-2 text-[11px] text-purple-200">
                <strong>Mercado Negro aberto!</strong> Relíquias raras disponíveis durante a noite.
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'forge' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            {MATERIAL_CATALOG.map((m) => (
              <span key={m} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-0.5 text-[var(--text-sub)]">
                {m}: <strong className="text-amber-300">{materials[m] || 0}</strong>
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3 text-xs">
              <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
                Forjar Equipamentos
              </h4>
              {CRAFTING_RECIPES.filter((r) => r.kind === 'forge').map((rec) => (
                <div key={rec.id} className="flex items-center justify-between gap-2 rounded bg-[var(--bg-scroll)] p-2">
                  <div>
                    <strong className="font-heading block text-[var(--text-ink)]">{rec.name}</strong>
                    <span className="text-[10px] text-[var(--text-faint)]">
                      {Object.entries(rec.materials).map(([k, v]) => `${v}x ${k}`).join(', ')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => craftItem(rec)}
                    className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
                  >
                    Forjar
                  </button>
                </div>
              ))}
            </section>

            <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3 text-xs">
              <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
                Runas & Encantamento
              </h4>
              {RUNES_CATALOG.map((rune) => (
                <div key={rune.id} className="flex items-center justify-between gap-2 rounded bg-[var(--bg-scroll)] p-2">
                  <div>
                    <strong className="font-heading block text-indigo-200">{rune.name}</strong>
                    <span className="text-[10px] text-[var(--text-sub)]">{rune.desc}</span>
                  </div>
                  <button
                    type="button"
                    disabled={equippedItems.length === 0}
                    onClick={() => {
                      const target = equippedItems[0];
                      if (!target) return;
                      const runeCost = priceWithDiscount(20);
                      if (onSpendGold(runeCost, `Aplicar ${rune.name}`)) {
                        onApplyRune(target.id, rune.name, rune.atkBonus, rune.acBonus);
                        notify(`✦ ${rune.name} gravada em ${target.name} (-${runeCost} PO)!`);
                      }
                    }}
                    className="font-heading shrink-0 cursor-pointer rounded border border-indigo-400 px-2 py-1 text-[10px] font-bold text-indigo-200 disabled:opacity-40"
                  >
                    {effectiveDiscountPct > 0 ? (
                      <>
                        <s className="mr-1 opacity-60">20</s>
                        {priceWithDiscount(20)} PO
                      </>
                    ) : (
                      '20 PO'
                    )}
                  </button>
                </div>
              ))}
            </section>
          </div>

          <section className="rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3 text-xs">
            <h4 className="font-heading mb-1.5 font-bold uppercase text-[var(--border-brass-bright)]">
              Aprimorar (+1/+2/+3) • Expandir Mochila • Desmontar
            </h4>
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {equippedItems.slice(0, 4).map((item) => (
                <button
                  key={`upg-${item.id}`}
                  type="button"
                  disabled={!onUpgradeItem || (materials['Ferro Bruto'] || 0) < 1}
                  onClick={() => {
                    const upgCost = priceWithDiscount(25);
                    if (onSpendGold(upgCost, `Aprimorar ${item.name}`)) {
                      onConsumeMaterial('Ferro Bruto', 1);
                      onUpgradeItem?.(item.id);
                      notify(`${item.name} aprimorado (+1 ATQ/CA) por ${upgCost} PO!`);
                    }
                  }}
                  className="cursor-pointer rounded border border-amber-500/50 bg-amber-950/30 px-2 py-1 text-[10px] font-bold text-amber-200 disabled:opacity-40"
                >
                  ⬆ {item.name} (
                  {effectiveDiscountPct > 0 ? (
                    <>
                      <s className="mr-0.5 opacity-60">25</s>
                      {priceWithDiscount(25)}
                    </>
                  ) : (
                    '25'
                  )}{' '}
                  PO + 1 Ferro)
                </button>
              ))}
              {nextBagTier && onExpandBag && (
                <button
                  type="button"
                  onClick={() => {
                    if (onSpendGold(nextBagTier.costGold, `Expandir para ${nextBagTier.label}`)) {
                      onExpandBag(nextBagTier.capacity, nextBagTier.costGold);
                      notify(`${nextBagTier.label} adquirida (${nextBagTier.capacity} espaços)!`);
                    }
                  }}
                  className="cursor-pointer rounded border border-emerald-500/60 bg-emerald-950/35 px-2.5 py-1 text-[10px] font-bold text-emerald-200"
                >
                  {nextBagTier.label} ({nextBagTier.capacity} esp. • {nextBagTier.costGold} PO)
                </button>
              )}
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {state.hero.backpack.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onDismantleItem(item)}
                  className="cursor-pointer rounded border border-rose-500/40 bg-rose-950/30 px-2 py-0.5 text-[10px] text-rose-200"
                >
                  Desmontar {item.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 text-[10px] text-[var(--text-faint)]">
              {ITEM_SETS.map((s) => (
                <span key={s.id} className="rounded border border-[var(--border-faint)] px-2 py-0.5">
                  Conjunto {s.name}: 2p ({s.bonus2})
                </span>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'market' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
            <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
              Carrinho & Escambo (Desconto: {discountPct}%)
            </h4>
            {marketCatalog.map((m) => {
              const disc = priceWithDiscount(m.cost);
              return (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded bg-[var(--bg-scroll)] px-2.5 py-1.5">
                  <span>
                    {m.name} —{' '}
                    {discountPct > 0 ? (
                      <>
                        <s className="mr-1 text-[var(--text-faint)]">{m.cost} PO</s>
                        <strong className="text-emerald-300">{disc} PO</strong>
                      </>
                    ) : (
                      <strong className="text-amber-300">{m.cost} PO</strong>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCart((c) => [...c, m])}
                    className="min-h-[40px] cursor-pointer rounded border border-[var(--border-brass)] px-2.5 py-0.5 text-[10px] text-[var(--border-brass-bright)] md:min-h-0"
                  >
                    + Carrinho
                  </button>
                </div>
              );
            })}
            <div className="mt-1 flex flex-wrap items-center gap-2 rounded border border-[var(--border-faint)] bg-black/25 p-2">
              <select
                value={barterItemId}
                aria-label="Item para escambo"
                onChange={(e) => setBarterItemId(e.target.value)}
                className="min-w-0 flex-1 rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-2 py-1 text-[10px] text-[var(--text-ink)]"
              >
                <option value="">Sem escambo</option>
                {state.hero.backpack.map((it) => (
                  <option key={it.id} value={it.id}>
                    Trocar {it.name} (-{Math.max(4, Math.floor(it.value * 0.5))} PO)
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  const gross = cart.reduce((acc, x) => acc + x.cost, 0);
                  const discounted = Math.round(gross * (1 - discountPct / 100));
                  const barterItem = state.hero.backpack.find((b) => b.id === barterItemId);
                  const barterCredit = barterItem ? Math.max(4, Math.floor(barterItem.value * 0.5)) : 0;
                  const total = Math.max(0, discounted - barterCredit);
                  if (total === 0 || onSpendGold(total, 'Compra no Carrinho')) {
                    if (barterItem) onDismantleItem(barterItem);
                    cart.forEach((item) => onAddCraftedItem(item.name, 1));
                    setCart([]);
                    setBarterItemId('');
                    notify(`Compra concluída (${total} PO após desconto/escambo)!`);
                  }
                }}
                className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-3 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)] disabled:opacity-40"
              >
                Finalizar ({cart.length})
              </button>
            </div>
          </section>

          <section className="flex flex-col gap-2.5 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
            <div>
              <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
                Leilão de Relíquias
              </h4>
              <p className="text-[11px] text-[var(--text-sub)]">
                Lote atual: <strong>Lâmina Rúnica de Valedor (Rara)</strong>
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="number"
                  min={45}
                  value={auctionBid}
                  onChange={(e) => setAuctionBid(Math.max(45, Number(e.target.value) || 45))}
                  className="w-20 rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1 text-center font-bold text-amber-300"
                />
                <button
                  type="button"
                  disabled={auctionWon}
                  onClick={() => {
                    if (onSpendGold(auctionBid, 'Lance do Leilão')) {
                      onAddCraftedItem('Lâmina Rúnica de Valedor', 1);
                      setAuctionWon(true);
                      notify(`Martelo batido! Você arrematou a Lâmina Rúnica por ${auctionBid} PO!`);
                    }
                  }}
                  className="font-heading cursor-pointer rounded bg-amber-500 px-3 py-1 text-[10px] font-bold uppercase text-black disabled:opacity-40"
                >
                  {auctionWon ? 'Arrematada!' : 'Dar Lance'}
                </button>
              </div>
            </div>

            <div className="border-t border-[var(--border-faint)] pt-2">
              <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
                ↶ Recompra ({buybackItems.length})
              </h4>
              {buybackItems.length === 0 ? (
                <p className="text-[10.5px] italic text-[var(--text-faint)]">Nenhum item vendido nesta visita.</p>
              ) : (
                buybackItems.slice(0, 3).map((it) => (
                  <div key={it.id} className="mt-1 flex items-center justify-between rounded bg-[var(--bg-scroll)] px-2 py-1">
                    <span>{it.name}</span>
                    <button
                      type="button"
                      onClick={() => onBuybackItem?.(it, Math.max(5, Math.floor(it.value * 0.5)))}
                      className="cursor-pointer rounded border border-emerald-500/60 px-2 py-0.5 text-[10px] text-emerald-300"
                    >
                      Recomprar ({Math.max(5, Math.floor(it.value * 0.5))} PO)
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-[var(--border-faint)] pt-2">
              <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
                Troféus de Chefe ({trophies.length})
              </h4>
              {trophies.length === 0 ? (
                <p className="text-[10.5px] italic text-[var(--text-faint)]">Derrote chefes para trocar troféus por 45 PO.</p>
              ) : (
                trophies.map((tr) => (
                  <div key={tr} className="mt-1 flex items-center justify-between rounded bg-[var(--bg-scroll)] px-2 py-1">
                    <span>{tr}</span>
                    <button
                      type="button"
                      onClick={() => onTurnInTrophy?.(tr)}
                      className="cursor-pointer rounded bg-[var(--gold-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--gold-ink)]"
                    >
                      Entregar (+45 PO)
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'alchemy' && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {CRAFTING_RECIPES.filter((r) => r.kind === 'alchemy').map((rec) => (
            <div key={rec.id} className="flex flex-col justify-between gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3 text-xs">
              <div>
                <strong className="font-heading block text-emerald-200">{rec.name}</strong>
                <p className="mt-0.5 text-[11px] text-[var(--text-sub)]">{rec.desc}</p>
                <span className="mt-1 block text-[10px] text-[var(--text-faint)]">
                  Requer: {Object.entries(rec.materials).map(([k, v]) => `${v}x ${k}`).join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => craftItem(rec)}
                className="font-heading cursor-pointer rounded bg-emerald-600 px-3 py-1.5 text-[10px] font-bold uppercase text-white"
              >
                Destilar
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'contracts' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3 text-xs">
            <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
              Quadro de Contratos & Recompensas
            </h4>
            {contracts.map((ct) => {
              const readyToClaim = ct.status === 'ativo' && (ct.targetKills === 0 || ct.progress >= ct.targetKills);
              const isTracked = trackedContractId === ct.id;
              return (
                <div key={ct.id} className="flex flex-col gap-2 rounded bg-[var(--bg-scroll)] p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <strong className="font-heading block text-[var(--text-ink)]">{ct.title}</strong>
                      <span className="block text-[10px] text-[var(--text-sub)]">{ct.target}</span>
                      <span className="text-[10px] text-amber-300">
                        +{ct.rewardGold} PO • +{ct.rewardXp} XP
                      </span>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        disabled={ct.status === 'concluido' || (ct.status === 'ativo' && !readyToClaim)}
                        onClick={() => {
                          if (ct.status === 'disponivel') {
                            onAcceptContract?.(ct.id, ct.title, state.enemiesDefeated || 0);
                            notify(`Contrato aceito: ${ct.title}`);
                          } else if (readyToClaim) {
                            onClaimContract?.(ct.id, ct.title, ct.rewardGold, ct.rewardXp, ct.factionId);
                            notify(`Contrato entregue! +${ct.rewardGold} PO e +${ct.rewardXp} XP!`);
                          }
                        }}
                        className="font-heading min-h-[36px] cursor-pointer rounded bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {ct.status === 'disponivel'
                          ? 'Aceitar'
                          : ct.status === 'concluido'
                            ? '✓ Pago'
                            : readyToClaim
                              ? 'Entregar'
                              : `${ct.progress}/${ct.targetKills}`}
                      </button>
                      {ct.status === 'ativo' && onTrackContract && (
                        <button
                          type="button"
                          onClick={() => {
                            onTrackContract(isTracked ? null : ct.id);
                            notify(isTracked ? 'Rastreamento removido.' : `Rastreando "${ct.title}" no Mapa!`);
                          }}
                          className={`font-heading min-h-[32px] cursor-pointer rounded border px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                            isTracked
                              ? 'border-emerald-400 bg-emerald-950/40 text-emerald-200'
                              : 'border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--border-brass-bright)]'
                          }`}
                        >
                          {isTracked ? 'Rastreando' : 'Rastrear'}
                        </button>
                      )}
                    </div>
                  </div>
                  {ct.status === 'ativo' && ct.targetKills > 0 && (
                    <div className="flex flex-col gap-0.5">
                      <div className="flex justify-between text-[9.5px] text-[var(--text-faint)]">
                        <span>Progresso de Caça</span>
                        <strong className={readyToClaim ? 'text-emerald-300' : 'text-amber-200'}>
                          {ct.progress}/{ct.targetKills}
                        </strong>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/45">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((ct.progress / ct.targetKills) * 100))}%`,
                            backgroundColor: readyToClaim ? '#34d399' : '#f59e0b',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3 text-xs">
            <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
              Facções do Reino
            </h4>
            {INITIAL_FACTIONS.map((fac) => (
              <div key={fac.id} className="rounded bg-[var(--bg-scroll)] p-2.5">
                <div className="flex justify-between">
                  <strong className="font-heading text-[var(--text-ink)]">{fac.name}</strong>
                  <span className="text-amber-300">{fac.reputation}/100</span>
                </div>
                <span className="text-[10px] text-[var(--text-faint)]">Vantagem: {fac.perkLabel}</span>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'temple' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
            <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
              Templo & Treinador
            </h4>
            <button
              type="button"
              onClick={() => {
                if (onSpendGold(finalTempleCost, 'Bênção do Templo')) {
                  onTempleHeal();
                  notify(`PV total restaurado e maldições purificadas (-${finalTempleCost} PO)!`);
                }
              }}
              className="font-heading min-h-[44px] cursor-pointer rounded border border-emerald-500/60 bg-emerald-950/40 px-3 py-2 font-bold uppercase text-emerald-200 md:min-h-0"
            >
              Curar &amp; Purificar (
              {discountPct > 0 ? (
                <>
                  <s className="mr-1 opacity-60">{honorTempleDiscount} PO</s>
                  {finalTempleCost} PO
                </>
              ) : (
                `${honorTempleDiscount} PO`
              )}
              {honorTempleDiscount < 15 ? ' • Honra!' : ''})
            </button>
            <button
              type="button"
              onClick={() => {
                const respecCost = priceWithDiscount(25);
                if (onSpendGold(respecCost, 'Redistribuir Talentos')) {
                  onRespecTalents();
                  notify(`Talentos redistribuídos (-${respecCost} PO)!`);
                }
              }}
              className="font-heading cursor-pointer rounded border border-indigo-400/60 bg-indigo-950/40 px-3 py-2 font-bold uppercase text-indigo-200"
            >
              Redistribuir Talentos (
              {effectiveDiscountPct > 0 ? (
                <>
                  <s className="mr-1 opacity-60">25 PO</s>
                  {priceWithDiscount(25)} PO
                </>
              ) : (
                '25 PO'
              )}
              )
            </button>
            <button
              type="button"
              onClick={() => {
                if (onSpendGold(40, 'Investimento na Vila')) {
                  onInvestVillage();
                  notify(`Vila aprimorada! Agora no Nível ${villageLevel + 1}.`);
                }
              }}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-2 font-bold uppercase text-[var(--gold-ink)]"
            >
              Investir na Vila (40 PO)
            </button>
          </section>

          <section className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
            <h4 className="font-heading font-bold uppercase text-[var(--border-brass-bright)]">
              Banco & Empréstimos
            </h4>
            <p className="text-[var(--text-sub)]">
              Dívida atual: <strong className="text-rose-300">{loanDebt} PO</strong>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onEarnGold(30, 'Empréstimo da Guilda');
                  setLoanDebt((d) => d + 35);
                  notify('Empréstimo de 30 PO concedido (quitação: 35 PO).');
                }}
                className="font-heading cursor-pointer rounded border border-amber-500/60 bg-amber-950/35 px-3 py-1.5 font-bold uppercase text-amber-200"
              >
                Pegar 30 PO
              </button>
              <button
                type="button"
                disabled={loanDebt <= 0}
                onClick={() => {
                  if (onSpendGold(loanDebt, 'Quitar Empréstimo')) {
                    setLoanDebt(0);
                    notify('✓ Dívida quitada com a Guilda!');
                  }
                }}
                className="font-heading cursor-pointer rounded border border-emerald-500/60 bg-emerald-950/35 px-3 py-1.5 font-bold uppercase text-emerald-200 disabled:opacity-40"
              >
                Quitar Dívida
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Rodapé de Crônicas & Rumores da Praça (preenche base da tela da Cidade) */}
      <footer className="mt-auto grid grid-cols-1 gap-3 border-t border-[var(--border-faint)] pt-3 md:grid-cols-2">
        <div className="rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3 text-xs">
          <h4 className="font-heading mb-1.5 text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]">
            ❖ Crônicas & Rumores da Praça
          </h4>
          <ul className="flex flex-col gap-1 text-[11px] italic text-[var(--text-sub)]">
            {dynamicRumors.map((rumor, idx) => (
              <li key={`rumor-${idx}`}>“{rumor}”</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col justify-between gap-2 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3 text-xs">
          <h4 className="font-heading text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]">
            ❖ Resumo do Viajante
          </h4>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded border border-[var(--border-faint)]/60 bg-[var(--bg-scroll)] p-1.5">
              <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">Ouro</span>
              <strong className="font-heading text-xs text-amber-300">{state.hero.currency.gold} PO</strong>
            </div>
            <div className="rounded border border-[var(--border-faint)]/60 bg-[var(--bg-scroll)] p-1.5">
              <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">Equipados</span>
              <strong className="font-heading text-xs text-[var(--text-ink)]">{heroEquippedCount}/8</strong>
            </div>
            <div className="rounded border border-[var(--border-faint)]/60 bg-[var(--bg-scroll)] p-1.5">
              <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">Mochila</span>
              <strong className="font-heading text-xs text-[var(--text-ink)]">
                {state.hero.backpack.length}/{curBagCap}
              </strong>
            </div>
          </div>
          {discountPct > 0 && (
            <span className="text-[10.5px] font-bold text-emerald-300">
              ✓ Desconto ativo de barganha: -{discountPct}% nas lojas da praça
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
