import { PageTitle } from "@/components/admin/page-title";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/auth/guard";
import { getSettings } from "@/lib/settings";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "Website settings" };

export default async function SettingsPage() {
  await requireAdmin("settings:manage");
  const settings = await getSettings();
  return (
    <>
      <PageTitle title="Website settings" description="Changes appear on the website as soon as you save." />
      <SettingsForm values={{ ...settings, maintenanceMode: settings.maintenanceMode || "false" }} imageMb={uploadLimits().image} />
    </>
  );
}
