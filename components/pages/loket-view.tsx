"use client";

import { CameraIcon } from "lucide-react";
import Link from "next/link";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { INSTANTIES, INSTANTIE_NAAM, soortenVan } from "@/lib/zaken";

const TEXT = {
  pl: { title: "Wszystkie sprawy w jednym miejscu", brief: "Dostałem list", briefText: "Zrób zdjęcie. Sami rozpoznamy, od kogo jest i co możesz zrobić.", or: "Albo wybierz, co chcesz załatwić" },
  nl: { title: "Alles op één plek", brief: "Ik heb een brief gekregen", briefText: "Maak een foto. We herkennen zelf van wie hij is en wat je kunt doen.", or: "Of kies wat je wilt regelen" },
};

export function LoketView() {
  const { locale } = useLocale();
  const href = useHref();
  const x = TEXT[locale];
  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:px-8">
      <h1 className="text-3xl font-extrabold">{x.title}</h1>
      <Link href={href("/zaak/brief")} className="mt-6 flex items-center gap-4 rounded-xl border p-6 hover:border-navy">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-orange/15 text-brand-orange"><CameraIcon className="size-6" /></span>
        <span><b className="block text-xl">{x.brief}</b><span className="text-sm text-muted-foreground">{x.briefText}</span></span>
      </Link>
      <p className="mt-10 mb-4 text-sm font-bold tracking-wider text-muted-foreground uppercase">{x.or}</p>
      <div className="space-y-8">
        {INSTANTIES.map((i) => (
          <section key={i} aria-label={INSTANTIE_NAAM[i][locale]}>
            <h2 className="mb-3 text-lg font-extrabold text-navy">{INSTANTIE_NAAM[i][locale]}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {soortenVan(i).map((s) => (
                <Link key={s.id} href={href(s.link ?? `/zaak/${s.id}`)} className="rounded-xl border p-4 hover:border-navy">
                  <b className="block">{s.titel[locale]}</b>
                  <span className="text-sm text-muted-foreground">{s.uitleg[locale]}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
