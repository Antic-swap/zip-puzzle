import { NextResponse } from "next/server";
import { logReward, updateRewardStatus } from "@/db/actions/reward-actions";
import { parseUnits } from "viem";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { recipientFid, amount, rewardType, weekKey, dateKey, note, callerFid } = body;

    // Auth check
    const creatorFid = parseInt(process.env.NEXT_PUBLIC_USER_FID ?? "0");
    if (!creatorFid || callerFid !== creatorFid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const zipTokenAddress = process.env.NEXT_PUBLIC_ZIP_TOKEN_ADDRESS;
    if (!zipTokenAddress) {
      return NextResponse.json({ error: "ZIP token not deployed yet. Set NEXT_PUBLIC_ZIP_TOKEN_ADDRESS." }, { status: 400 });
    }

    if (!recipientFid || typeof recipientFid !== "number") {
      return NextResponse.json({ error: "Invalid recipient FID" }, { status: 400 });
    }

    const tokenAmount = parseInt(amount);
    if (isNaN(tokenAmount) || tokenAmount <= 0 || tokenAmount > 5000) {
      return NextResponse.json({ error: "Invalid ZIP amount (max 5000 per send)" }, { status: 400 });
    }

    // Resolve FID → address
    const userRes = await fetch(
      `https://api.neynar.com/v2/farcaster/user/bulk?fids=${recipientFid}`,
      { headers: { "x-api-key": process.env.NEYNAR_API_KEY! } }
    );
    const userData = await userRes.json();
    const recipientAddress = userData.users?.[0]?.verified_addresses?.primary?.eth_address;
    const username = userData.users?.[0]?.username ?? `fid:${recipientFid}`;
    const displayName = userData.users?.[0]?.display_name ?? username;

    if (!recipientAddress) {
      return NextResponse.json({ error: "User has no verified wallet address" }, { status: 400 });
    }

    // ZIP has 18 decimals — use parseUnits for precision
    const amountRaw = parseUnits(tokenAmount.toString(), 18).toString();

    const rewardId = await logReward({
      fid: recipientFid,
      username,
      displayName,
      rewardType: rewardType ?? "zip_custom",
      amount: tokenAmount.toString(),
      weekKey,
      dateKey,
      note,
      status: "pending",
    });

    const sendRes = await fetch("https://api.neynar.com/v2/farcaster/fungible/send", {
      method: "POST",
      headers: {
        "x-api-key": process.env.NEYNAR_API_KEY!,
        "x-wallet-id": process.env.NEYNAR_WALLET_ID!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        recipients: [{ address: recipientAddress, amount: amountRaw }],
        token_address: zipTokenAddress,
        network: "base",
      }),
    });

    const sendData = await sendRes.json();

    if (!sendRes.ok) {
      await updateRewardStatus(rewardId, "failed");
      return NextResponse.json({ error: sendData.message ?? "Send failed", detail: sendData }, { status: 500 });
    }

    const txHash = sendData.transaction_hash ?? sendData.tx_hash ?? null;
    await updateRewardStatus(rewardId, "sent", txHash);

    return NextResponse.json({ success: true, txHash, amount: tokenAmount, recipient: username });
  } catch (error) {
    console.error("send-zip error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
