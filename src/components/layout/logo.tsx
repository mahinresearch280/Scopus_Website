import Image from "next/image";
import { cn, fileUrl } from "@/lib/utils";

/** Three parts of a scope: an open outer ring, a focus ring, and the point in view. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cn("size-8", className)}>
      <circle cx="16" cy="16" r="12.5" stroke="currentColor" strokeWidth="2.25" strokeDasharray="59 19.6" transform="rotate(-20 16 16)" />
      <circle cx="16" cy="16" r="5.25" stroke="var(--logo-ring, var(--royal))" strokeWidth="2.25" />
      <circle cx="25.2" cy="6.6" r="3.2" fill="var(--cyan)" />
    </svg>
  );
}

export function Logo({ name, logoId, className }: { name: string; logoId?: string | null; className?: string }) {
  const src = fileUrl(logoId);
  return (
    <span className={cn("flex items-center gap-2.5 whitespace-nowrap text-[1.0625rem] font-semibold tracking-tight", className)}>
      {src ? <Image src={src} alt="" width={36} height={36} className="size-9 object-contain" /> : <LogoMark />}
      {name}
    </span>
  );
}
