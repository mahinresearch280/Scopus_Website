import { ArrowUpRight, BookOpenText, Code2, GraduationCap, Globe, Network, SquarePlay } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SocialLink { label: string; href: string }

function SocialMark({ label }: { label: string }) {
  const name = label.toLowerCase();
  if (name.includes("linkedin")) return <span className="grid size-5 place-items-center rounded-[3px] bg-[#0a66c2] text-[10px] font-bold leading-none text-white">in</span>;
  if (name.includes("facebook")) return <span className="grid size-5 place-items-center rounded-full bg-[#1877f2] text-xs font-bold leading-none text-white">f</span>;
  if (name === "x" || name.startsWith("x ")) return <span className="grid size-5 place-items-center text-xs font-bold leading-none">X</span>;
  if (name.includes("researchgate")) return <Network className="size-4" aria-hidden />;
  if (name.includes("scholar")) return <GraduationCap className="size-4" aria-hidden />;
  if (name.includes("github")) return <Code2 className="size-4" aria-hidden />;
  if (name.includes("youtube")) return <SquarePlay className="size-4" aria-hidden />;
  if (name.includes("academia") || name.includes("medium") || name.includes("cureus")) return <BookOpenText className="size-4" aria-hidden />;
  return <Globe className="size-4" aria-hidden />;
}

export function SocialLinks({ links, tone = "light", className }: { links: SocialLink[]; tone?: "light" | "dark"; className?: string }) {
  if (!links.length) return null;
  const theme = tone === "dark"
    ? "border-white/15 bg-white/[0.04] text-white/80 hover:border-cyan/40 hover:bg-white/[0.08] hover:text-white"
    : "border-border bg-card text-foreground hover:border-royal/40 hover:bg-accent";

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {links.map(({ label, href }) => (
        <a key={`${label}-${href}`} href={href} target="_blank" rel="noopener noreferrer"
          className={cn("inline-flex min-h-10 items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-offset-2", theme)}>
          <span className="grid size-5 shrink-0 place-items-center text-primary" aria-hidden><SocialMark label={label} /></span>
          <span>{label}</span>
          <ArrowUpRight className="size-3.5 text-muted-foreground" aria-hidden />
        </a>
      ))}
    </div>
  );
}
