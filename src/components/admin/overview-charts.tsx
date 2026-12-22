"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface Datum { name: string; value: number }
const BAR = "#3157d5";
const INK = "#5a677d";
const tick = { fill: INK, fontSize: 12 };
const valueLabel = { fill: "#182338", fontSize: 12, fontWeight: 600 };

function Tip({ active, payload, label, unit }: { active?: boolean; payload?: readonly { value?: unknown }[]; label?: unknown; unit: string }) {
  if (!active || !payload?.length) return null;
  const n = Number(payload[0].value);
  return <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-pop"><p className="font-medium">{String(label)}</p><p className="text-muted-foreground">{n} {n === 1 ? unit : `${unit}s`}</p></div>;
}

/** The chart is a picture to assistive technology; this is the same data as a table. */
function DataTable({ caption, data }: { caption: string; data: Datum[] }) {
  return <table className="sr-only"><caption>{caption}</caption><tbody>{data.map((d) => <tr key={d.name}><th scope="row">{d.name}</th><td>{d.value}</td></tr>)}</tbody></table>;
}

// Charts draw once at a guessed width before they are measured; overflow-hidden keeps that first
// frame from widening the page on phones.
export function ColumnChart({ data, caption, unit }: { data: Datum[]; caption: string; unit: string }) {
  return (
    <>
      <div aria-hidden className="h-60 overflow-hidden">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 240 }}>
          <BarChart data={data} margin={{ top: 22, right: 4, left: 4, bottom: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="#e6ebf2" />
            <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: "#c9d2df" }} tick={tick} />
            <YAxis hide allowDecimals={false} />
            <Tooltip cursor={{ fill: "#eef2f8" }} content={(p) => <Tip {...p} unit={unit} />} />
            <Bar dataKey="value" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false}><LabelList dataKey="value" position="top" {...valueLabel} /></Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption={caption} data={data} />
    </>
  );
}

export function RowChart({ data, caption, unit }: { data: Datum[]; caption: string; unit: string }) {
  return (
    <>
      <div aria-hidden className="overflow-hidden" style={{ height: Math.max(data.length * 38 + 8, 120) }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 240 }}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }} accessibilityLayer={false}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={150} tickLine={false} axisLine={{ stroke: "#c9d2df" }} tick={tick} />
            <Tooltip cursor={{ fill: "#eef2f8" }} content={(p) => <Tip {...p} unit={unit} />} />
            <Bar dataKey="value" fill={BAR} radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}><LabelList dataKey="value" position="right" {...valueLabel} /></Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption={caption} data={data} />
    </>
  );
}
