import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  const capsules = [
    ["#f5f0e6", "#e8e0cc", "20"],
    ["#ffffff", "#7fb069", "30"],
    ["#ffffff", "#4a90d9", "40"],
    ["#ffffff", "#e07a5f", "50"],
    ["#ffffff", "#9b5de5", "60"],
    ["#ffffff", "#00b4d8", "70"],
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "70px 80px", background: "#f2f5f1", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 4, color: "#0a7a42", fontWeight: 700 }}>ADHD.SLOVAKIA</div>
        <div style={{ display: "flex", fontSize: 92, fontWeight: 800, color: "#12261a", marginTop: 24 }}>Lysmi</div>
        <div style={{ display: "flex", fontSize: 40, color: "#33503e", marginTop: 12, maxWidth: 900 }}>Nový liek na ADHD · lisdexamfetamín · 20–70 mg</div>
        <div style={{ display: "flex", gap: 26, marginTop: 54 }}>
          {capsules.map(([a, b, mg]) => (
            <div key={mg} style={{ display: "flex", width: 150, height: 62, borderRadius: 31, overflow: "hidden", border: "3px solid #12261a33", transform: "rotate(-18deg)" }}>
              <div style={{ display: "flex", width: "50%", background: a, alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700, color: "#12261a" }}>{mg}</div>
              <div style={{ display: "flex", width: "50%", background: b }} />
            </div>
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
