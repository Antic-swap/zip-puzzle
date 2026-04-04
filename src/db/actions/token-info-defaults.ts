// Plain TS file — NO "use server" directive
// Types and default values — safe to import from both server and client

export interface RoadmapPhase {
  phase: string;
  title: string;
  items: string[];
  status: "done" | "active" | "upcoming";
}

export interface ExchangeListing {
  name: string;
  type: "CEX" | "DEX";
  status: "live" | "announced" | "tba";
  url: string;
}

export interface TokenomicsSlice {
  label: string;
  pct: number;
  color: string;
}

export const DEFAULT_ROADMAP: RoadmapPhase[] = [
  {
    phase: "Phase 1",
    title: "Launch & Community",
    items: ["ZIP Puzzle mini app launch", "OG NFT whitelist campaign", "10,000 players milestone"],
    status: "active",
  },
  {
    phase: "Phase 2",
    title: "Token Generation Event",
    items: ["ZIP ERC-20 deploy on Base", "TGE & airdrop to early players", "DEX listing on Uniswap"],
    status: "upcoming",
  },
  {
    phase: "Phase 3",
    title: "CEX Listings",
    items: ["MEXC listing", "Gate.io listing", "CoinMarketCap & CoinGecko tracking"],
    status: "upcoming",
  },
  {
    phase: "Phase 4",
    title: "Ecosystem Expansion",
    items: ["ZIP staking rewards", "Tournament prize pools", "Cross-chain bridge"],
    status: "upcoming",
  },
];

export const DEFAULT_LISTINGS: ExchangeListing[] = [
  { name: "MEXC", type: "CEX", status: "announced", url: "https://mexc.com" },
  { name: "Gate.io", type: "CEX", status: "announced", url: "https://gate.io" },
  { name: "Uniswap", type: "DEX", status: "tba", url: "https://uniswap.org" },
];

export const DEFAULT_TOKENOMICS: TokenomicsSlice[] = [
  { label: "Community Rewards", pct: 40, color: "#00f5a0" },
  { label: "Ecosystem & Dev",   pct: 20, color: "#a78bfa" },
  { label: "Team & Advisors",   pct: 15, color: "#f5a623" },
  { label: "Marketing",         pct: 10, color: "#7dd3d0" },
  { label: "Reserve",           pct: 10, color: "#6b7280" },
  { label: "Liquidity",         pct: 5,  color: "#f472b6" },
];
