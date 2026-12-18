import type { ReactNode } from "react";

/** Zet links in het antwoord om naar klikbare links. */
export function linkify(text: string): ReactNode[] {
  return text.split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
    if (!/^https?:\/\//.test(part)) return part;
    const url = part.replace(/[.,)]+$/, "");
    return (
      <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="break-all underline">
        {part}
      </a>
    );
  });
}

/** Haalt de keuzeknoppen uit het antwoord: de laatste regel [opties: A | B | C]. */
export function splitOptions(raw: string): { text: string; options: string[] } {
  const t = raw.trim();
  const m = t.match(/\n?\[opties:\s*([^\]]+)\]\s*$/);
  if (!m) return { text: t, options: [] };
  return { text: t.slice(0, m.index).trim(), options: m[1].split("|").map((o) => o.trim()).filter(Boolean) };
}
