"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { PhotoInput } from "@/components/wizard/photo-input";
import { savePending, type PendingPage } from "@/lib/pending-upload";
import { safeName, UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/upload";
import { useUserId } from "@/lib/use-user-id";

const TEXT = {
  pl: { title: (k: string) => (k ? `Dostałem list od: ${k}` : "Dostałem list"), text: "Zrób zdjęcie albo wgraj plik. Sami rozpoznamy, co to za pismo i co możesz zrobić.", sending: "Wgrywamy…", error: "Ten plik nie jest obsługiwany lub jest za duży." },
  nl: { title: (k: string) => (k ? `Ik heb een brief van ${k}` : "Ik heb een brief gekregen"), text: "Maak een foto of upload het bestand. We herkennen zelf wat het is en wat je kunt doen.", sending: "Bezig met uploaden…", error: "Dit bestand wordt niet ondersteund of is te groot." },
};

/** Upload-veld op de landingspagina's: foto maken of bestand kiezen, daarna door naar het aanvraagscherm. */
export function BriefUpload({ authority }: { authority: string }) {
  const { locale } = useLocale();
  const x = TEXT[locale];
  const href = useHref();
  const router = useRouter();
  const userId = useUserId();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function onFiles(files: File[]) {
    if (!userId || !files.length) return;
    setBusy(true);
    setNote(x.sending);
    const pages: PendingPage[] = [];
    for (const f of files) {
      if (!UPLOAD_TYPES.includes(f.type) || f.size > UPLOAD_MAX_BYTES) {
        setNote(x.error);
        setBusy(false);
        return;
      }
      try {
        const r = await upload(`jaaropgaven/${userId}/${safeName(f.name)}`, f, { access: "private", handleUploadUrl: "/api/upload" });
        pages.push({ pathname: r.pathname, name: f.name, type: f.type });
      } catch {
        setNote(x.error);
        setBusy(false);
        return;
      }
    }
    savePending(pages);
    router.push(href("/zaak/brief"));
  }

  return (
    <section aria-label={x.title(authority)} className="mt-6 max-w-xl rounded-xl border-2 border-navy bg-background p-5 text-navy">
      <h2 className="text-lg font-extrabold">{x.title(authority)}</h2>
      <p className="mt-1 mb-4 text-sm">{x.text}</p>
      <PhotoInput disabled={busy || !userId} onFiles={onFiles} />
      {note && <p role="status" className="mt-3 text-sm font-semibold">{note}</p>}
    </section>
  );
}
