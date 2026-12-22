import { PageTitle } from "@/components/admin/page-title";
import { PasswordForm, ProfileForm, SessionsCard } from "@/components/admin/profile-forms";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Your account" };

export default async function ProfilePage() {
  const admin = await requireAdmin();
  const others = await prisma.session.count({ where: { adminId: admin.id, id: { not: admin.sessionId }, expiresAt: { gt: new Date() } } });
  return (
    <>
      <PageTitle title="Your account" />
      <div className="grid max-w-2xl gap-6"><ProfileForm key={admin.email} name={admin.name} email={admin.email} /><PasswordForm /><SessionsCard others={others} /></div>
    </>
  );
}
