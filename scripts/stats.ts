// Prints how many times each card was banked. Read-only.
//   GCP_PROJECT_ID=bancamos GOOGLE_OAUTH_ACCESS_TOKEN="$(gcloud auth print-access-token)" pnpm stats
type Value = { stringValue?: string; integerValue?: string };
type Page = { documents?: { fields: Record<string, Value> }[]; nextPageToken?: string };

async function main() {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  const project = process.env.GCP_PROJECT_ID ?? "demo-bancamos";
  const token = emulator ? "owner" : process.env.GOOGLE_OAUTH_ACCESS_TOKEN;
  if (!token) throw new Error("Set GOOGLE_OAUTH_ACCESS_TOKEN (see the top of scripts/stats.ts)");
  const base = emulator ? `http://${emulator}` : "https://firestore.googleapis.com";

  const rows: { carta: string; mazo: string; banco: number; noBanco: number; "%": number }[] = [];
  let next = "";
  do {
    const url = `${base}/v1/projects/${project}/databases/(default)/documents/stats?pageSize=300&pageToken=${next}`;
    const res = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Firestore answered ${res.status}`);
    const page = (await res.json()) as Page;
    for (const { fields: f } of page.documents ?? []) {
      const banco = Number(f.banco?.integerValue ?? 0);
      const noBanco = Number(f.noBanco?.integerValue ?? 0);
      rows.push({
        carta: f.text?.stringValue ?? "",
        mazo: f.deckId?.stringValue ?? "",
        banco,
        noBanco,
        "%": Math.round((100 * banco) / (banco + noBanco)),
      });
    }
    next = page.nextPageToken ?? "";
  } while (next);

  rows.sort((a, b) => b.banco + b.noBanco - (a.banco + a.noBanco));
  if (rows.length) console.table(rows);
  else console.log("No votes counted yet");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

export {}; // a module of its own, apart from the other scripts
