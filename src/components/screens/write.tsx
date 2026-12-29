"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { PHRASES, PHRASE_MAX, cleanPhrase } from "@/domain/rules";

const STARTS = ["Volver a ", "Nunca más ", "Lo que pasó en ", "Que siempre ", "Prestarle "];
const EXAMPLES = ["Irnos de vacaciones todos juntos", "Que lleguemos tarde a todos lados"];

/** Where each player writes their cards. Sits high on the screen, so the keyboard does not cover it. */
export function WriteSheet({
  open,
  mine,
  onClose,
  onSave,
}: {
  open: boolean;
  mine: string[];
  onClose: () => void;
  onSave: (texts: string[]) => Promise<boolean>;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Tus frases" tall>
      <WriteForm mine={mine} onClose={onClose} onSave={onSave} />
    </Sheet>
  );
}

function WriteForm({ mine, onClose, onSave }: Omit<Parameters<typeof WriteSheet>[0], "open">) {
  const [texts, setTexts] = useState(() =>
    Array.from({ length: PHRASES }, (_, i) => mine[i] ?? ""),
  );
  const [busy, setBusy] = useState(false);
  const fields = useRef<(HTMLTextAreaElement | null)[]>([]);
  const last = useRef(0);
  const ready = texts.map(cleanPhrase).filter(Boolean);

  const put = (i: number, text: string) =>
    setTexts((all) => all.map((t, j) => (j === i ? text : t)));
  /** Puts the beginning in the field in use, or in the first free one. Never over something written. */
  const begin = (start: string) => {
    const free = (i: number) => !texts[i]!.trim() || STARTS.includes(texts[i]!);
    const i = free(last.current) ? last.current : texts.findIndex((_, j) => free(j));
    if (i < 0) return;
    put(i, start);
    fields.current[i]?.focus();
  };

  return (
    <form
      className="write"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || !ready.length) return;
        setBusy(true);
        if (await onSave(ready)) onClose();
        else setBusy(false);
      }}
    >
      <p className="write-help">La mesa vota si las banca. Nadie ve quién escribió cada una.</p>
      {texts.map((text, i) => (
        <textarea
          key={i}
          ref={(el) => {
            fields.current[i] = el;
          }}
          aria-label={`Frase ${i + 1}`}
          value={text}
          rows={2}
          maxLength={PHRASE_MAX}
          placeholder={EXAMPLES[i]}
          enterKeyHint={i + 1 < texts.length ? "next" : "done"}
          onFocus={() => (last.current = i)}
          onChange={(e) => put(i, e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            const next = fields.current[i + 1];
            if (next) next.focus();
            else e.currentTarget.blur();
          }}
        />
      ))}
      <Button type="submit" busy={busy} disabled={!ready.length}>
        {busy ? "Guardando…" : ready.length === 1 ? "Listo, con una sola" : "Listo"}
      </Button>
      <p className="write-help">¿No se te ocurre nada? Empezá con:</p>
      <div className="starts">
        {STARTS.map((s) => (
          <button key={s} type="button" onClick={() => begin(s)}>
            {s.trim()}…
          </button>
        ))}
      </div>
    </form>
  );
}
