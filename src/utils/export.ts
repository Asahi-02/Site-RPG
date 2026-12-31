import type { CampaignState } from '../types/rpg';

export function exportCampaignAsJson(state: CampaignState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cronica-${state.hero.name.toLowerCase().replace(/\s+/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildStoryMarkdown(state: CampaignState): string {
  const lines: string[] = [
    `# ${state.title}`,
    '',
    `**Herói:** ${state.hero.name} (${state.hero.archetype}, Nível ${state.hero.level})  `,
    `**Cenário:** ${state.title} • ${state.worldTime} • ${state.weather}`,
    '',
    '---',
    '',
  ];

  state.messages.forEach((msg) => {
    if (msg.role === 'dm') {
      lines.push(msg.text, '');
    } else if (msg.role === 'player') {
      lines.push(`> *${state.hero.name}:* “${msg.text}”`, '');
    } else if (msg.role === 'roll') {
      lines.push(`*${msg.text}*`, '');
    } else if (msg.role === 'loot') {
      lines.push(`- **${msg.text}**`, '');
    }
  });

  if (state.quests.length > 0) {
    lines.push('---', '', '## Missões', '');
    state.quests.forEach((q) => {
      lines.push(`- [${q.status === 'concluida' ? 'x' : ' '}] **${q.title}** — ${q.description}`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function exportStoryAsMarkdown(state: CampaignState): void {
  const content = buildStoryMarkdown(state);
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `conto-${state.hero.name.toLowerCase().replace(/\s+/g, '-')}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
