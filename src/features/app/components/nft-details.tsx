"use client";

import { useEffect, useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { getWhitelistStatus } from "@/db/actions/whitelist-actions";
import { getMintConfig, type MintConfig } from "@/db/actions/mint-config-actions";

const TOTAL_SUPPLY = 1000;
const MAX_PER_WALLET = 5;

const DEFAULT_CONFIG: MintConfig = {
  mintStatus: "closed",
  wlPriceEth: 0.0005,
  publicPriceEth: 0.002,
  mintDateIso: "2026-04-19T18:00:00Z",
};

function useCountdown(isoDate: string) {
  const target = new Date(isoDate);
  const [diff, setDiff] = useState(target.getTime() - Date.now());
  useEffect(() => {
    const id = setInterval(() => setDiff(new Date(isoDate).getTime() - Date.now()), 1000);
    return () => clearInterval(id);
  }, [isoDate]);
  const total = Math.max(0, diff);
  const days = Math.floor(total / 86_400_000);
  const hours = Math.floor((total % 86_400_000) / 3_600_000);
  const mins = Math.floor((total % 3_600_000) / 60_000);
  const secs = Math.floor((total % 60_000) / 1000);
  return { days, hours, mins, secs, live: total > 0 };
}

function CountdownBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="w-14 h-14 flex items-center justify-center rounded-2xl font-black text-2xl font-mono"
        style={{
          backgroundColor: "#0d2020",
          border: "1.5px solid #2a4a4a",
          color: "#7dd3d0",
        }}
      >
        {String(value).padStart(2, "0")}
      </div>
      <div className="text-gray-600 text-xs font-bold tracking-wider">{label}</div>
    </div>
  );
}

const NFT_IMAGE_URL = "https://lh3.googleusercontent.com/d/1hCJ31sfgztq6vU_ZM2aRj6rQ3qioOXFe";

function NftArtPreview() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className="relative w-full rounded-3xl overflow-hidden"
      style={{
        aspectRatio: "1 / 1",
        background: "radial-gradient(ellipse at 50% 40%, #0d2a2a 0%, #080f0f 60%, #050a0a 100%)",
        border: "1.5px solid #1e3a3a",
        boxShadow: "0 8px 40px #00000060",
      }}
    >
      {!imgFailed ? (
        <img
          src={NFT_IMAGE_URL}
          alt="OG Champion NFT — teal crystal on rose gold stand"
          className="w-full h-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3">
          <div className="text-6xl">💎</div>
          <div className="text-[#5eead4] font-bold text-sm tracking-widest">OG CHAMPION NFT</div>
          <div className="text-gray-600 text-xs">Crystal · Rose Gold Stand · Base Chain</div>
        </div>
      )}

      {/* Subtle bottom fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
        style={{ background: "linear-gradient(to top, #050a0acc, transparent)" }}
      />

      {/* Edition badge — top left */}
      <div
        className="absolute top-3 left-3 px-2.5 py-1 rounded-xl text-xs font-bold"
        style={{
          backgroundColor: "#00000070",
          border: "1px solid #2a4a4a",
          color: "#7dd3d0",
          backdropFilter: "blur(8px)",
        }}
      >
        #1 / 1000
      </div>

      {/* Rarity badge — top right */}
      <div
        className="absolute top-3 right-3 px-2.5 py-1 rounded-xl text-xs font-bold"
        style={{
          backgroundColor: "#00000070",
          border: "1px solid #3a2a1a",
          color: "#c9956a",
          backdropFilter: "blur(8px)",
        }}
      >
        OG
      </div>

      {/* Name at bottom */}
      <div className="absolute bottom-3 left-4 right-4">
        <div className="text-white font-black text-base tracking-tight" style={{ textShadow: "0 2px 12px #000" }}>
          OG Champion Crystal
        </div>
        <div className="text-xs font-medium mt-0.5" style={{ color: "#7dd3d0" }}>
          ZIP Puzzle · Base Chain
        </div>
      </div>
    </div>
  );
}

export function NftDetails() {
  const { data: user } = useFarcasterUser();
  const [config, setConfig] = useState<MintConfig>(DEFAULT_CONFIG);
  const countdown = useCountdown(config.mintDateIso);
  const [isWL, setIsWL] = useState(false);
  const [wlLoading, setWlLoading] = useState(true);

  useEffect(() => {
    getMintConfig().then(setConfig);
  }, []);

  useEffect(() => {
    if (!user?.fid) { setWlLoading(false); return; }
    getWhitelistStatus(user.fid).then((s) => {
      setIsWL(s?.status === "confirmed" || s?.status === "minted");
      setWlLoading(false);
    });
  }, [user?.fid]);

  const mintOpen = config.mintStatus !== "closed";
  const wlOnly = config.mintStatus === "whitelist";
  const canMint = mintOpen && (!wlOnly || isWL);

  return (
    <div className="px-4 pb-8 space-y-4 pt-1">

      {/* NFT art preview */}
      <NftArtPreview />

      {/* Name + description */}
      <div>
        <div className="text-2xl font-black tracking-tight text-white">
          OG Champion NFT
        </div>
        <div className="text-gray-500 text-sm mt-1.5 leading-relaxed">
          A crystal on-chain. The first 1,000 ZIP Puzzle players to secure their spot become OG Champions forever. Limited. Non-fungible. Yours.
        </div>
      </div>

      {/* Mint status / countdown */}
      {mintOpen ? (
        /* Mint is OPEN — show status + mint button */
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{ background: "#0d2020", border: "1.5px solid #2a5a4a" }}
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold tracking-widest text-gray-500">MINT STATUS</div>
            <div
              className="px-2.5 py-1 rounded-lg text-xs font-bold"
              style={{ backgroundColor: "#00c87820", border: "1px solid #00c87860", color: "#00c878" }}
            >
              {wlOnly ? "⭐ WL Only" : "🌐 Public Open"}
            </div>
          </div>
          {wlOnly && !isWL && (
            <div className="text-xs text-gray-500 text-center py-1">
              Mint is open for whitelisted wallets only. Complete tasks in Earn tab to get WL.
            </div>
          )}
          {canMint && (
            <button
              className="w-full py-4 rounded-2xl font-black text-base transition-all active:scale-95"
              style={{
                background: "linear-gradient(135deg, #0d7a6a, #0a5a4a)",
                border: "1.5px solid #2a9a7a",
                color: "#fff",
                boxShadow: "0 4px 20px #00c87830",
              }}
            >
              🔮 Mint Now · {isWL ? config.wlPriceEth : config.publicPriceEth} ETH
            </button>
          )}
        </div>
      ) : (
        /* Mint is CLOSED — show countdown */
        <div
          className="rounded-2xl p-4"
          style={{ background: "#0d1a1a", border: "1.5px solid #1e3535" }}
        >
          <div className="text-xs font-bold tracking-widest text-gray-600 mb-3">MINT OPENS IN</div>
          {countdown.live ? (
            <div className="flex justify-between gap-2">
              <CountdownBlock value={countdown.days} label="DAYS" />
              <CountdownBlock value={countdown.hours} label="HRS" />
              <CountdownBlock value={countdown.mins} label="MIN" />
              <CountdownBlock value={countdown.secs} label="SEC" />
            </div>
          ) : (
            <div className="text-center py-3 rounded-xl font-bold text-base text-gray-400"
              style={{ backgroundColor: "#141414" }}>
              Awaiting creator to open mint
            </div>
          )}
          <div className="text-center text-gray-600 text-xs mt-3">
            {new Date(config.mintDateIso).toLocaleDateString("en-US", {
              month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
            })} · {new Date(config.mintDateIso).toLocaleTimeString("en-US", {
              hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short",
            })}
          </div>
        </div>
      )}

      {/* Mint pricing */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ border: "1.5px solid #1e1e1e" }}
      >
        <div
          className="px-4 py-3"
          style={{ backgroundColor: "#141414", borderBottom: "1px solid #1e1e1e" }}
        >
          <div className="text-xs font-bold tracking-widest text-gray-500">MINT PRICING</div>
        </div>
        <div style={{ backgroundColor: "#0f0f0f" }}>
          {/* WL price */}
          <div
            className="flex items-center justify-between px-4 py-3.5"
            style={{ borderBottom: "1px solid #1a1a1a" }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
                style={{ backgroundColor: "#1a2020", border: "1px solid #2a3a3a" }}
              >
                ⭐
              </div>
              <div>
                <div className="text-white text-sm font-semibold">Whitelist Price</div>
                <div className="text-gray-600 text-xs">Whitelisted wallets only</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-base font-black text-white">
                {config.wlPriceEth} ETH
              </div>
              <div className="text-gray-600 text-xs">~${(config.wlPriceEth * 3000).toFixed(2)}</div>
            </div>
          </div>

          {/* Public price */}
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
                style={{ backgroundColor: "#1a1a20", border: "1px solid #2a2a3a" }}
              >
                🌐
              </div>
              <div>
                <div className="text-white text-sm font-semibold">Public Price</div>
                <div className="text-gray-600 text-xs">Open to everyone</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-base font-black" style={{ color: "#9ca3af" }}>
                {config.publicPriceEth} ETH
              </div>
              <div className="text-gray-600 text-xs">~${(config.publicPriceEth * 3000).toFixed(2)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Collection details */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ border: "1.5px solid #1e1e1e" }}
      >
        <div
          className="px-4 py-3"
          style={{ backgroundColor: "#141414", borderBottom: "1px solid #1e1e1e" }}
        >
          <div className="text-xs font-bold tracking-widest text-gray-500">COLLECTION DETAILS</div>
        </div>
        <div style={{ backgroundColor: "#0f0f0f" }}>
          {[
            { label: "Blockchain", value: "Base", icon: "🔵" },
            { label: "Token Standard", value: "ERC-721", icon: "📜" },
            { label: "Total Supply", value: `${TOTAL_SUPPLY.toLocaleString()} NFTs`, icon: "💎" },
            { label: "Max Per Wallet", value: `${MAX_PER_WALLET} NFTs`, icon: "👛" },
            { label: "Royalties", value: "5%", icon: "💸" },
          ].map((item, i, arr) => (
            <div
              key={item.label}
              className="flex items-center justify-between px-4 py-3.5"
              style={{ borderBottom: i < arr.length - 1 ? "1px solid #1a1a1a" : "none" }}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-base">{item.icon}</span>
                <span className="text-gray-400 text-sm">{item.label}</span>
              </div>
              <span className="text-white text-sm font-semibold">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Marketplace listings */}
      <div>
        <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">LISTED ON</div>
        <div className="grid grid-cols-2 gap-3">
          {[
            {
              name: "OpenSea",
              desc: "Largest NFT marketplace",
              icon: "🌊",
              color: "#2081e2",
              bg: "#2081e215",
              border: "#2081e230",
              url: "https://opensea.io",
            },
            {
              name: "Element Market",
              desc: "Multi-chain marketplace",
              icon: "⚡",
              color: "#f5a623",
              bg: "#f5a62315",
              border: "#f5a62330",
              url: "https://element.market",
            },
          ].map((market) => (
            <a
              key={market.name}
              href={market.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col gap-2 rounded-2xl p-4 active:scale-95 transition-transform"
              style={{
                backgroundColor: market.bg,
                border: `1.5px solid ${market.border}`,
              }}
            >
              <div className="text-2xl">{market.icon}</div>
              <div>
                <div className="font-bold text-sm" style={{ color: market.color }}>{market.name}</div>
                <div className="text-gray-600 text-xs mt-0.5">{market.desc}</div>
              </div>
              <div
                className="text-xs font-bold flex items-center gap-1"
                style={{ color: market.color }}
              >
                View Collection →
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Your WL status */}
      {!wlLoading && (
        <div
          className="rounded-2xl p-4 flex items-center gap-3"
          style={{
            backgroundColor: isWL ? "#0d2020" : "#141414",
            border: isWL ? "1.5px solid #2a4a4a" : "1.5px solid #1e1e1e",
          }}
        >
          <div className="text-2xl shrink-0">{isWL ? "⭐" : "🔒"}</div>
          <div className="flex-1">
            <div
              className="text-sm font-bold"
              style={{ color: isWL ? "#7dd3d0" : "#555" }}
            >
              {isWL ? "You're Whitelisted!" : "Not Whitelisted Yet"}
            </div>
            <div className="text-xs mt-0.5" style={{ color: isWL ? "#4a8a88" : "#444" }}>
              {isWL
                ? `Mint at ${config.wlPriceEth} ETH — save ${(config.publicPriceEth - config.wlPriceEth).toFixed(4)} ETH vs public`
                : "Complete tasks in the Earn tab to get whitelisted"}
            </div>
          </div>
          {isWL && (
            <div
              className="px-2.5 py-1 rounded-lg text-xs font-bold shrink-0"
              style={{ backgroundColor: "#0d2a2a", border: "1px solid #2a4a4a", color: "#7dd3d0" }}
            >
              WL
            </div>
          )}
        </div>
      )}

      {/* Utility */}
      <div
        className="rounded-2xl p-4 space-y-3"
        style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
      >
        <div className="text-xs font-bold tracking-widest text-gray-500">NFT UTILITY</div>
        {[
          { icon: "🏆", title: "Proof of OG status", desc: "On-chain record of being an early ZIP Puzzle player" },
          { icon: "💰", title: "Weekly USDC rewards", desc: "Top NFT holders get priority for weekly USDC drops" },
          { icon: "⚡", title: "ZIP token boost", desc: "2x ZIP token earn rate for verified NFT holders" },
          { icon: "🎯", title: "Exclusive challenges", desc: "Access to NFT-holder-only puzzle tournaments" },
        ].map((item) => (
          <div key={item.title} className="flex gap-3 items-start">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0"
              style={{ backgroundColor: "#1e1e1e", border: "1px solid #2a2a2a" }}
            >
              {item.icon}
            </div>
            <div>
              <div className="text-white text-sm font-semibold">{item.title}</div>
              <div className="text-gray-600 text-xs mt-0.5">{item.desc}</div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
