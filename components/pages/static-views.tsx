"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Accent, Crumb, Page } from "@/components/shared";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export function HelpView() {
  const { t } = useLocale();
  return (
    <Page narrow>
      <Crumb label={t.help.crumb} />
      <h1 className="text-4xl font-extrabold md:text-5xl">{t.help.title}<Accent /></h1>
      <Accordion className="mt-8">
        {t.help.faq.map((f, i) => (
          <AccordionItem key={f.q} value={i}>
            <AccordionTrigger className="text-left text-base font-bold">{f.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Page>
  );
}

export function PrivacyView() {
  const { t } = useLocale();
  return (
    <Page narrow>
      <Crumb label={t.privacy.crumb} />
      <h1 className="text-4xl font-extrabold md:text-5xl">{t.privacy.title}<Accent /></h1>
      <p className="mt-5 text-muted-foreground">{t.privacy.text}</p>
    </Page>
  );
}
