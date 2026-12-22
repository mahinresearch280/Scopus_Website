"use client";

import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ResearchMapData } from "@/lib/queries/public";

const W = 640;
const H = 500;
const CX = W / 2;
const CY = H / 2;
const RINGS = [84, 146, 208];
const round = (n: number) => Math.round(n * 10) / 10;

function wrap(name: string): string[] {
  if (name.length <= 16) return [name];
  const words = name.split(" ");
  let first = words.shift() ?? "";
  while (words.length && `${first} ${words[0]}`.length <= 16) first += ` ${words.shift()}`;
  return words.length ? [first, words.join(" ")] : [first];
}

/**
 * The lab's research areas seen through a scope. Everything in it comes from the database: each
 * point is a published area, its size reflects the number of papers, and a cyan line joins two
 * areas that share a paper.
 */
export function ResearchMap({ nodes, links }: ResearchMapData) {
  const router = useRouter();
  const [active, setActive] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  if (!nodes.length) return null;

  const points = nodes.map((node, i) => {
    const angle = ((-90 + ((i + 0.5) * 360) / nodes.length) * Math.PI) / 180;
    const radius = nodes.length > 4 && i % 2 ? RINGS[1] : RINGS[2];
    const x = round(CX + Math.cos(angle) * radius);
    return { ...node, x, y: round(CY + Math.sin(angle) * radius), right: x >= CX, r: 6 + Math.min(node.papers, 8) };
  });
  const current = active === null ? null : points[active];

  return (
    <MotionConfig reducedMotion="user">
      <figure className="select-none">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="group" aria-label="Map of research areas">
          <g fill="none" stroke="#7f9bf0">
            {RINGS.map((r, i) => (
              <motion.circle
                key={r} cx={CX} cy={CY} r={r} strokeOpacity={0.2 + i * 0.05}
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: i * 0.12, ease: "easeOut" }}
              />
            ))}
            <path strokeOpacity={0.3} d={[0, 90, 180, 270].map((a) => {
              const t = (a * Math.PI) / 180;
              return `M${round(CX + Math.cos(t) * 200)} ${round(CY + Math.sin(t) * 200)}L${round(CX + Math.cos(t) * 216)} ${round(CY + Math.sin(t) * 216)}`;
            }).join("")} />
          </g>
          {points.map((p, i) => (
            <line key={p.slug} x1={CX} y1={CY} x2={p.x} y2={p.y} stroke="#7f9bf0" strokeOpacity={active === i ? 0.9 : 0.16} className="transition-[stroke-opacity] duration-200" />
          ))}
          {links.map((l) => (
            <line
              key={`${l.a}-${l.b}`} x1={points[l.a].x} y1={points[l.a].y} x2={points[l.b].x} y2={points[l.b].y}
              stroke="#16b8d4" strokeWidth={Math.min(1 + l.shared * 0.5, 3)}
              strokeOpacity={active === null || active === l.a || active === l.b ? 0.75 : 0.15} className="transition-[stroke-opacity] duration-200"
            />
          ))}
          {!reduceMotion && points.map((p, i) => (
            <motion.circle
              key={`${p.slug}-pulse`}
              cx={p.x}
              cy={p.y}
              r={p.r + 2}
              fill="none"
              stroke="#16b8d4"
              strokeWidth={1.5}
              initial={{ opacity: 0.45 }}
              animate={{ r: [p.r + 2, p.r + 12], opacity: [0.45, 0] }}
              transition={{ duration: 3.2, delay: i * 0.24, repeat: Infinity, ease: "easeOut" }}
              pointerEvents="none"
              aria-hidden
            />
          ))}
          {!reduceMotion && (
            <motion.circle
              cx={CX}
              cy={CY}
              r={39}
              fill="none"
              stroke="#16b8d4"
              strokeWidth={1.5}
              initial={{ opacity: 0.35 }}
              animate={{ r: [39, 50], opacity: [0.35, 0] }}
              transition={{ duration: 3.8, repeat: Infinity, ease: "easeOut" }}
              pointerEvents="none"
              aria-hidden
            />
          )}
          <circle cx={CX} cy={CY} r={34} fill="#1b2a4d" stroke="#7f9bf0" strokeOpacity={0.5} />
          <circle cx={CX} cy={CY} r={12} fill="none" stroke="#fff" strokeWidth={2.5} />
          <circle cx={CX} cy={CY} r={3.5} fill="#16b8d4" />
          {points.map((p, i) => {
            const label = wrap(p.name);
            const tx = p.x + (p.right ? 1 : -1) * (p.r + 12);
            return (
              <a
                key={p.slug} href={`/research/${p.slug}`} className="group outline-none"
                aria-label={`${p.name}, ${p.papers} ${p.papers === 1 ? "paper" : "papers"}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  router.push(`/research/${p.slug}`);
                }}
                onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
              >
                <circle cx={p.x} cy={p.y} r={30} fill="transparent" />
                <circle cx={p.x} cy={p.y} r={p.r + 6} fill="none" stroke="#fff" strokeWidth={1.5} className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                <circle cx={p.x} cy={p.y} r={p.r} fill={p.papers ? "#16b8d4" : "#101b35"} stroke="#16b8d4" strokeWidth={2} />
                <text x={tx} y={p.y - (label.length - 1) * 9 + 5} textAnchor={p.right ? "start" : "end"} fontSize={15} fontWeight={500} fill="#fff" fillOpacity={0.92} className="group-hover:underline">
                  {label.map((line, n) => <tspan key={line} x={tx} dy={n ? 18 : 0}>{p.right ? (n < label.length - 1 ? `${line} ` : line) : n ? ` ${line}` : line}</tspan>)}
                </text>
              </a>
            );
          })}
        </svg>
        <figcaption className="mt-2 min-h-5 text-center text-sm text-white/70" aria-hidden>
          {current ? `${current.name}: ${current.papers} published ${current.papers === 1 ? "paper" : "papers"}` : "Choose a point to explore that research area"}
        </figcaption>
      </figure>
    </MotionConfig>
  );
}
