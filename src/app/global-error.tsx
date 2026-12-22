"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, color: "#182338", background: "#f7f9fc" }}>
        <main style={{ maxWidth: 420, padding: 24 }}>
          <h1 style={{ fontSize: 24 }}>The website could not load</h1>
          <p>Something went wrong on our side. Loading the page again usually fixes it.</p>
          <button type="button" onClick={reset} style={{ padding: "10px 16px", borderRadius: 8, border: 0, background: "#3157d5", color: "#fff", font: "inherit" }}>Reload page</button>
        </main>
      </body>
    </html>
  );
}
