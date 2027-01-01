import { Fragment, useEffect, useRef, useState } from 'react';
import { GLOSSARY_TERMS } from '../data/achievements';

interface RichNarrationProps {
  text: string;
  typewriter?: boolean;
  enableDropcap?: boolean;
  onFinishTyping?: () => void;
  highlightQuery?: string;
}

const GLOSSARY_KEYS = Object.keys(GLOSSARY_TERMS);
const GLOSSARY_REGEX = new RegExp(`\\b(${GLOSSARY_KEYS.join('|')})\\b`, 'g');

function highlightGlossary(text: string, highlightQuery?: string) {
  const parts = text.split(GLOSSARY_REGEX);
  return parts.map((chunk, idx) => {
    if (GLOSSARY_TERMS[chunk]) {
      return (
        <abbr
          key={`g-${idx}`}
          title={`${chunk}: ${GLOSSARY_TERMS[chunk]}`}
          className="cursor-help border-b border-dotted border-[var(--border-brass-bright)] no-underline"
        >
          {highlightQuery ? highlightText(chunk, highlightQuery) : chunk}
        </abbr>
      );
    }
    return <Fragment key={`t-${idx}`}>{highlightText(chunk, highlightQuery)}</Fragment>;
  });
}

function renderInlineMarkdown(line: string, highlightQuery?: string) {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|"[^"]+"|“[^”]+”)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[var(--border-brass-bright)]">
          {highlightGlossary(part.slice(2, -2), highlightQuery)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-[var(--text-sub)]">
          {highlightGlossary(part.slice(1, -1), highlightQuery)}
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
          {highlightGlossary(part, highlightQuery)}
        </span>
      );
    }
    return <Fragment key={idx}>{highlightGlossary(part, highlightQuery)}</Fragment>;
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
  enableDropcap = false,
  onFinishTyping,
  highlightQuery,
}: RichNarrationProps) {
  const [visibleLen, setVisibleLen] = useState(typewriter ? 0 : text.length);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinishTyping);

  useEffect(() => {
    onFinishRef.current = onFinishTyping;
  }, [onFinishTyping]);

  useEffect(() => {
    finishedRef.current = false;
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
          return text.length;
        }
        return next;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [text, typewriter]);

  useEffect(() => {
    if (typewriter && visibleLen >= text.length && !finishedRef.current) {
      finishedRef.current = true;
      onFinishRef.current?.();
    }
  }, [typewriter, visibleLen, text.length]);

  const isTyping = typewriter && visibleLen < text.length;
  const rawShown = isTyping ? text.slice(0, visibleLen) : text;
  // Strip any unclosed trailing markdown delimiter while typing so raw "**" never blinks
  const shown = isTyping
    ? rawShown.replace(/\*{1,2}(?=[^*]*$)/g, (m, idx, full) => {
        const prefix = full.slice(0, idx);
        const count = (prefix.match(/\*/g) || []).length;
        return count % 2 === 0 ? '' : m;
      })
    : rawShown;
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
      className={`${enableDropcap ? 'dropcap-prose ' : ''}space-y-2 leading-relaxed text-[var(--text-ink)] ${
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
