import { NextResponse } from "next/server";
import { logReward, updateRewardStatus } from "@/db/actions/reward-actions";
import { OG_NFT } from "@/features/app/token-config";

// Mints OG Champion NFT to a winner via ERC-721 contract
// Requires the NFT contract to have a safeMint(address, tokenURI) function
// and the server wallet to have MINTER_ROLE or be the contract owner

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { recipientFid, rank, weekKey, callerFid } = body;

    const creatorFid = parseInt(process.env.NEXT_PUBLIC_USER_FID ?? "0");
    if (!creatorFid || callerFid !== creatorFid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    if (!OG_NFT.contractAddress) {
      return NextResponse.json({
        error: "NFT contract not deployed yet. Set NEXT_PUBLIC_OG_NFT_ADDRESS env var.",
      }, { status: 400 });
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

    const rewardId = await logReward({
      fid: recipientFid,
      username,
      displayName,
      rewardType: "nft_weekly",
      amount: "1",
      weekKey,
      note: `Weekly rank #${rank}`,
      status: "pending",
    });

    // Build token URI (metadata pointing to the OG image)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://zip-puzzle.vercel.app";
    const tokenUri = `${baseUrl}/api/nft-metadata?rank=${rank}&week=${encodeURIComponent(weekKey ?? "")}`;

    // Call Neynar wallet to execute safeMint on the NFT contract
    const mintAbi = [{
      name: "safeMint",
      type: "function",
      inputs: [
        { name: "to", type: "address" },
        { name: "uri", type: "string" },
      ],
      outputs: [],
      stateMutability: "nonpayable",
    }];

    // Use the generic contract call via Neynar wallet API
    const sendRes = await fetch("https://api.neynar.com/v2/farcaster/contract/write", {
      method: "POST",
      headers: {
        "x-api-key": process.env.NEYNAR_API_KEY!,
        "x-wallet-id": process.env.NEYNAR_WALLET_ID!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contract_address: OG_NFT.contractAddress,
        abi: mintAbi,
        function_name: "safeMint",
        args: [recipientAddress, tokenUri],
        network: "base",
      }),
    });

    if (!sendRes.ok) {
      // Fallback: record as manual pending so creator can send manually
      await updateRewardStatus(rewardId, "pending");
      return NextResponse.json({
        success: false,
        manual: true,
        message: "Auto-mint failed — recorded as pending. Send manually from your wallet.",
        rewardId,
        recipientAddress,
        tokenUri,
      });
    }

    const sendData = await sendRes.json();
    const txHash = sendData.transaction_hash ?? sendData.tx_hash ?? null;
    await updateRewardStatus(rewardId, "sent", txHash);

    return NextResponse.json({ success: true, txHash, recipient: username, rank });
  } catch (error) {
    console.error("send-nft error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
