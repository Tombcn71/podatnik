type Kind = "tax" | "debt";
type Draft = { values: Record<string, string>; step: number };

const key = (kind: Kind) => `podatnik-draft-${kind}`;

/** Concept alleen in de browser (sessionStorage), nooit op de server, tot de gebruiker is ingelogd. */
export function saveDraft(kind: Kind, draft: Draft) {
  try {
    sessionStorage.setItem(key(kind), JSON.stringify(draft));
  } catch {
    /* opslag niet beschikbaar */
  }
}

export function loadDraft(kind: Kind): Draft | null {
  try {
    const raw = sessionStorage.getItem(key(kind));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function clearDraft(kind: Kind) {
  try {
    sessionStorage.removeItem(key(kind));
  } catch {
    /* niets te wissen */
  }
}
