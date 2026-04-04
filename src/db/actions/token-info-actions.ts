"use server";

import { appConfig } from "@/db/schema";
import { eq } from "drizzle-orm";
import { db } from "@/neynar-db-sdk/db";

export interface TokenInfo {
  totalSupply: string;         // e.g. "100,000,000"
  circulatingSupply: string;   // e.g. "10,000,000" or "TBA"
  tokenPrice: string;          // e.g. "$0.001" or "TBA"
  tgeDate: string;             // e.g. "TBA" or ISO date string
  contractAddress: string;     // e.g. "TBA" or "0x..."
  chain: string;               // e.g. "Base"
  ticker: string;              // e.g. "ZIP"
  // Roadmap phases — stored as JSON
  roadmapJson: string;
  // Exchange listings — stored as JSON
  listingsJson: string;
  // Tokenomics — stored as JSON
  tokenomicsJson: string;
}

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

import {
  DEFAULT_ROADMAP,
  DEFAULT_LISTINGS,
  DEFAULT_TOKENOMICS,
} from "./token-info-defaults";

const DEFAULTS: TokenInfo = {
  totalSupply: "100,000,000",
  circulatingSupply: "TBA",
  tokenPrice: "TBA",
  tgeDate: "TBA",
  contractAddress: "TBA",
  chain: "Base",
  ticker: "ZIP",
  roadmapJson: JSON.stringify(DEFAULT_ROADMAP),
  listingsJson: JSON.stringify(DEFAULT_LISTINGS),
  tokenomicsJson: JSON.stringify(DEFAULT_TOKENOMICS),
};

async function getVal(key: string): Promise<string | null> {
  try {
    const rows = await db.select().from(appConfig).where(eq(appConfig.key, key)).limit(1);
    return rows[0]?.value ?? null;
  } catch { return null; }
}

async function setVal(key: string, value: string): Promise<void> {
  await db
    .insert(appConfig)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: appConfig.key, set: { value, updatedAt: new Date() } });
}

export async function getTokenInfo(): Promise<TokenInfo> {
  try {
    const [supply, circ, price, tge, addr, chain, ticker, roadmap, listings, tokenomics] =
      await Promise.all([
        getVal("zip_total_supply"),
        getVal("zip_circulating_supply"),
        getVal("zip_token_price"),
        getVal("zip_tge_date"),
        getVal("zip_contract_address"),
        getVal("zip_chain"),
        getVal("zip_ticker"),
        getVal("zip_roadmap_json"),
        getVal("zip_listings_json"),
        getVal("zip_tokenomics_json"),
      ]);

    return {
      totalSupply: supply ?? DEFAULTS.totalSupply,
      circulatingSupply: circ ?? DEFAULTS.circulatingSupply,
      tokenPrice: price ?? DEFAULTS.tokenPrice,
      tgeDate: tge ?? DEFAULTS.tgeDate,
      contractAddress: addr ?? DEFAULTS.contractAddress,
      chain: chain ?? DEFAULTS.chain,
      ticker: ticker ?? DEFAULTS.ticker,
      roadmapJson: roadmap ?? DEFAULTS.roadmapJson,
      listingsJson: listings ?? DEFAULTS.listingsJson,
      tokenomicsJson: tokenomics ?? DEFAULTS.tokenomicsJson,
    };
  } catch {
    return DEFAULTS;
  }
}

export async function saveTokenInfo(info: Partial<TokenInfo>): Promise<void> {
  const map: Record<string, string | undefined> = {
    zip_total_supply: info.totalSupply,
    zip_circulating_supply: info.circulatingSupply,
    zip_token_price: info.tokenPrice,
    zip_tge_date: info.tgeDate,
    zip_contract_address: info.contractAddress,
    zip_chain: info.chain,
    zip_ticker: info.ticker,
    zip_roadmap_json: info.roadmapJson,
    zip_listings_json: info.listingsJson,
    zip_tokenomics_json: info.tokenomicsJson,
  };
  await Promise.all(
    Object.entries(map)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => setVal(k, v!))
  );
}

