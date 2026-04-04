import { NextResponse } from "next/server";
import { autoPromoteToLive } from "@/db/actions/tournament-actions";

export async function POST() {
  const result = await autoPromoteToLive();
  return NextResponse.json(result);
}
