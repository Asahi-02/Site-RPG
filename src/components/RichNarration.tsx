import { Fragment, useEffect, useState } from 'react';

interface RichNarrationProps {
  text: string;
  typewriter?: boolean;
  onFinishTyping?: () => void;
  highlightQuery?: string;
}

function renderInlineMarkdown(line: string, highlightQuery?: string) {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|"[^"]+"|“[^”]+”)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[var(--border-brass-bright)]">
          {highlightText(part.slice(2, -2), highlightQuery)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-[var(--text-sub)]">
          {highlightText(part.slice(1, -1), highlightQuery)}
        </em>
      );
    }
    if (
      (part.startsWith('"') && part.endsWith('"') && part.length > 2) ||
      (part.startsWith('“') && part.endsWith('”') && part.length > 2)
    ) {
      return (
        <span
          key={idx}
          className="rounded-xs bg-[var(--bg-inset)]/70 px-1 italic text-[var(--text-ink)]"
        >
          {highlightText(part, highlightQuery)}
        </span>
      );
    }
    return <Fragment key={idx}>{highlightText(part, highlightQuery)}</Fragment>;
  });
}

function highlightText(text: string, query?: string) {
  const q = query?.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((p, i) =>
    p.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className="rounded-xs bg-amber-400/40 px-0.5 text-[var(--text-ink)]">
        {p}
      </mark>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );
}

export function RichNarration({
  text,
  typewriter = false,
  onFinishTyping,
  highlightQuery,
}: RichNarrationProps) {
  const [visibleLen, setVisibleLen] = useState(typewriter ? 0 : text.length);

  useEffect(() => {
    if (!typewriter) {
      setVisibleLen(text.length);
      return;
    }
    setVisibleLen(0);
    const step = Math.max(2, Math.ceil(text.length / 75));
    const timer = window.setInterval(() => {
      setVisibleLen((prev) => {
        const next = prev + step;
        if (next >= text.length) {
          window.clearInterval(timer);
          onFinishTyping?.();
          return text.length;
        }
        return next;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [text, typewriter, onFinishTyping]);

  const isTyping = typewriter && visibleLen < text.length;
  const shown = isTyping ? text.slice(0, visibleLen) : text;
  const paragraphs = shown.split(/\n+/).filter(Boolean);

  return (
    <div
      onClick={() => {
        if (isTyping) {
          setVisibleLen(text.length);
          onFinishTyping?.();
        }
      }}
      title={isTyping ? 'Clique para revelar todo o texto imediatamente' : undefined}
      className={`dropcap-prose space-y-2 leading-relaxed text-[var(--text-ink)] ${
        isTyping ? 'cursor-pointer' : ''
      }`}
    >
      {paragraphs.map((p, i) => (
        <p key={i}>
          {renderInlineMarkdown(p, highlightQuery)}
          {isTyping && i === paragraphs.length - 1 && (
            <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[var(--border-brass-bright)] align-middle" />
          )}
        </p>
      ))}
    </div>
  );
}
