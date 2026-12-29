"use client";

import * as React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F9F8F4",
          color: "#261B1F",
          fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            backgroundColor: "#FFFFFF",
            border: "1px solid #E8DFDD",
            borderRadius: "16px",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "22px", fontWeight: 700, margin: "0 0 8px" }}>
            Akola Agrawal Samaj
          </h1>
          <p style={{ fontSize: "14px", color: "#62565B", margin: "0 0 24px" }}>
            Something went wrong while loading the page.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              height: "48px",
              width: "100%",
              border: "none",
              borderRadius: "10px",
              backgroundColor: "#661D33",
              color: "#FFFFFF",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
