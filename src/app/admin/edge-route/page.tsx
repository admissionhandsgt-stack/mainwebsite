import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import EdgeRoute from "@/components/admin/EdgeRoute";

export const dynamic = "force-dynamic";

/** Fast India routing (lib/edgeRoute.ts): www served from India for Jio and Airtel, with automatic fallback. */
export default async function EdgeRoutePage() {
  // A server page renders into the HTML before any client-side guard runs, so it checks the session itself.
  const user = await getSessionUser();
  if (!user) redirect("/admin");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Fast India routing"
        description="Jio and Airtel send the site's normal Cloudflare address abroad (Singapore, Marseille). The fast route uses Cloudflare addresses those networks reach in India. A watchdog checks every address twice a minute and falls back to the normal route by itself the moment anything is wrong."
      />
      <EdgeRoute />
    </div>
  );
}
