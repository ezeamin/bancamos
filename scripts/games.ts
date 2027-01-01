// Prints the log of games, newest first. Read-only. It shows names and IP addresses: do not share it.
//   GCP_PROJECT_ID=bancamos GOOGLE_OAUTH_ACCESS_TOKEN="$(gcloud auth print-access-token)" pnpm games
type Value = {
  stringValue?: string;
  integerValue?: string;
  booleanValue?: boolean;
  timestampValue?: string;
  arrayValue?: { values?: Value[] };
  mapValue?: { fields: Record<string, Value> };
};
type Page = { documents?: { fields: Record<string, Value> }[]; nextPageToken?: string };

const MODES: Record<string, string> = { custom: "Personalizado", solo: "1 jugador" };

const clock = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

async function main() {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  const project = process.env.GCP_PROJECT_ID ?? "demo-bancamos";
  const token = emulator ? "owner" : process.env.GOOGLE_OAUTH_ACCESS_TOKEN;
  if (!token) throw new Error("Set GOOGLE_OAUTH_ACCESS_TOKEN (see the top of scripts/games.ts)");
  const base = emulator ? `http://${emulator}` : "https://firestore.googleapis.com";

  const all: Record<string, Value>[] = [];
  let next = "";
  do {
    const url = `${base}/v1/projects/${project}/databases/(default)/documents/games?pageSize=300&pageToken=${next}`;
    const res = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Firestore answered ${res.status}`);
    const page = (await res.json()) as Page;
    all.push(...(page.documents ?? []).map((d) => d.fields));
    next = page.nextPageToken ?? "";
  } while (next);

  const at = (f: Record<string, Value>, key: string) => new Date(f[key]?.timestampValue ?? 0);
  all.sort((a, b) => at(b, "startedAt").getTime() - at(a, "startedAt").getTime());
  const rows = all.map((f) => ({
    inicio: clock.format(at(f, "startedAt")),
    fin: clock.format(at(f, "endedAt")),
    minutos: Math.round((at(f, "endedAt").getTime() - at(f, "startedAt").getTime()) / 60_000),
    cartas: Number(f.rounds?.integerValue ?? 0),
    completa: f.finished?.booleanValue ? "sí" : "no",
    modo: MODES[f.mode?.stringValue ?? ""] ?? "Clásico",
    anfitrion: f.host?.mapValue?.fields.name?.stringValue ?? "",
    ip: f.host?.mapValue?.fields.ip?.stringValue ?? "",
    jugadores: (f.players?.arrayValue?.values ?? []).map((v) => v.stringValue).join(", "),
  }));
  if (rows.length) console.table(rows);
  else console.log("No games logged yet");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

export {}; // a module of its own, apart from the other scripts
