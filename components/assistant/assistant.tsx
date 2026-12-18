"use client";

import { MicIcon, SparklesIcon, XIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { linkify, splitOptions } from "@/components/assistant/chat-text";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { useOffice } from "@/lib/use-office";
import { cn } from "@/lib/utils";

type Message = { role: "klant" | "chat"; text: string };

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechCtor = new () => SpeechRecognitionLike;

function speechCtor(): SpeechCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function Assistant() {
  const { locale, t } = useLocale();
  const office = useOffice();
  const x = t.assistant;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ role: "chat", text: x.welcome }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState(0);
  const [listening, setListening] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const recognizer = useRef<SpeechRecognitionLike | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLDivElement>(null);

  useEffect(() => setCanSpeak(!!speechCtor()), []);

  // Wisselt de taal en is er nog geen gesprek, dan begint de begroeting in de nieuwe taal.
  useEffect(() => {
    setMessages((m) => (m.length === 1 ? [{ role: "chat", text: x.welcome }] : m));
    setTyped(0);
  }, [x.welcome]);

  // De begroeting wordt letter voor letter getypt, als een echte assistent.
  const welcome = messages[0].text;
  useEffect(() => {
    if (!open || typed >= welcome.length) return;
    const timer = setTimeout(() => setTyped((n) => Math.min(welcome.length, n + 2)), 28);
    return () => clearTimeout(timer);
  }, [open, typed, welcome]);
  const typingDone = typed >= welcome.length;

  // Een nieuw antwoord begint bovenaan in beeld; eigen vraag en "even denken" gaan naar onder.
  useEffect(() => {
    const c = list.current;
    if (!c) return;
    const l = messages[messages.length - 1];
    if (messages.length === 1) c.scrollTo({ top: 0 });
    else if (!busy && l?.role === "chat" && last.current) c.scrollTo({ top: Math.max(0, last.current.offsetTop - 12), behavior: "smooth" });
    else c.scrollTo({ top: c.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const send = useCallback(
    async (question?: string) => {
      const text = (question ?? input).trim();
      if (!text || busy) return;
      const next: Message[] = [...messages, { role: "klant", text }];
      setMessages(next);
      setInput("");
      setBusy(true);
      try {
        const r = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ berichten: next, taal: locale }),
        });
        const d = (await r.json()) as { tekst?: string; fout?: string };
        setMessages([...next, { role: "chat", text: d.tekst ?? d.fout ?? x.error }]);
      } catch {
        setMessages([...next, { role: "chat", text: x.errorShort }]);
      }
      setBusy(false);
    },
    [input, busy, messages, locale, x.error, x.errorShort],
  );

  function toggleMic() {
    const SR = speechCtor();
    if (!SR) return;
    if (listening) {
      recognizer.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = x.speechLang;
    rec.interimResults = true;
    rec.continuous = false;
    const before = input ? `${input.trim()} ` : "";
    rec.onresult = (e) => setInput(before + Array.from(e.results).map((r) => r[0].transcript).join(""));
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognizer.current = rec;
    setListening(true);
    rec.start();
  }

  const lastMessage = messages[messages.length - 1];
  const lastOptions = !busy && messages.length > 1 && lastMessage.role === "chat" ? splitOptions(lastMessage.text).options : [];
  const chipClass = "h-auto rounded-full border-navy/40 bg-background px-3.5 py-2 text-sm font-semibold whitespace-normal text-navy hover:bg-navy hover:text-white";

  if (office) return null;

  if (!open) {
    return (
      <div className="fixed right-4 bottom-4 z-50 pb-[env(safe-area-inset-bottom)] sm:right-6 sm:bottom-6">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-navy/25 [animation-duration:2.4s]" />
        <Button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={x.open}
          className="relative h-14 w-auto gap-2.5 overflow-hidden rounded-full bg-navy py-0 pr-5 pl-2 text-sm font-extrabold text-white shadow-2xl ring-2 ring-white hover:bg-navy/90 sm:h-[68px] sm:gap-3 sm:pl-3 sm:pr-6 sm:text-[17px]"
        >
          <span aria-hidden="true" className="animate-orb-glans pointer-events-none absolute top-0 left-[-60%] h-full w-[40%] -skew-x-[20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-navy sm:size-12">
            <SparklesIcon className="size-6 fill-brand-orange stroke-brand-orange sm:size-7" />
          </span>
          <span className="relative flex min-w-0 flex-col items-start text-left leading-tight">
            <span>{x.open}</span>
            <span className="text-[11px] font-medium opacity-85 sm:text-xs">{x.openHint}</span>
          </span>
        </Button>
      </div>
    );
  }

  return (
    <div role="dialog" aria-label={x.title} className="fixed inset-0 z-50 flex flex-col bg-background sm:inset-auto sm:right-5 sm:bottom-5 sm:h-[min(560px,calc(100dvh-2.5rem))] sm:w-[360px] sm:overflow-hidden sm:rounded-2xl sm:shadow-2xl sm:ring-1 sm:ring-border">
      <div className="relative flex items-center gap-3 overflow-hidden bg-navy px-4 py-3 text-white">
        <span aria-hidden="true" className="animate-orb-glans pointer-events-none absolute top-0 left-[-60%] h-full w-[40%] -skew-x-[20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        <div className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-navy">
          <SparklesIcon className="size-6 fill-current" />
        </div>
        <div className="relative z-10 min-w-0 flex-1">
          <p className="text-[15px] leading-tight font-bold tracking-[0.12em] uppercase">{x.title}</p>
          <p className="mt-0.5 text-xs opacity-90">{x.subtitle}</p>
        </div>
        <Button type="button" variant="ghost" size="icon" aria-label={x.close} onClick={() => setOpen(false)} className="relative z-10 size-9 rounded-full text-white/90 hover:bg-white/15 hover:text-white">
          <XIcon className="size-5" />
        </Button>
      </div>

      <div ref={list} className="relative flex-1 space-y-3 overflow-y-auto bg-muted p-4">
        {messages.map((m, i) => (
          <div key={i} ref={i === messages.length - 1 ? last : undefined} className={cn("flex", m.role === "klant" ? "justify-end" : "justify-start")}>
            <p className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-snug whitespace-pre-wrap", m.role === "klant" ? "bg-navy/10 text-navy" : "bg-background text-foreground shadow-sm")}>
              {i === 0 ? (
                <>
                  {linkify(welcome.slice(0, typed))}
                  {!typingDone && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-navy" />}
                </>
              ) : (
                linkify(splitOptions(m.text).text)
              )}
            </p>
          </div>
        ))}
        {typingDone && !messages.some((m) => m.role === "klant") && (
          <div className="flex flex-wrap gap-2 pt-1">
            {x.quickReplies.map((q) => (
              <Button key={q} type="button" variant="outline" onClick={() => send(q)} className={chipClass}>{q}</Button>
            ))}
          </div>
        )}
        {lastOptions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {lastOptions.map((o) => (
              <Button key={o} type="button" variant="outline" onClick={() => send(o)} className={chipClass}>{o}</Button>
            ))}
          </div>
        )}
        {busy && <p className="text-sm text-muted-foreground" role="status">{x.thinking}</p>}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex gap-2 border-t bg-background p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={x.placeholder}
          aria-label={x.placeholder}
          className="h-11 min-w-0 flex-1 rounded-full border border-input px-4 text-base outline-none focus-visible:border-navy md:text-[15px]"
        />
        {canSpeak && (
          <Button type="button" variant="outline" size="icon" onClick={toggleMic} aria-label={listening ? x.micStop : x.micStart} className={cn("size-11 shrink-0 rounded-full", listening ? "animate-pulse border-destructive bg-destructive/10 text-destructive" : "text-navy")}>
            <MicIcon className="size-5" />
          </Button>
        )}
        <Button type="submit" disabled={busy || !input.trim()} className="h-11 rounded-full bg-navy px-5 font-bold text-white hover:bg-navy/90">{x.send}</Button>
      </form>
    </div>
  );
}
