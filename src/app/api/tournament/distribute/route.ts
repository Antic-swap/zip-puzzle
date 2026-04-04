import { NextRequest, NextResponse } from "next/server";
import {
  computeRanksAndPrizes,
  markDistributed,
  getTournament,
  setTournamentStatus,
} from "@/db/actions/tournament-actions";

const NEYNAR_API_KEY = process.env.NEYNAR_API_KEY!;
const NEYNAR_WALLET_ID = process.env.NEYNAR_WALLET_ID!;

async function sendUsdc(toAddress: string, amountUsdc: number): Promise<string | null> {
  try {
    const res = await fetch("https://api.neynar.com/v2/farcaster/wallet/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": NEYNAR_API_KEY,
        "x-wallet-id": NEYNAR_WALLET_ID,
      },
      body: JSON.stringify({
        to: toAddress,
        amount: amountUsdc.toString(),
        token: "USDC",
        chain: "base",
      }),
    });
    const data = await res.json();
    return data.txHash ?? data.transaction_hash ?? null;
  } catch { return null; }
}

async function sendEth(toAddress: string, amountEth: number): Promise<string | null> {
  try {
    const res = await fetch("https://api.neynar.com/v2/farcaster/wallet/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": NEYNAR_API_KEY,
        "x-wallet-id": NEYNAR_WALLET_ID,
      },
      body: JSON.stringify({
        to: toAddress,
        amount: amountEth.toString(),
        token: "ETH",
        chain: "base",
      }),
    });
    const data = await res.json();
    return data.txHash ?? data.transaction_hash ?? null;
  } catch { return null; }
}

export async function POST(req: NextRequest) {
  try {
    const { tournamentId, callerFid } = await req.json();
    const creatorFid = parseInt(process.env.NEXT_PUBLIC_USER_FID ?? "0");
    if (callerFid !== creatorFid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const t = await getTournament(tournamentId);
    if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (t.status === "distributed") {
      return NextResponse.json({ error: "Already distributed" }, { status: 400 });
    }

    const { ranked, totalPool } = await computeRanksAndPrizes(tournamentId);
    const pool = parseFloat(totalPool);
    const isEth = t.currency === "ETH";

    const txResults: Array<{ fid: number; rank: number; prize: string; payoutTxHash?: string }> = [];
    const txLog: Record<string, string> = {};

    // Pay top 3 winners
    for (const { entry, rank, prize } of ranked.slice(0, 3)) {
      if (parseFloat(prize) <= 0) continue;
      const amount = parseFloat(prize);
      const txHash = isEth
        ? await sendEth(entry.walletAddress, amount)
        : await sendUsdc(entry.walletAddress, amount);
      txResults.push({ fid: entry.fid, rank, prize, payoutTxHash: txHash ?? undefined });
      if (txHash) txLog[`rank${rank}_${entry.username}`] = txHash;
    }

    // Pay treasury
    const treasuryPct = t.splitTreasury;
    const treasuryAmount = (pool * treasuryPct) / 100;
    const treasury = t.treasuryAddress ?? process.env.NEYNAR_WALLET_ADDRESS;
    if (treasury && treasuryAmount > 0) {
      const txHash = isEth
        ? await sendEth(treasury, treasuryAmount)
        : await sendUsdc(treasury, treasuryAmount);
      if (txHash) txLog["treasury"] = txHash;
    }

    await markDistributed({
      tournamentId,
      txJson: JSON.stringify(txLog),
      rankedEntries: txResults,
    });

    return NextResponse.json({ success: true, txLog, ranked: txResults });
  } catch (e) {
    console.error("tournament/distribute:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
