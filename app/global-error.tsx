"use client";
export default function GlobalError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          background: "#060812",
          color: "#f8fafc",
          fontFamily: "system-ui",
          padding: "8vw",
        }}
      >
        <h1>NEX BET is temporarily unavailable</h1>
        <p>The platform could not connect to a required service.</p>
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
