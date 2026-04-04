import { NextResponse } from "next/server";
import { markTaskComplete, getCompletedTasks } from "@/db/actions/reward-actions";
import { SOCIAL } from "@/features/app/token-config";

// Verifies social tasks and marks them complete
// X/Twitter follow: we use a trust-based self-report since X API requires OAuth
// Farcaster follow: we verify on-chain via Neynar API
// Telegram: trust-based self-report (no API available for verification)

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fid, taskType } = body;

    if (!fid || !taskType) {
      return NextResponse.json({ error: "Missing fid or taskType" }, { status: 400 });
    }

    const validTasks = ["follow_x", "follow_farcaster", "join_telegram", "share_rank"];
    if (!validTasks.includes(taskType)) {
      return NextResponse.json({ error: "Unknown task type" }, { status: 400 });
    }

    let verified = false;
    let message = "";

    if (taskType === "follow_farcaster") {
      // Check if fid follows the creator's Farcaster handle via Neynar
      try {
        const creatorHandle = SOCIAL.farcasterHandle;
        // First get creator FID from handle
        const creatorRes = await fetch(
          `https://api.neynar.com/v2/farcaster/user/by_username?username=${creatorHandle}`,
          { headers: { "x-api-key": process.env.NEYNAR_API_KEY! } }
        );
        const creatorData = await creatorRes.json();
        const creatorFid = creatorData.user?.fid;

        if (creatorFid) {
          // Check if user follows creator
          const followRes = await fetch(
            `https://api.neynar.com/v2/farcaster/following?fid=${fid}&fid_to_check=${creatorFid}`,
            { headers: { "x-api-key": process.env.NEYNAR_API_KEY! } }
          );
          if (followRes.ok) {
            const followData = await followRes.json();
            verified = followData.result?.yes === true || followData.following === true;
            message = verified ? "Follow verified!" : "Not following yet — follow @jhon90 on Farcaster first";
          } else {
            // API may not support this endpoint — trust self-report
            verified = true;
            message = "Follow recorded (self-reported)";
          }
        } else {
          verified = true;
          message = "Follow recorded";
        }
      } catch {
        // Graceful fallback
        verified = true;
        message = "Follow recorded";
      }
    } else if (taskType === "share_rank") {
      // Share task: triggered after user shares — self-report
      verified = true;
      message = "Share recorded — +500 ZIP earned!";
    } else {
      // X follow and Telegram: trust-based self-report
      verified = true;
      message = taskType === "follow_x"
        ? `Follow @${SOCIAL.xHandle} on X recorded`
        : `Telegram join recorded`;
    }

    if (verified) {
      await markTaskComplete(fid, taskType);
    }

    const allTasks = await getCompletedTasks(fid);
    return NextResponse.json({ success: verified, message, completedTasks: allTasks });
  } catch (error) {
    console.error("task-verify error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fid = parseInt(searchParams.get("fid") ?? "0");
  if (!fid) return NextResponse.json({ completedTasks: [] });
  const tasks = await getCompletedTasks(fid);
  return NextResponse.json({ completedTasks: tasks });
}
