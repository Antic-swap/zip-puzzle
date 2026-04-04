import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rank = searchParams.get("rank") ?? "1";
  const week = searchParams.get("week") ?? "";
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://zip-puzzle.vercel.app";

  const rankNames: Record<string, string> = {
    "1": "Gold Champion",
    "2": "Silver Champion",
    "3": "Bronze Champion",
  };

  const metadata = {
    name: `ZIP OG Champion — ${rankNames[rank] ?? "Champion"}`,
    description: `Awarded to the #${rank} ZIP Puzzle player for week ${week}. Connect. Fill. Solve.`,
    image: `${baseUrl}/og-nft.png`,
    external_url: baseUrl,
    attributes: [
      { trait_type: "Rank", value: `#${rank}` },
      { trait_type: "Week", value: week },
      { trait_type: "Game", value: "ZIP Puzzle" },
      { trait_type: "Tier", value: rankNames[rank] ?? "Champion" },
    ],
  };

  return NextResponse.json(metadata);
}
