import { Home } from "@/components/screens/home";
import { webConfig } from "./config";

export const dynamic = "force-dynamic";

export default function Page() {
  return <Home config={webConfig()} />;
}
