"use client";
import { useState } from "react";
import { ACCESS_LENGTH } from "@/domain/rules";
import { Button } from "./button";

/** Asks the host for the code. `onTry` resolves to an error to show, or to "" if it was right. */
export function AccessGate({ onTry }: { onTry: (pin: string) => Promise<string> }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="gate"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || pin.length !== ACCESS_LENGTH) return;
        setBusy(true);
        const wrong = await onTry(pin);
        if (!wrong) return;
        setError(wrong);
        setPin("");
        setBusy(false);
      }}
    >
      <p className="gate-help">
        Por una cuestión de costos, el juego no está abierto al público. Ingresá el código que te
        autorizó el creador.
      </p>
      <input
        className="code-input wide"
        aria-label="Código de 4 dígitos"
        value={pin}
        autoFocus
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="go"
        placeholder="····"
        onChange={(e) => {
          setPin(e.target.value.replace(/[^0-9]/g, "").slice(0, ACCESS_LENGTH));
          setError("");
        }}
      />
      <p className="fine" role="alert">
        {error}
      </p>
      <Button type="submit" busy={busy} disabled={pin.length !== ACCESS_LENGTH}>
        {busy ? "Revisando…" : "Continuar"}
      </Button>
    </form>
  );
}
