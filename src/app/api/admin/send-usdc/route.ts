import { NextResponse } from "next/server";
import { logReward, updateRewardStatus } from "@/db/actions/reward-actions";
import { USDC_ADDRESS } from "@/features/app/token-config";

// SECURITY: Only the creator FID can trigger this endpoint
// Amount is chosen by creator (1–100 USDC), recipient is chosen manually

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { recipientFid, amountUsdc, note, callerFid } = body;

    // Validate caller is creator
    const creatorFid = parseInt(process.env.NEXT_PUBLIC_USER_FID ?? "0");
    if (!creatorFid || callerFid !== creatorFid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Validate amount: 1–100 USDC
    const amount = parseFloat(amountUsdc);
    if (isNaN(amount) || amount < 1 || amount > 100) {
      return NextResponse.json({ error: "Amount must be 1–100 USDC" }, { status: 400 });
    }

    if (!recipientFid || typeof recipientFid !== "number") {
      return NextResponse.json({ error: "Invalid recipient FID" }, { status: 400 });
    }

    // Resolve FID → wallet address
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

    // Log reward as pending
    const rewardId = await logReward({
      fid: recipientFid,
      username,
      displayName,
      rewardType: "usdc_custom",
      amount: amount.toString(),
      note: note ?? null,
      status: "pending",
    });

    // USDC has 6 decimals
    const amountRaw = Math.floor(amount * 1_000_000).toString();

    // Send via Neynar server wallet
    const sendRes = await fetch("https://api.neynar.com/v2/farcaster/fungible/send", {
      method: "POST",
      headers: {
        "x-api-key": process.env.NEYNAR_API_KEY!,
        "x-wallet-id": process.env.NEYNAR_WALLET_ID!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        recipients: [{ address: recipientAddress, amount: amountRaw }],
        token_address: USDC_ADDRESS,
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

    return NextResponse.json({ success: true, txHash, amount, recipient: username });
  } catch (error) {
    console.error("send-usdc error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
