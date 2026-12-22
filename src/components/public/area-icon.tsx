import {
  Atom, Binary, Bot, BrainCircuit, ChartScatter, CircuitBoard, Cloud, Cpu, Database, FlaskConical, Globe, HeartPulse,
  Layers, Leaf, MessageSquareText, Network, Radar, ScanEye, ShieldCheck, Sparkles, type LucideIcon,
} from "lucide-react";

export const AREA_ICONS: Record<string, LucideIcon> = {
  "brain-circuit": BrainCircuit, "chart-scatter": ChartScatter, layers: Layers, "message-square-text": MessageSquareText,
  "scan-eye": ScanEye, database: Database, sparkles: Sparkles, cpu: Cpu, bot: Bot, network: Network, atom: Atom,
  binary: Binary, "circuit-board": CircuitBoard, cloud: Cloud, "flask-conical": FlaskConical, globe: Globe,
  "heart-pulse": HeartPulse, leaf: Leaf, radar: Radar, "shield-check": ShieldCheck,
};

export function AreaIcon({ name, className }: { name: string; className?: string }) {
  const Icon = AREA_ICONS[name] ?? Sparkles;
  return <Icon className={className} aria-hidden strokeWidth={1.6} />;
}
