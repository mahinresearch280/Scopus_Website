import { Users } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/public/page-parts";
import { TeamDirectory } from "@/components/public/team-directory";
import { getTeam } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () => pageMetadata({ title: "Team", description: "The people who lead and carry out the laboratory's research.", path: "/team" });

export default async function TeamPage() {
  const team = await getTeam();
  return (
    <>
      <PageHeader title="Our team" intro="The people who lead and carry out the laboratory's research." />
      <div className="shell py-12 sm:py-16">
        {team.length ? <TeamDirectory members={team.map(({ id, slug, name, designation, category, biography, researchInterests, affiliation, photoId }) => ({
          id, slug, name, designation, category, biography, researchInterests, affiliation, photoId,
        }))} /> : <EmptyState icon={Users} title="No team members yet">Profiles will appear here once they are added.</EmptyState>}
      </div>
    </>
  );
}
