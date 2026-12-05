"use client";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            backgroundColor: "#1e293b",
            border: "1px solid #334155",
            borderRadius: "16px",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: "0 0 8px", fontSize: "18px", fontWeight: 700 }}>
            KronoFlow gặp sự cố tạm thời
          </h1>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#94a3b8", lineHeight: 1.5 }}>
            Đã có lỗi xảy ra ở khung giao diện chính. Bạn có thể thử tải lại trang ngay bên dưới.
          </p>
          {error?.digest && (
            <p
              style={{
                margin: "0 0 16px",
                fontSize: "11px",
                fontFamily: "monospace",
                color: "#cbd5e1",
                backgroundColor: "#0f172a",
                padding: "6px 10px",
                borderRadius: "8px",
              }}
            >
              Mã lỗi: {error.digest}
            </p>
          )}
          <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                backgroundColor: "#6366f1",
                color: "#ffffff",
                border: "none",
                borderRadius: "10px",
                padding: "9px 16px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Thử lại
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                backgroundColor: "transparent",
                color: "#e2e8f0",
                border: "1px solid #475569",
                borderRadius: "10px",
                padding: "9px 16px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Tải lại trang
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
