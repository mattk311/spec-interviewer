import { Demo } from "@/components/Demo";
import { hasApiKey, publicConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const config = publicConfig();
  return <Demo configured={hasApiKey()} model={config.model} maxUserTurns={config.maxUserTurns} />;
}
