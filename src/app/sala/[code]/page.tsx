import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { webConfig } from "@/app/config";
import { DebugStrip } from "@/components/ui/debug-strip";
import { RoomScreen } from "@/components/screens/room";
import { isCode, normalizeCode } from "@/domain/rules";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/sala/[code]">): Promise<Metadata> {
  const code = normalizeCode((await params).code);
  return { title: `Sala ${code}`, robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/sala/[code]">) {
  const raw = (await params).code;
  const code = normalizeCode(raw);
  if (!isCode(code)) redirect("/");
  if (code !== raw) redirect(`/sala/${code}`);
  const config = webConfig();
  return (
    <>
      {config.debug && <DebugStrip />}
      <RoomScreen config={config} code={code} />
    </>
  );
}
