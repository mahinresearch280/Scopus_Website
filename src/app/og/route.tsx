import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/settings";

/** The default picture for shared links, used when no sharing image has been uploaded. */
export async function GET() {
  const { labName } = await getSettings();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#101b35", color: "#fff", padding: 80, alignItems: "flex-end", position: "relative" }}>
        {[620, 440, 260].map((d) => (
          <div key={d} style={{ position: "absolute", width: d, height: d, borderRadius: d, border: "2px solid rgba(127,155,240,.35)", right: 250 - d / 2, top: 230 - d / 2 }} />
        ))}
        <div style={{ position: "absolute", width: 30, height: 30, borderRadius: 30, background: "#16b8d4", right: 395, top: 110 }} />
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, maxWidth: 820, letterSpacing: -2 }}>{labName || "Research Lab"}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
