import { NextRequest, NextResponse } from "next/server";
import { recordSolve, getTournament } from "@/db/actions/tournament-actions";

export async function POST(req: NextRequest) {
  try {
    const { tournamentId, fid, elapsedMs, moves } = await req.json();
    if (!tournamentId || !fid || !elapsedMs) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const t = await getTournament(tournamentId);
    if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Only accept solves during live window
    const endsAt = new Date(t.startsAt).getTime() + t.durationSeconds * 1000;
    if (Date.now() > endsAt) {
      return NextResponse.json({ error: "Solve window closed" }, { status: 400 });
    }

    const result = await recordSolve({ tournamentId, fid, elapsedMs, moves: moves ?? 0 });
    return NextResponse.json(result);
  } catch (e) {
    console.error("tournament/solve:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
