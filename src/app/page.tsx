import { DebugStrip } from "@/components/ui/debug-strip";
import { Home } from "@/components/screens/home";
import { webConfig } from "./config";

export const dynamic = "force-dynamic";

export default function Page() {
  const config = webConfig();
  return (
    <>
      {config.debug && <DebugStrip />}
      <Home config={config} />
    </>
  );
}
