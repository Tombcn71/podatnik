"use client";

import { CameraIcon, FileUpIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/providers/locale-provider";
import { improvePhoto } from "@/lib/photo";

const TEXT = {
  pl: {
    camera: "Zrób zdjęcie listu", cameraMore: "Dodaj stronę (zdjęcie)", file: "Wybierz plik", tips: "Połóż list płasko na stole. Dobre światło, cały arkusz w kadrze.", working: "Poprawiamy zdjęcie…",
    small: "Zdjęcie jest za małe. Zrób nowe, bliżej i w lepszym świetle.", blurry: "Zdjęcie jest nieostre. Zrób nowe: trzymaj telefon nieruchomo i poczekaj, aż obraz będzie ostry.", unreadable: "Nie udało się otworzyć zdjęcia. Spróbuj jeszcze raz.",
  },
  nl: {
    camera: "Maak een foto van de brief", cameraMore: "Pagina toevoegen (foto)", file: "Kies een bestand", tips: "Leg de brief plat op een tafel. Goed licht, het hele blad in beeld.", working: "Foto wordt verbeterd…",
    small: "De foto is te klein. Maak een nieuwe, dichterbij en met beter licht.", blurry: "De foto is onscherp. Maak een nieuwe: houd de telefoon stil en wacht tot het beeld scherp is.", unreadable: "De foto kon niet worden geopend. Probeer het opnieuw.",
  },
};

/** Camera of bestand kiezen; foto's worden op de telefoon verbeterd en gecontroleerd. */
export function PhotoInput({ onFiles, disabled, multiple, more }: { onFiles: (files: File[]) => void | Promise<void>; disabled?: boolean; multiple?: boolean; more?: boolean }) {
  const { locale } = useLocale();
  const x = TEXT[locale];
  const cam = useRef<HTMLInputElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  /** strict = foto van de camera: te kleine of onscherpe foto's worden afgekeurd. Een gekozen bestand wordt nooit afgekeurd. */
  async function handle(list: FileList | null, strict: boolean) {
    if (!list?.length) return;
    setNote(x.working);
    setBusy(true);
    const ok: File[] = [];
    let problem = "";
    for (const f of Array.from(list)) {
      const r = await improvePhoto(f);
      if (strict && (r.problem === "small" || r.problem === "blurry")) problem = x[r.problem];
      else ok.push(r.file);
    }
    setBusy(false);
    setNote(problem);
    if (ok.length) await onFiles(ok);
  }

  const off = disabled || busy;
  return (
    <div>
      {!more && <p className="mb-3 text-sm text-muted-foreground">{x.tips}</p>}
      <div className="flex flex-wrap gap-3">
        <input ref={cam} type="file" accept="image/*" capture="environment" className="sr-only" aria-label={x.camera} onChange={(e) => { void handle(e.target.files, true); e.target.value = ""; }} />
        <input ref={pick} type="file" multiple={multiple} accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label={x.file} onChange={(e) => { void handle(e.target.files, false); e.target.value = ""; }} />
        <Button type="button" disabled={off} onClick={() => cam.current?.click()} className="h-12 gap-2 rounded-lg px-6 text-base font-bold"><CameraIcon className="size-5" />{more ? x.cameraMore : x.camera}</Button>
        <Button type="button" variant="outline" disabled={off} onClick={() => pick.current?.click()} className="h-12 gap-2 rounded-lg px-6 text-base font-bold"><FileUpIcon className="size-5" />{x.file}</Button>
      </div>
      {note && <p role="status" className={`mt-3 text-sm font-semibold ${busy ? "text-navy" : "text-destructive"}`}>{note}</p>}
    </div>
  );
}
