import { useRef, useState, type FormEvent } from 'react';
import type { KeyDecision } from '../types/expansion';
import type {
  BestiaryEntry,
  CodexEntry,
  NPC,
  NPCRelation,
  PersonalNote,
  Quest,
  QuestStatus,
} from '../types/rpg';

type CodexTab = 'lore' | 'quests' | 'npcs' | 'bestiary' | 'decisions' | 'repercussions' | 'notes';

interface CodexPanelProps {
  memory: string;
  codex: CodexEntry[];
  quests: Quest[];
  npcs: NPC[];
  bestiary: BestiaryEntry[];
  notes: PersonalNote[];
  decisionsLog?: KeyDecision[];
  consequenceFlags?: string[];
  factionReputation?: Record<'guarda' | 'guilda' | 'arcano' | 'sombras', number>;
  onExportSave: () => void;
  onImportSaveFile: (file: File) => void;
  onAddQuest: (title: string, description: string) => void;
  onUpdateQuestStatus: (questId: string, status: QuestStatus) => void;
  onAddNpc: (name: string, role: string, relation: NPCRelation, location: string) => void;
  onAddNote: (title: string, body: string) => void;
  onUpdateNote: (noteId: string, title: string, body: string) => void;
  onDeleteNote: (noteId: string) => void;
  onAddDecision?: (title: string, choice: string) => void;
  onOpenSrdCompendium?: () => void;
}

const TABS: Array<{ id: CodexTab; label: string }> = [
  { id: 'lore', label: 'Lore' },
  { id: 'quests', label: 'Missões' },
  { id: 'npcs', label: 'NPCs' },
  { id: 'bestiary', label: 'Bestiário' },
  { id: 'decisions', label: 'Decisões' },
  { id: 'repercussions', label: 'Repercussões' },
  { id: 'notes', label: 'Notas' },
];

const FACTION_LABELS: Array<{ id: 'guarda' | 'guilda' | 'arcano' | 'sombras'; name: string; perk: string }> = [
  { id: 'guarda', name: 'Guarda Real', perk: 'Descontos no Templo & respeito nas estradas' },
  { id: 'guilda', name: 'Guilda dos Mercadores', perk: 'Melhores preços na Forja e Mercado' },
  { id: 'arcano', name: 'Círculo Arcano', perk: 'Rotas arcanas em Parley & runas' },
  { id: 'sombras', name: 'Irmandade das Sombras', perk: 'Atalhos furtivos & mercado noturno' },
];

export function CodexPanel({
  memory,
  codex,
  quests,
  npcs,
  bestiary,
  notes,
  decisionsLog = [],
  consequenceFlags = [],
  factionReputation,
  onExportSave,
  onImportSaveFile,
  onAddQuest,
  onUpdateQuestStatus,
  onAddNpc,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddDecision,
  onOpenSrdCompendium,
}: CodexPanelProps) {
  const [tab, setTab] = useState<CodexTab>('lore');
  const [decTitle, setDecTitle] = useState('');
  const [decChoice, setDecChoice] = useState('');
  const [questTitle, setQuestTitle] = useState('');
  const [questDesc, setQuestDesc] = useState('');
  const [npcName, setNpcName] = useState('');
  const [npcRole, setNpcRole] = useState('');
  const [npcRelation, setNpcRelation] = useState<NPCRelation>('neutro');
  const [npcLoc, setNpcLoc] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleQuestSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!questTitle.trim()) return;
    onAddQuest(questTitle, questDesc);
    setQuestTitle('');
    setQuestDesc('');
  };

  const handleNpcSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!npcName.trim()) return;
    onAddNpc(npcName, npcRole, npcRelation, npcLoc);
    setNpcName('');
    setNpcRole('');
    setNpcLoc('');
  };

  const handleNoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    if (editingNoteId) {
      onUpdateNote(editingNoteId, noteTitle, noteBody);
      setEditingNoteId(null);
    } else {
      onAddNote(noteTitle, noteBody);
    }
    setNoteTitle('');
    setNoteBody('');
  };

  return (
    <section className="ornate-frame flex shrink-0 flex-col gap-3 rounded-md bg-[var(--bg-scroll)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-heading block text-[9.5px] tracking-wider uppercase text-[var(--text-faint)]">
            Códice / {TABS.find((t) => t.id === tab)?.label}
          </span>
          <h3 className="font-heading text-sm font-bold text-[var(--border-brass-bright)]">
            Códice do Reino
          </h3>
        </div>
        <div className="flex flex-wrap gap-1">
          {onOpenSrdCompendium && (
            <button
              type="button"
              onClick={onOpenSrdCompendium}
              className="btn-brass font-heading cursor-pointer rounded px-2 py-1 text-[10px] font-bold uppercase"
            >
              SRD 5.2
            </button>
          )}
          <button
            type="button"
            onClick={onExportSave}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
          >
            Salvar Tomo
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
          >
            Carregar Tomo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportSaveFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[var(--border-faint)] pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`font-heading min-h-[44px] cursor-pointer rounded px-2 py-1 text-[10px] font-bold uppercase transition md:min-h-0 ${
              tab === t.id
                ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                : 'border border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)] hover:border-[var(--border-brass)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'lore' && (
        <div className="flex flex-col gap-2">
          <p className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2 text-xs italic text-[var(--text-sub)]">
            {memory}
          </p>
          <ul className="flex flex-col gap-1.5 text-xs">
            {codex.map((entry) => (
              <li
                key={entry.id}
                className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-2"
              >
                <strong className="font-heading block text-[11px] text-[var(--border-brass-bright)]">
                  {entry.name}
                </strong>
                <span className="text-[var(--text-sub)]">{entry.note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'quests' && (
        <div className="flex flex-col gap-2">
          <ul className="flex flex-col gap-1.5 text-xs">
            {quests.length === 0 && (
              <li className="italic text-[var(--text-faint)]">Nenhuma missão registrada.</li>
            )}
            {quests.map((q) => (
              <li
                key={q.id}
                className="surface-parchment relative flex flex-col gap-1 rounded border-2 border-[#9d7734] px-3 py-2.5 text-[#26170b] shadow-md"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#8e6d36]/40 pb-1">
                  <strong className="font-heading flex items-center gap-1.5 text-[11px] font-bold text-[#2b1a0c]">
                    <span
                      aria-hidden="true"
                      className={`inline-block h-2.5 w-2.5 rounded-full border border-[#f5d06e]/70 shadow-sm ${
                        q.status === 'concluida'
                          ? 'bg-emerald-700'
                          : q.status === 'falha'
                            ? 'bg-stone-600'
                            : 'bg-[#94231b]'
                      }`}
                    />
                    {q.title}
                  </strong>
                  <select
                    value={q.status}
                    onChange={(e) => onUpdateQuestStatus(q.id, e.target.value as QuestStatus)}
                    aria-label={`Status de ${q.title}`}
                    className={`rounded border px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                      q.status === 'concluida'
                        ? 'border-emerald-700 bg-emerald-900 text-emerald-100'
                        : q.status === 'falha'
                          ? 'border-rose-700 bg-rose-950 text-rose-100'
                          : 'border-[#8e241d] bg-[#781d16] text-[#f9ebd2]'
                    }`}
                  >
                    <option value="ativa">Ativa</option>
                    <option value="concluida">Concluída</option>
                    <option value="falha">Falha</option>
                  </select>
                </div>
                <span className="text-[11px] text-[#4a3219]">{q.description}</span>
              </li>
            ))}
          </ul>
          <form onSubmit={handleQuestSubmit} className="flex flex-col gap-1.5 pt-1">
            <input
              type="text"
              value={questTitle}
              onChange={(e) => setQuestTitle(e.target.value)}
              placeholder="Nova missão..."
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={questDesc}
                onChange={(e) => setQuestDesc(e.target.value)}
                placeholder="Objetivo..."
                className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
              />
              <button
                type="submit"
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
              >
                + Add
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'npcs' && (
        <div className="flex flex-col gap-2">
          <ul className="flex flex-col gap-1.5 text-xs">
            {npcs.length === 0 && (
              <li className="italic text-[var(--text-faint)]">Nenhum NPC encontrado ainda.</li>
            )}
            {npcs.map((n) => (
              <li
                key={n.id}
                className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="font-heading text-[11px] text-[var(--border-brass-bright)]">
                    {n.name}
                  </strong>
                  <span
                    className={`rounded px-1.5 py-px text-[9px] font-bold uppercase ${
                      n.relation === 'aliado'
                        ? 'bg-emerald-900/70 text-emerald-200'
                        : n.relation === 'hostil'
                          ? 'bg-rose-900/70 text-rose-200'
                          : 'bg-stone-700/80 text-stone-200'
                    }`}
                  >
                    {n.relation}
                  </span>
                </div>
                <span className="block text-[var(--text-sub)]">
                  {n.role} • {n.location}
                </span>
              </li>
            ))}
          </ul>
          <form onSubmit={handleNpcSubmit} className="grid grid-cols-2 gap-1.5 pt-1">
            <input
              type="text"
              value={npcName}
              onChange={(e) => setNpcName(e.target.value)}
              placeholder="Nome"
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            />
            <input
              type="text"
              value={npcRole}
              onChange={(e) => setNpcRole(e.target.value)}
              placeholder="Papel"
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            />
            <input
              type="text"
              value={npcLoc}
              onChange={(e) => setNpcLoc(e.target.value)}
              placeholder="Local"
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            />
            <div className="flex gap-1">
              <select
                value={npcRelation}
                onChange={(e) => setNpcRelation(e.target.value as NPCRelation)}
                className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-1 py-1 text-xs text-[var(--text-ink)]"
              >
                <option value="aliado">Aliado</option>
                <option value="neutro">Neutro</option>
                <option value="hostil">Hostil</option>
              </select>
              <button
                type="submit"
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] px-2 py-1 text-[10px] font-bold text-[var(--border-brass-bright)]"
              >
                +
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'bestiary' && (
        <ul className="flex flex-col gap-1.5 text-xs">
          {bestiary.length === 0 ? (
            <li className="italic text-[var(--text-faint)]">
              Enfrente criaturas em combate para desbloquear registros no bestiário.
            </li>
          ) : (
            bestiary.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-2"
              >
                <div>
                  <strong className="font-heading block text-[11px] text-[var(--border-brass-bright)]">
                    {b.name}
                  </strong>
                  <span className="text-[var(--text-sub)]">
                    CA {b.ac} • Dano obs.: {b.damageObserved}
                  </span>
                </div>
                <span className="font-heading rounded bg-[var(--bg-scroll)] px-2 py-0.5 text-[10px] text-amber-200">
                  Vitórias: {b.victories}
                </span>
              </li>
            ))
          )}
        </ul>
      )}

      {tab === 'decisions' && (
        <div className="flex flex-col gap-2 text-xs">
          {onAddDecision && (
            <form
              className="flex flex-col gap-1.5 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!decTitle.trim() || !decChoice.trim()) return;
                onAddDecision(decTitle.trim(), decChoice.trim());
                setDecTitle('');
                setDecChoice('');
              }}
            >
              <input
                type="text"
                value={decTitle}
                onChange={(e) => setDecTitle(e.target.value)}
                placeholder="Título da decisão (ex.: Destino do Prisioneiro)"
                className="rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-2 py-1 text-[11px] text-[var(--text-ink)]"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={decChoice}
                  onChange={(e) => setDecChoice(e.target.value)}
                  placeholder="O que você decidiu?"
                  className="min-w-0 flex-1 rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-2 py-1 text-[11px] text-[var(--text-ink)]"
                />
                <button
                  type="submit"
                  className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
                >
                  Registrar
                </button>
              </div>
            </form>
          )}
          <ul className="flex flex-col gap-1.5 border-l-2 border-[var(--border-brass)] pl-3">
            {decisionsLog.length === 0 && (
              <li className="italic text-[var(--text-faint)]">
                Nenhuma decisão-chave registrada ainda. Suas escolhas futuras aparecerão aqui e no contexto da IA.
              </li>
            )}
            {decisionsLog.map((d) => (
              <li key={d.id} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-2">
                <strong className="font-heading block text-[11px] text-[var(--border-brass-bright)]">
                  ❖ {d.title}
                </strong>
                <span className="block text-[11px] text-[var(--text-ink)]">{d.choice}</span>
                <span className="text-[9.5px] text-[var(--text-faint)]">
                  {d.worldTime} • {new Date(d.timestamp).toLocaleDateString('pt-BR')}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'repercussions' && (
        <div className="flex flex-col gap-3 text-xs">
          <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2.5">
            <h4 className="font-heading mb-2 text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]">
              Reputação com Facções
            </h4>
            <div className="flex flex-col gap-2">
              {FACTION_LABELS.map((fac) => {
                const val = factionReputation?.[fac.id] ?? (fac.id === 'sombras' ? 30 : 50);
                const pct = Math.max(0, Math.min(100, Math.round(((val + 100) / 200) * 100)));
                return (
                  <div key={fac.id}>
                    <div className="flex justify-between text-[10.5px]">
                      <strong className="font-heading text-[var(--text-ink)]">{fac.name}</strong>
                      <span className="text-amber-300">{val}</span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                      <div
                        className="h-full bg-gradient-to-r from-[#8f241d] via-[#cfa246] to-[#34d399]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[9.5px] text-[var(--text-faint)]">{fac.perk}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5">
            <h4 className="font-heading mb-1.5 text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]">
              Marcas &amp; Consequências ({consequenceFlags.length})
            </h4>
            {consequenceFlags.length === 0 ? (
              <p className="italic text-[var(--text-faint)]">
                Suas escolhas de Parley, pistas e contratos aparecerão aqui e influenciarão cenas futuras.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {consequenceFlags.map((flag) => (
                  <li
                    key={flag}
                    className="rounded border border-[var(--border-brass)]/60 bg-[var(--bg-scroll)] px-2 py-0.5 text-[10px] font-bold text-[#e5be67]"
                  >
                    {flag.replace(/_/g, ' ')}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="flex flex-col gap-2">
          <form onSubmit={handleNoteSubmit} className="flex flex-col gap-1.5">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Título da nota..."
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            />
            <textarea
              rows={2}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Anotações pessoais da jornada..."
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
              >
                {editingNoteId ? 'Atualizar Nota' : 'Adicionar Nota'}
              </button>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNoteId(null);
                    setNoteTitle('');
                    setNoteBody('');
                  }}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] px-2 py-1 text-[10px] uppercase text-[var(--text-sub)]"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
          <ul className="flex flex-col gap-1.5 text-xs">
            {notes.length === 0 && (
              <li className="italic text-[var(--text-faint)]">Seu diário pessoal está vazio.</li>
            )}
            {notes.map((n) => (
              <li
                key={n.id}
                className="flex flex-col gap-1 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="font-heading text-[11px] text-[var(--border-brass-bright)]">
                    {n.title}
                  </strong>
                  <div className="flex gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(n.id);
                        setNoteTitle(n.title);
                        setNoteBody(n.body);
                      }}
                      className="cursor-pointer text-[var(--text-sub)] hover:text-[var(--border-brass-bright)]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n.id)}
                      className="cursor-pointer text-[var(--text-sub)] hover:text-rose-400"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-[var(--text-sub)]">{n.body}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
