import "server-only";
import { redirect } from "next/navigation";
import { can, type Permission } from "./permissions";
import { getCurrentAdmin, type CurrentAdmin } from "./session";

/**
 * Call at the top of every admin page. The layout also checks, but layouts are not re-run on
 * every navigation, so a page must never rely on its layout for access control.
 */
export async function requireAdmin(permission?: Permission): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !can(admin.role, permission)) redirect("/admin?denied=1");
  return admin;
}
