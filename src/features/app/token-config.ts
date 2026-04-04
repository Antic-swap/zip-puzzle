// ZIP Token & NFT reward configuration
// CREATOR: Replace YOUR_FID_HERE with your numeric Farcaster FID from warpcast.com/~/settings

export const CREATOR_FID = parseInt(process.env.NEXT_PUBLIC_USER_FID || "0");

// ---- Social handles for task verification ----
export const SOCIAL = {
  xHandle: "anticswap",
  farcasterHandle: "jhon90",
  telegramLink: "https://t.me/officialzip",
  telegramHandle: "officialzip",
} as const;

// ---- ZIP ERC-20 Token (deployed on Base) ----
// After deploying, set ZIP_TOKEN_ADDRESS env var and update contractAddress below
export const ZIP_TOKEN = {
  name: "ZIP Token",
  symbol: "ZIP",
  decimals: 18,
  totalSupply: "100000000", // 100 million
  network: "base" as const,
  // Set this after deploying: process.env.NEXT_PUBLIC_ZIP_TOKEN_ADDRESS
  contractAddress: (process.env.NEXT_PUBLIC_ZIP_TOKEN_ADDRESS ?? "") as string,
} as const;

// ---- OG Champion NFT (ERC-721, deployed on Base) ----
// Set NEXT_PUBLIC_OG_NFT_ADDRESS after deploying the collection
export const OG_NFT = {
  name: "ZIP OG Champion",
  symbol: "ZIPOG",
  image: "/og-nft.png",
  description: "Weekly top 3 ZIP Puzzle champions. A turquoise crystal trophy badge.",
  network: "base" as const,
  contractAddress: (process.env.NEXT_PUBLIC_OG_NFT_ADDRESS ?? "") as string,
} as const;

// ---- ZIP reward amounts ----
export const ZIP_REWARDS = {
  // Weekly top 20 leaderboard
  weeklyTop20: 1000,

  // Daily task rewards — max 3000 per player total
  followX: 500,           // follow @anticswap on X
  followFarcaster: 500,   // follow jhon90 on Farcaster
  joinTelegram: 500,      // join t.me/officialzip
  shareRank: 500,         // share your rank on Farcaster
  dailyPlayMax: 1500,     // streak-based daily play bonus

  // Farcaster reputation bonus — max 1000
  reputationMax: 1000,
} as const;

// ---- Weekly score formula weights ----
export const SCORE_WEIGHTS = {
  streakPerDay: 15,        // points per streak day
  speedBonus: 500,         // max speed bonus (fastest solver)
  followX: 200,            // task points
  followFarcaster: 200,
  joinTelegram: 100,
  reputationPerFollower: 0.01, // small bonus per follower
  reputationMax: 1000,
} as const;

// ---- USDC on Base ----
export const USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

// ---- Weekly cycle (UTC Sunday midnight) ----
export function getWeekKey(): string {
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0=Sunday
  const daysToLastSunday = dayOfWeek;
  const lastSunday = new Date(now);
  lastSunday.setUTCDate(now.getUTCDate() - daysToLastSunday);
  const y = lastSunday.getUTCFullYear();
  const m = String(lastSunday.getUTCMonth() + 1).padStart(2, "0");
  const d = String(lastSunday.getUTCDate()).padStart(2, "0");
  return `week-${y}-${m}-${d}`;
}

export function msUntilNextWeek(): number {
  const now = new Date();
  const daysUntilSunday = (7 - now.getUTCDay()) % 7 || 7;
  const nextSunday = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + daysUntilSunday,
  ));
  return nextSunday.getTime() - now.getTime();
}
