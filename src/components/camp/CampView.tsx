import { useState } from 'react';
import { CRAFTING_RECIPES } from '../../data/crafting';
import { MOUNT_CATALOG, PET_CATALOG, RECRUITABLE_COMPANIONS } from '../../data/worldContent';
import { rollDie } from '../../data/rules';
import type { CharacterAppearance, CompanionBehavior, PortraitFrameKey } from '../../types/expansion';
import type { CampaignState, InventoryItem, PortraitId } from '../../types/rpg';
import { CharacterStudio } from '../character/CharacterStudio';
import { DEFAULT_APPEARANCE } from '../character/CharacterAvatarRenderer';
import { HeroPortrait } from '../icons/HeroPortrait';
import { CrownEmblem, EyeEmblem, FlameEmblem, ShieldEmblem, SparkleEmblem, SwordsEmblem } from '../icons/UiEmblems';

interface CampViewProps {
  state: CampaignState;
  unlockedFrames?: PortraitFrameKey[];
  showApprovalSpoilers?: boolean;
  onShortRest: () => void;
  onLongRest: () => void;
  onCookBuff: (
    buffLabel: string,
    heal: number,
    effect?: { bonusMaxHp?: number; tempHp?: number; saveConBonus?: number; perceptionAdv?: boolean },
  ) => void;
  onSelectCompanion: (companionId: string | null) => void;
  onSelectPet: (petId: string | null) => void;
  onBuyMount: (mountId: string, cost: number) => void;
  onUpdateAppearance: (appearance: CharacterAppearance) => void;
  onDepositItem: (item: InventoryItem) => void;
  onWithdrawItem: (item: InventoryItem) => void;
  onSharpenGear: () => void;
  onCampTraining: () => void;
  onLogMessage: (text: string) => void;
  onTriggerAmbush?: () => void;
  onReturnExploration: () => void;
}

export function CampView({
  state,
  unlockedFrames = ['bronze'],
  showApprovalSpoilers = false,
  onShortRest,
  onLongRest,
  onCookBuff,
  onSelectCompanion,
  onSelectPet,
  onBuyMount,
  onUpdateAppearance,
  onDepositItem,
  onWithdrawItem,
  onSharpenGear,
  onCampTraining,
  onLogMessage,
  onTriggerAmbush,
  onReturnExploration,
}: CampViewProps) {
  const [subTab, setSubTab] = useState<'fire' | 'party' | 'stash' | 'mirror'>('fire');
  const [aiBehavior, setAiBehavior] = useState<CompanionBehavior>('proteger');
  const [watchResult, setWatchResult] = useState<string | null>(null);
  const [visitorText, setVisitorText] = useState<string | null>(null);
  const [activeTalkId, setActiveTalkId] = useState<string | null>(null);
  const [approvalDelta, setApprovalDelta] = useState<Record<string, number>>({});
  const [campReply, setCampReply] = useState<{ text: string; tone: 'approve' | 'disapprove' | 'neutral' } | null>(null);
  const [campEvent, setCampEvent] = useState<string | null>(null);
  const cookingRecipes = CRAFTING_RECIPES.filter((r) => r.kind === 'cooking');
  const stash = state.stash || [];

  const recentFlag = (state.consequenceFlags || []).slice(-1)[0];
  const triggerCampNightEvent = () => {
    const events = [
      'Faíscas azuis sobem da fogueira — seu grupo compartilha histórias antigas sob o silêncio da floresta.',
      'Um uivo distante corta a noite; a vigília redobra, e os laços entre vocês ficam mais firmes.',
      'Você encontra um bilhete esquecido perto das brasas revelando rumores sobre a Guarda da cidade.',
    ];
    const picked = events[Math.floor(Math.random() * events.length)];
    setCampEvent(picked);
    onLogMessage(`Evento na Fogueira: ${picked}`);
  };

  const getCompanionDialogue = (compId: string, compName: string) => {
    const slainBoss = (state.bossesDefeatedCount || 0) > 0;
    const arch = state.hero.archetype;
    const flagHook = recentFlag?.includes('parley')
      ? ' “Amei como você resolveu aquele impasse sem derramar sangue à toa.”'
      : recentFlag?.includes('lacre')
        ? ' “Aquele selo de cera negra ainda me inquieta… quem pagou pela emboscada?”'
        : '';
    const aff = Math.max(0, Math.min(100, (RECRUITABLE_COMPANIONS.find((c) => c.id === compId)?.affinity || 50) + (state.hero.companionAffinity || 0) + (approvalDelta[compId] || 0)));
    const personalHook = aff >= 60 ? ' [Missão Pessoal disponível: ouça o passado deste aliado.]' : '';

    if (compId === 'comp_lira') {
      return {
        line: (slainBoss
          ? `“Uma balada inteira sobre ${state.hero.name} e a queda do chefe em ${state.title}! Você não tem medo de nada?”`
          : `“Interessante viajar com um ${arch} por ${state.title}. Conte-me: buscamos ouro ou redenção esta noite?”`) + flagHook + personalHook,
        choices: [
          { label: '“Lutamos para proteger os inocentes.”', delta: 5, reply: `${compName} sorri, dedilhando um acorde quente na lira.` },
          { label: '“Só importa o ouro e a sobrevivência.”', delta: -5, reply: `${compName} franze a testa, mas guarda suas palavras para depois.` },
        ],
      };
    }
    if (compId === 'comp_soren') {
      return {
        line: `“Mantive meus olhos nos rastros. Se quiser sobreviver em ${state.title}, silêncio vale mais que armadura.”` + flagHook + personalHook,
        choices: [
          { label: '“Bom trabalho. Divida sua vigília comigo.”', delta: 5, reply: `${compName} assente com raro respeito silencioso.` },
          { label: '“Prefiro entrar pela porta da frente.”', delta: -5, reply: `${compName} suspira e volta a afiar suas flechas.` },
        ],
      };
    }
    return {
      line: `“Minha espada está afiada e meu escudo inteiro. Você lidera, ${state.hero.name} — para onde marchamos ao amanhecer?”` + flagHook + personalHook,
      choices: [
        { label: '“Cumpriremos o dever até o fim.”', delta: 5, reply: `${compName} bate a manopla no peito com orgulho.` },
        { label: '“Cada um por si se tudo der errado.”', delta: -5, reply: `${compName} olha para a fogueira em silêncio tenso.` },
      ],
    };
  };

  const handleNightWatch = () => {
    const r = rollDie('d20') + Math.floor((state.hero.stats.SAB - 10) / 2);
    if (r < 9 && onTriggerAmbush) {
      setWatchResult(`Alerta (${r})! Sombra se aproxima da fogueira — prepare-se para emboscada!`);
      onLogMessage(`Durante a vigia noturna (${r}), batedores hostis atacaram o acampamento!`);
      onTriggerAmbush();
    } else {
      setWatchResult(`✓ Vigia tranquila (${r}). Você avistou perigos de longe e descansou em segurança (+10 XP).`);
      onLogMessage(`Vigia noturna bem-sucedida (${r}). Nenhum inimigo surpreendeu o grupo.`);
    }
  };

  const handleRandomVisitor = () => {
    const visitors = [
      'Um mercador errante oferece histórias sobre ruínas próximas e um gole de hidromel.',
      'Um velho druida alerta sobre uma tempestade se aproximando e abençoa sua fogueira.',
      'Um corvo branco pousa num galho e deixa cair uma pena prateada com runas antigas.',
      'Um bardo solitário entoa uma balada sobre heróis que venceram o Abismo do Eclipse.',
    ];
    const picked = visitors[Math.floor(Math.random() * visitors.length)];
    setVisitorText(picked);
    onLogMessage(`Visitante do Acampamento: ${picked}`);
  };

  return (
    <div className="ornate-frame flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-lg bg-gradient-to-b from-[#23150d] via-[var(--bg-scroll)] to-[var(--bg-leather)] p-4">
      {/* Cabeçalho Fogueira */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/40 bg-black/35 p-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/60 bg-amber-950/60 text-amber-300 animate-pulse">
            <FlameEmblem size={24} />
          </span>
          <div>
            <span className="font-heading text-[10px] tracking-[0.16em] uppercase text-amber-300">
              ❖ Refúgio da Estrada • Dia {state.worldDay || 1} ({state.worldTime}) ❖
            </span>
            <h3 className="font-display text-xl text-[var(--text-ink)]">
              Acampamento sob as Estrelas
            </h3>
            {state.hero.campBuff && (
              <span className="text-[11px] font-bold text-emerald-300">
                ✦ Buff ativo: {state.hero.campBuff}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onReturnExploration}
          className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3 py-1.5 text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]"
        >
          ← Voltar à Exploração
        </button>
      </div>

      {/* Sub-abas */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-faint)] pb-2">
        {[
          { id: 'fire' as const, label: 'Fogueira & Descanso' },
          { id: 'party' as const, label: 'Grupo, Pets & Montaria' },
          { id: 'stash' as const, label: `Baú (${stash.length})` },
          { id: 'mirror' as const, label: 'Espelho do Aventureiro' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`font-heading cursor-pointer rounded px-3 py-1.5 text-[10.5px] font-bold uppercase ${
              subTab === t.id
                ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                : 'border border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'fire' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <section className="flex flex-col gap-2.5 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3.5">
            <h4 className="font-heading text-xs font-bold uppercase text-[var(--border-brass-bright)]">
              Descanso & Vigilância
            </h4>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onShortRest}
                className="font-heading min-h-[44px] flex-1 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-3 py-2 text-[10.5px] font-bold uppercase text-[var(--text-ink)] md:min-h-0"
              >
                Descanso Curto (
                {/b[aá]rbar/i.test(state.hero.archetype)
                  ? '1d12'
                  : /guerreir|paladin|patrulh|arqueir/i.test(state.hero.archetype)
                    ? '1d10'
                    : /mago|maga|feiticeir/i.test(state.hero.archetype)
                      ? '1d6'
                      : '1d8'}
                +CON)
              </button>
              <button
                type="button"
                onClick={onLongRest}
                className="font-heading flex-1 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-2 text-[10.5px] font-bold uppercase text-[var(--gold-ink)]"
              >
                Descanso Longo (PV Total)
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleNightWatch}
                className="font-heading inline-flex cursor-pointer items-center gap-1 rounded border border-amber-500/50 bg-amber-950/35 px-3 py-1.5 text-[10px] font-bold uppercase text-amber-200"
              >
                <EyeEmblem size={12} /> Vigia Noturna (SAB)
              </button>
              <button
                type="button"
                onClick={onSharpenGear}
                className="font-heading inline-flex cursor-pointer items-center gap-1 rounded border border-sky-500/50 bg-sky-950/35 px-3 py-1.5 text-[10px] font-bold uppercase text-sky-200"
              >
                <SwordsEmblem size={12} /> Afiar Equipamentos (+1 ATQ)
              </button>
              <button
                type="button"
                onClick={onCampTraining}
                className="font-heading cursor-pointer rounded border border-emerald-500/50 bg-emerald-950/35 px-3 py-1.5 text-[10px] font-bold uppercase text-emerald-200"
              >
                Treino Noturno (+15 XP)
              </button>
              <button
                type="button"
                onClick={handleRandomVisitor}
                className="font-heading inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-3 py-1.5 text-[10px] uppercase text-[var(--text-sub)]"
              >
                <SparkleEmblem size={12} /> Visitante Aleatório
              </button>
              <button
                type="button"
                onClick={triggerCampNightEvent}
                className="font-heading inline-flex cursor-pointer items-center gap-1 rounded border border-amber-500/45 bg-[#2a1c11] px-3 py-1.5 text-[10px] uppercase text-[#f2c96b]"
              >
                <FlameEmblem size={12} /> Cena na Fogueira
              </button>
            </div>
            {campEvent && (
              <p className="rounded border border-amber-400/45 bg-black/35 px-2.5 py-1.5 text-xs italic text-amber-100">
                {campEvent}
              </p>
            )}
            {watchResult && (
              <p className="rounded border border-amber-500/40 bg-black/30 px-2.5 py-1.5 text-xs text-amber-200">
                {watchResult}
              </p>
            )}
            {visitorText && (
              <p className="rounded border border-[var(--border-faint)] bg-black/30 px-2.5 py-1.5 text-xs italic text-[var(--text-sub)]">
                “{visitorText}”
              </p>
            )}
          </section>

          <section className="flex flex-col gap-2.5 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3.5">
            <h4 className="font-heading flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
              <FlameEmblem size={13} /> Culinária de Acampamento
            </h4>
            {cookingRecipes.map((rec) => {
              const provCount = state.materials?.provisoes || state.materials?.['Provisões'] || 0;
              const canCookWithMat = provCount > 0;
              const canCookWithGold = state.hero.currency.gold >= 5;
              return (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] p-2.5 text-xs"
                >
                  <div>
                    <strong className="font-heading block text-[var(--text-ink)]">{rec.name}</strong>
                    <span className="block text-[10.5px] text-[var(--text-sub)]">{rec.desc}</span>
                    <span className="text-[9.5px] text-amber-200/85">
                      Custo: {canCookWithMat ? `1 Provisão (você tem ${provCount})` : '5 PO (sem provisões)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!canCookWithMat && !canCookWithGold}
                    onClick={() => {
                      if (canCookWithMat || canCookWithGold) {
                        const effect =
                          rec.id === 'cook_stew'
                            ? { bonusMaxHp: 2 }
                            : rec.id === 'cook_hearty_bread'
                              ? { tempHp: 4 }
                              : rec.id === 'cook_herbal_broth'
                                ? { saveConBonus: 1 }
                                : { perceptionAdv: true };
                        onCookBuff(rec.buffLabel || rec.name, rec.id === 'cook_hearty_bread' ? 4 : 2, effect);
                      }
                    }}
                    className="font-heading shrink-0 cursor-pointer rounded bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {canCookWithMat ? 'Cozinhar (1)' : 'Cozinhar (5 PO)'}
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {subTab === 'party' && (
        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-heading text-xs font-bold uppercase text-[var(--border-brass-bright)]">
                Companheiros Recrutáveis
              </h4>
              <label className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-sub)]">
                IA do Companheiro:
                <select
                  value={aiBehavior}
                  onChange={(e) => setAiBehavior(e.target.value as CompanionBehavior)}
                  className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-[var(--text-ink)]"
                >
                  <option value="agressivo">Agressivo</option>
                  <option value="proteger">Proteger Herói</option>
                  <option value="apoio">Apoio / Cura</option>
                  <option value="manual">Manual</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {RECRUITABLE_COMPANIONS.map((c) => {
                const active = state.hero.companionId === c.id;
                return (
                  <div
                    key={c.id}
                    className={`flex flex-col gap-2 rounded-md border p-3 text-xs ${
                      active
                        ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)]'
                        : 'border-[var(--border-faint)] bg-[var(--bg-inset)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <HeroPortrait portraitId={c.portraitId as PortraitId} name={c.name} size={40} />
                      <div>
                        <strong className="font-heading block text-[var(--border-brass-bright)]">{c.name}</strong>
                        <span className="text-[10px] text-[var(--text-sub)]">{c.role} • Combo: {c.comboTag}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--text-sub)]">{c.bio}</p>
                    <span className="text-[10px] text-amber-200">
                      Afinidade:{' '}
                      {Math.max(
                        0,
                        Math.min(
                          100,
                          c.affinity + (active ? state.hero.companionAffinity || 0 : 0) + (approvalDelta[c.id] || 0),
                        ),
                      )}
                      %
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectCompanion(active ? null : c.id)}
                        className="font-heading flex-1 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
                      >
                        {active ? '✓ No Grupo' : 'Recrutar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTalkId((prev) => (prev === c.id ? null : c.id));
                          setCampReply(null);
                        }}
                        className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
                      >
                        Conversar
                      </button>
                    </div>
                    {activeTalkId === c.id && (() => {
                      const dlg = getCompanionDialogue(c.id, c.name);
                      return (
                        <div className="mt-1 flex flex-col gap-1.5 rounded border border-amber-500/45 bg-black/45 p-2 text-[10.5px]">
                          <p className="italic text-[#f3e6ca]">{dlg.line}</p>
                          {dlg.choices.map((ch) => (
                            <button
                              key={ch.label}
                              type="button"
                              onClick={() => {
                                setApprovalDelta((prev) => ({
                                  ...prev,
                                  [c.id]: (prev[c.id] || 0) + ch.delta,
                                }));
                                setCampReply({
                                  text: ch.reply,
                                  tone: ch.delta > 0 ? 'approve' : ch.delta < 0 ? 'disapprove' : 'neutral',
                                });
                                onLogMessage(`Conversa no Acampamento com ${c.name}: ${ch.reply}`);
                              }}
                              className="min-h-[38px] cursor-pointer rounded border border-[#8b6830] bg-[#1b120b] px-2 py-1 text-left text-[10px] text-[#e5be67] hover:border-[#f2c96b]"
                            >
                              {ch.label}
                              {showApprovalSpoilers && (
                                <span className={`ml-1 font-bold ${ch.delta > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                  ({ch.delta > 0 ? `+${ch.delta}` : ch.delta})
                                </span>
                              )}
                            </button>
                          ))}
                          {campReply && (
                            <p className={`text-[10px] ${campReply.tone === 'approve' ? 'text-emerald-300' : 'text-amber-300'}`}>
                              {campReply.text}{' '}
                              <span className="font-bold">
                                [{c.name} {campReply.tone === 'approve' ? 'aprova' : 'desaprova'}]
                              </span>
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <section className="flex flex-col gap-2 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3">
              <h4 className="font-heading flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
                <CrownEmblem size={13} /> Mascotes / Familiares
              </h4>
              {PET_CATALOG.map((pet) => {
                const active = state.hero.petId === pet.id;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => onSelectPet(active ? null : pet.id)}
                    className={`flex cursor-pointer items-center justify-between rounded border px-3 py-2 text-left text-xs ${
                      active ? 'border-emerald-400 bg-emerald-950/40' : 'border-[var(--border-faint)] bg-[var(--bg-scroll)]'
                    }`}
                  >
                    <div>
                      <strong className="font-heading block text-[var(--text-ink)]">{pet.name}</strong>
                      <span className="text-[10px] text-[var(--text-sub)]">{pet.desc}</span>
                    </div>
                    <span className="font-heading text-[10px] font-bold text-emerald-300">{pet.bonusLabel}</span>
                  </button>
                );
              })}
            </section>

            <section className="flex flex-col gap-2 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3">
              <h4 className="font-heading flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
                <ShieldEmblem size={13} /> Estábulo & Montarias
              </h4>
              {MOUNT_CATALOG.map((m) => {
                const active = state.hero.mountId === m.id;
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-2 rounded border px-3 py-2 text-xs ${
                      active ? 'border-amber-400 bg-amber-950/35' : 'border-[var(--border-faint)] bg-[var(--bg-scroll)]'
                    }`}
                  >
                    <div>
                      <strong className="font-heading block text-[var(--text-ink)]">{m.name}</strong>
                      <span className="text-[10px] text-[var(--text-sub)]">{m.speedBonus} • +{m.bagBonus} espaços</span>
                    </div>
                    <button
                      type="button"
                      disabled={active || state.hero.currency.gold < m.costGold}
                      onClick={() => onBuyMount(m.id, m.costGold)}
                      className="font-heading shrink-0 cursor-pointer rounded bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)] disabled:opacity-40"
                    >
                      {active ? '✓ Ativa' : `${m.costGold} PO`}
                    </button>
                  </div>
                );
              })}
            </section>
          </div>
        </div>
      )}

      {subTab === 'stash' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
            <h4 className="font-heading mb-2 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
              Mochila ({state.hero.backpack.length})
            </h4>
            <div className="flex flex-col gap-1.5">
              {state.hero.backpack.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded bg-[var(--bg-scroll)] px-2.5 py-1.5 text-xs">
                  <span className="truncate">{item.name} {item.quantity > 1 ? `x${item.quantity}` : ''}</span>
                  <button
                    type="button"
                    onClick={() => onDepositItem(item)}
                    className="font-heading cursor-pointer rounded border border-[var(--border-brass)] px-2 py-0.5 text-[10px] text-[var(--border-brass-bright)]"
                  >
                    Guardar →
                  </button>
                </div>
              ))}
              {state.hero.backpack.length === 0 && (
                <p className="text-xs italic text-[var(--text-faint)]">Mochila vazia.</p>
              )}
            </div>
          </div>

          <div className="rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
            <h4 className="font-heading mb-2 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
              Baú do Acampamento ({stash.length})
            </h4>
            <div className="flex flex-col gap-1.5">
              {stash.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded bg-[var(--bg-scroll)] px-2.5 py-1.5 text-xs">
                  <span className="truncate">{item.name} {item.quantity > 1 ? `x${item.quantity}` : ''}</span>
                  <button
                    type="button"
                    onClick={() => onWithdrawItem(item)}
                    className="font-heading cursor-pointer rounded border border-emerald-500/60 px-2 py-0.5 text-[10px] text-emerald-300"
                  >
                    ← Retirar
                  </button>
                </div>
              ))}
              {stash.length === 0 && (
                <p className="text-xs italic text-[var(--text-faint)]">Nenhum item guardado no baú.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'mirror' && (
        <div className="flex flex-col gap-3 rounded-md border border-[var(--border-brass)] bg-[var(--bg-scroll)] p-3.5 pb-6">
          <div className="flex flex-wrap items-center gap-3 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5">
            <HeroPortrait
              portraitId={state.hero.portraitId}
              portraitUrl={state.hero.portraitUrl}
              raceVisual={state.hero.appearance?.raceVisual}
              archetype={state.hero.archetype}
              name={state.hero.name}
              size={56}
            />
            <div className="min-w-0 flex-1">
              <strong className="font-heading block text-xs uppercase text-[var(--border-brass-bright)]">
                Retrato Pintado &amp; Miniatura Vetorial
              </strong>
              <p className="text-[11px] italic text-[var(--text-sub)]">
                Ajuste cabelo, cicatrizes, vestes ou moldura da miniatura do seu herói durante a campanha:
              </p>
            </div>
          </div>
          <CharacterStudio
            appearance={state.hero.appearance || DEFAULT_APPEARANCE}
            equipped={{
              head: state.hero.equipped.head?.name,
              armor: state.hero.equipped.armor?.name,
              melee: state.hero.equipped.melee?.name,
              ranged: state.hero.equipped.ranged?.name,
              offhand: state.hero.equipped.offhand?.name,
            }}
            unlockedFrames={unlockedFrames}
            heroName={state.hero.name}
            heroArchetype={state.hero.archetype}
            onChange={onUpdateAppearance}
            compact
          />
        </div>
      )}
    </div>
  );
}
