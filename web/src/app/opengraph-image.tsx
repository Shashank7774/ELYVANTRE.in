import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export const alt = "ELYVANTRE | Fashion for Every Day";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background:
            "linear-gradient(135deg, #171717 0%, #24201a 55%, #12110f 100%)",
          color: "#ffffff",
          position: "relative",
        }}
      >
        {/* Outer Champagne Frame */}
        <div
          style={{
            position: "absolute",
            inset: "24px",
            border: "1px solid rgba(198, 167, 122, 0.35)",
            borderRadius: "28px",
            display: "flex",
          }}
        />

        {/* Brand Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 2,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "16px",
                background: "#f3e6cc",
                color: "#171717",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 700,
                letterSpacing: "-0.04em",
              }}
            >
              E
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "30px",
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  color: "#ffffff",
                }}
              >
                ELYVANTRE
              </span>
              <span
                style={{
                  fontSize: "13px",
                  letterSpacing: "0.32em",
                  color: "#c6a77a",
                  marginTop: "2px",
                }}
              >
                STYLE, YOUR WAY
              </span>
            </div>
          </div>

          <div
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              border: "1px solid rgba(198, 167, 122, 0.45)",
              color: "#f3e6cc",
              fontSize: "15px",
              letterSpacing: "0.16em",
              display: "flex",
            }}
          >
            NEW SEASON EDIT
          </div>
        </div>

        {/* Center Editorial Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            zIndex: 2,
            maxWidth: "880px",
          }}
        >
          <div
            style={{
              fontSize: "74px",
              fontWeight: 600,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              display: "flex",
              flexWrap: "wrap",
              gap: "18px",
            }}
          >
            <span>Made for your</span>
            <span style={{ color: "#e0c69a", fontStyle: "italic" }}>
              everyday.
            </span>
          </div>
          <div
            style={{
              fontSize: "25px",
              color: "rgba(255, 255, 255, 0.72)",
              lineHeight: 1.4,
              display: "flex",
            }}
          >
            Thoughtfully curated clothing for men, women, boys, girls, and little ones.
          </div>
        </div>

        {/* Footer Tags */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255, 255, 255, 0.14)",
            paddingTop: "24px",
            zIndex: 2,
            fontSize: "17px",
            letterSpacing: "0.14em",
            color: "#c6a77a",
          }}
        >
          <span>MEN&apos;S · WOMEN&apos;S · BOYS · GIRLS · BABY</span>
          <span style={{ color: "rgba(255, 255, 255, 0.65)" }}>
            elyvantre-in.vercel.app
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
