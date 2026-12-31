import type { MapNode } from '../types/rpg';
import { Modal } from './ui/Modal';

interface KingdomMapModalProps {
  open: boolean;
  title: string;
  nodes: MapNode[];
  onClose: () => void;
  onTravel: (node: MapNode) => void;
}

export function KingdomMapModal({ open, title, nodes, onClose, onTravel }: KingdomMapModalProps) {
  const edges: Array<{ from: MapNode; to: MapNode; key: string }> = [];
  const seen = new Set<string>();

  nodes.forEach((node) => {
    node.connections.forEach((targetId) => {
      const target = nodes.find((n) => n.id === targetId);
      if (!target) return;
      const edgeKey = [node.id, target.id].sort().join('--');
      if (seen.has(edgeKey)) return;
      seen.add(edgeKey);
      edges.push({ from: node, to: target, key: edgeKey });
    });
  });

  return (
    <Modal open={open} onClose={onClose} title={`🗺 Mapa — ${title}`} maxWidthClass="max-w-xl">
      <div className="flex flex-col gap-3 p-5">
        <p className="text-xs italic text-[var(--text-sub)]">
          Clique em qualquer região descoberta para viajar até lá (envia a ação de viagem ao Mestre
          e avança o tempo do dia).
        </p>

        <div className="overflow-hidden rounded-lg border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2">
          <svg viewBox="0 0 360 250" className="h-auto w-full" role="img" aria-label={`Mapa de ${title}`}>
            {edges.map(({ from, to, key }) => (
              <line
                key={key}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="rgba(207, 162, 70, 0.45)"
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
            ))}
            {nodes.map((node) => {
              const isCurrent = node.status === 'current';
              const isLocked = node.status === 'locked';
              const fill = isCurrent ? '#e3b34c' : isLocked ? '#33291f' : '#2c4c39';
              const stroke = isCurrent ? '#fff2cc' : isLocked ? '#6b5a45' : '#8ed6a8';
              return (
                <g
                  key={node.id}
                  onClick={() => {
                    if (!isLocked && !isCurrent) {
                      onTravel(node);
                      onClose();
                    }
                  }}
                  className={isLocked || isCurrent ? 'cursor-default' : 'cursor-pointer'}
                >
                  <circle cx={node.x} cy={node.y} r={isCurrent ? 18 : 14} fill={fill} stroke={stroke} strokeWidth="2.5" />
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fill={isCurrent ? '#1b120b' : '#f3e6ca'}
                    fontWeight="bold"
                  >
                    {isCurrent ? '★' : isLocked ? '🔒' : '✦'}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 30}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill={isLocked ? '#99825d' : '#f3e6ca'}
                    fontWeight="bold"
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {nodes.map((node) => (
            <li
              key={node.id}
              className="flex items-center justify-between gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-2 text-xs"
            >
              <div className="min-w-0">
                <strong className="font-heading block truncate text-[11px] text-[var(--border-brass-bright)]">
                  {node.name}
                </strong>
                <span className="block truncate text-[10px] text-[var(--text-sub)]">
                  {node.description}
                </span>
              </div>
              {node.status === 'current' ? (
                <span className="font-heading shrink-0 text-[9.5px] font-bold uppercase text-amber-300">
                  Atual
                </span>
              ) : node.status === 'locked' ? (
                <span className="font-heading shrink-0 text-[9.5px] uppercase text-[var(--text-faint)]">
                  Bloq.
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onTravel(node);
                    onClose();
                  }}
                  className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-0.5 text-[9.5px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
                >
                  Viajar
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
