/** Pagina's die op een landingspagina zijn geüpload en in het aanvraagscherm worden doorgelezen. */
const KEY = "podatnik-brief";
export type PendingPage = { pathname: string; name: string; type: string };

export function savePending(pages: PendingPage[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(pages));
  } catch {
    /* zonder opslag begint de klant gewoon in het aanvraagscherm */
  }
}

export function takePending(): PendingPage[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
