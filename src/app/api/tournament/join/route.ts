import { NextRequest, NextResponse } from "next/server";
import { createEntry, getTournament } from "@/db/actions/tournament-actions";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tournamentId, fid, username, displayName, avatarUrl, walletAddress, txHash } = body;

    if (!tournamentId || !fid || !walletAddress) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const tournament = await getTournament(tournamentId);
    if (!tournament) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    if (!["open", "live"].includes(tournament.status)) {
      return NextResponse.json({ error: "Tournament is not accepting entries" }, { status: 400 });
    }

    const result = await createEntry({
      tournamentId,
      fid,
      username: username ?? `fid:${fid}`,
      displayName: displayName ?? username ?? `fid:${fid}`,
      avatarUrl: avatarUrl ?? null,
      walletAddress,
      txHash: txHash ?? undefined,
      amountPaid: tournament.entryFee,
    });

    return NextResponse.json(result);
  } catch (e) {
    console.error("tournament/join:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
