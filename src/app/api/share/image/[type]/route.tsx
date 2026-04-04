import { NextRequest } from "next/server";
import { publicConfig } from "@/config/public-config";
import {
  getShareImageResponse,
  parseNextRequestSearchParams,
} from "@/neynar-farcaster-sdk/nextjs";

// Cache for 1 hour - query strings create separate cache entries
export const revalidate = 3600;

const { appEnv, heroImageUrl, imageUrl } = publicConfig;

const showDevWarning = appEnv !== "production";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string }> },
) {
  const { type } = await params;

  const searchParams = parseNextRequestSearchParams(request);
  const level = searchParams.level ?? null;
  const time = searchParams.time ?? null;

  return getShareImageResponse(
    { type, heroImageUrl, imageUrl, showDevWarning },
    // Overlay: full dark neon aesthetic for Zip Puzzle
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        backgroundColor: "#0a0a0a",
        position: "relative",
      }}
    >
      {/* Subtle radial glow background */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundImage:
            "radial-gradient(ellipse 60% 50% at 50% 40%, rgba(0,245,160,0.08) 0%, transparent 70%)",
        }}
      />

      {/* Main content column */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          gap: 40,
          position: "relative",
        }}
      >
        {/* Title */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 80,
              fontWeight: "bold",
              color: "#00f5a0",
              letterSpacing: 10,
              textShadow:
                "0 0 20px rgba(0,245,160,0.9), 0 0 50px rgba(0,245,160,0.5), 0 0 100px rgba(0,245,160,0.2)",
              textTransform: "uppercase",
            }}
          >
            ZIP PUZZLE
          </div>
          <div
            style={{
              display: "flex",
              width: 160,
              height: 2,
              backgroundColor: "#00f5a0",
              boxShadow:
                "0 0 8px rgba(0,245,160,0.9), 0 0 20px rgba(0,245,160,0.5)",
            }}
          />
        </div>

        {/* Grid icon: 3x3 dots with a path drawn through them */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 18,
            padding: "28px 32px",
            backgroundColor: "rgba(0,245,160,0.04)",
            border: "1px solid rgba(0,245,160,0.2)",
            borderRadius: 24,
            boxShadow:
              "0 0 40px rgba(0,245,160,0.1), inset 0 0 40px rgba(0,245,160,0.04)",
          }}
        >
          {/* Row 1: lit, lit, dim */}
          <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                width: 18,
                height: 18,
                borderRadius: "50%",
                backgroundColor: "#00f5a0",
                boxShadow: "0 0 10px rgba(0,245,160,0.9), 0 0 24px rgba(0,245,160,0.5)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 48,
                height: 3,
                backgroundColor: "#00f5a0",
                boxShadow: "0 0 6px rgba(0,245,160,0.8)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 18,
                height: 18,
                borderRadius: "50%",
                backgroundColor: "#00f5a0",
                boxShadow: "0 0 10px rgba(0,245,160,0.9), 0 0 24px rgba(0,245,160,0.5)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 48,
                height: 3,
                backgroundColor: "rgba(0,245,160,0.15)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 18,
                height: 18,
                borderRadius: "50%",
                backgroundColor: "rgba(0,245,160,0.2)",
                border: "1px solid rgba(0,245,160,0.3)",
              }}
            />
          </div>
          {/* Vertical connector: col 1 down */}
          <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                width: 18,
                height: 3,
                backgroundColor: "rgba(0,245,160,0.15)",
                marginLeft: 0,
              }}
            />
            <div style={{ display: "flex", width: 48, height: 3 }} />
            <div
              style={{
                display: "flex",
                width: 3,
                height: 18,
                backgroundColor: "#00f5a0",
                boxShadow: "0 0 6px rgba(0,245,160,0.8)",
                marginLeft: 7,
              }}
            />
            <div style={{ display: "flex", width: 48, height: 3 }} />
            <div style={{ display: "flex", width: 18, height: 3 }} />
          </div>
          {/* Row 2: dim, lit, dim */}
          <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                width: 18,
                height: 18,
                borderRadius: "50%",
                backgroundColor: "rgba(0,245,160,0.2)",
                border: "1px solid rgba(0,245,160,0.3)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 48,
                height: 3,
                backgroundColor: "#00f5a0",
                boxShadow: "0 0 6px rgba(0,245,160,0.8)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 18,
                height: 18,
                borderRadius: "50%",
                backgroundColor: "#00f5a0",
                boxShadow: "0 0 10px rgba(0,245,160,0.9), 0 0 24px rgba(0,245,160,0.5)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 48,
                height: 3,
                backgroundColor: "rgba(0,245,160,0.15)",
              }}
            />
            <div
              style={{
                display: "flex",
                width: 18,
                height: 18,
                borderRadius: "50%",
                backgroundColor: "rgba(0,245,160,0.2)",
                border: "1px solid rgba(0,245,160,0.3)",
              }}
            />
          </div>
        </div>

        {/* Tagline */}
        <div
          style={{
            display: "flex",
            fontSize: 28,
            color: "rgba(255,255,255,0.85)",
            letterSpacing: 6,
            textTransform: "uppercase",
            fontWeight: 300,
          }}
        >
          Connect. Fill. Solve.
        </div>

        {/* Personalized stats strip — only shown when level or time is provided */}
        {(level || time) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 24,
              backgroundColor: "rgba(0,245,160,0.06)",
              border: "1px solid rgba(0,245,160,0.3)",
              borderRadius: 14,
              padding: "14px 28px",
              boxShadow: "0 0 20px rgba(0,245,160,0.1)",
            }}
          >
            {level && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div
                  style={{
                    display: "flex",
                    fontSize: 12,
                    color: "rgba(0,245,160,0.6)",
                    letterSpacing: 3,
                    textTransform: "uppercase",
                  }}
                >
                  Level
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: 22,
                    fontWeight: "bold",
                    color: "#00f5a0",
                    textShadow: "0 0 10px rgba(0,245,160,0.7)",
                  }}
                >
                  {level}
                </div>
              </div>
            )}
            {level && time && (
              <div
                style={{
                  display: "flex",
                  width: 1,
                  height: 36,
                  backgroundColor: "rgba(0,245,160,0.2)",
                }}
              />
            )}
            {time && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div
                  style={{
                    display: "flex",
                    fontSize: 12,
                    color: "rgba(0,245,160,0.6)",
                    letterSpacing: 3,
                    textTransform: "uppercase",
                  }}
                >
                  Time
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: 22,
                    fontWeight: "bold",
                    color: "#00f5a0",
                    textShadow: "0 0 10px rgba(0,245,160,0.7)",
                  }}
                >
                  {time}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
  );
}
