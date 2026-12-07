import { isAdmin } from "@/lib/auth";
import { getAdminStats, DEFAULT_DATA } from "@/lib/adminData";
import { sanitizeAiConfigForClient } from "@/lib/aiConfig";
import AdminLogin from "../AdminLogin";
import AiClient from "./AiClient";
import { LoadError } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  if (!(await isAdmin())) {
    return <AdminLogin />;
  }

  let data = DEFAULT_DATA;
  try {
    data = await getAdminStats(1, "ai");
  } catch (e) {
    return (
      <LoadError message={`${e.message}. Cek konfigurasi Supabase.`} />
    );
  }

  const safeSettings = {
    ...(data.settings || {}),
    ai_config: sanitizeAiConfigForClient(data.settings?.ai_config || {}),
  };

  return <AiClient settings={safeSettings} />;
}
