"use server";

import { db } from "@/neynar-db-sdk/db";
import { appConfig } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface MintConfig {
  /** "closed" | "whitelist" | "public" */
  mintStatus: "closed" | "whitelist" | "public";
  wlPriceEth: number;
  publicPriceEth: number;
  mintDateIso: string; // ISO string e.g. "2026-04-19T18:00:00Z"
}

const DEFAULTS: MintConfig = {
  mintStatus: "closed",
  wlPriceEth: 0.0005,
  publicPriceEth: 0.002,
  mintDateIso: "2026-04-19T18:00:00Z",
};

async function getConfigValue(key: string): Promise<string | null> {
  try {
    const rows = await db.select().from(appConfig).where(eq(appConfig.key, key)).limit(1);
    return rows[0]?.value ?? null;
  } catch {
    return null;
  }
}

async function setConfigValue(key: string, value: string): Promise<void> {
  await db
    .insert(appConfig)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: appConfig.key, set: { value, updatedAt: new Date() } });
}

export async function getMintConfig(): Promise<MintConfig> {
  try {
    const [status, wlPrice, pubPrice, mintDate] = await Promise.all([
      getConfigValue("mint_status"),
      getConfigValue("mint_wl_price_eth"),
      getConfigValue("mint_public_price_eth"),
      getConfigValue("mint_date_iso"),
    ]);
    return {
      mintStatus: (status as MintConfig["mintStatus"]) ?? DEFAULTS.mintStatus,
      wlPriceEth: wlPrice ? parseFloat(wlPrice) : DEFAULTS.wlPriceEth,
      publicPriceEth: pubPrice ? parseFloat(pubPrice) : DEFAULTS.publicPriceEth,
      mintDateIso: mintDate ?? DEFAULTS.mintDateIso,
    };
  } catch {
    return DEFAULTS;
  }
}

export async function setMintStatus(status: MintConfig["mintStatus"]): Promise<void> {
  await setConfigValue("mint_status", status);
}

export async function setMintPrices(wlEth: number, publicEth: number): Promise<void> {
  await Promise.all([
    setConfigValue("mint_wl_price_eth", wlEth.toString()),
    setConfigValue("mint_public_price_eth", publicEth.toString()),
  ]);
}

export async function setMintDate(isoDate: string): Promise<void> {
  await setConfigValue("mint_date_iso", isoDate);
}
