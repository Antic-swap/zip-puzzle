"use client";

import { useEffect, useState } from "react";
import { useFarcasterUser } from "@/neynar-farcaster-sdk/mini";
import { getWhitelistStatus } from "@/db/actions/whitelist-actions";

// Mint date: 15 days from April 4, 2026
const MINT_DATE = new Date("2026-04-19T18:00:00Z");

const WL_PRICE_ETH = 0.0005;
const PUBLIC_PRICE_ETH = 0.002;
const TOTAL_SUPPLY = 1000;
const MAX_PER_WALLET = 5;

function useCountdown(target: Date) {
  const [diff, setDiff] = useState(target.getTime() - Date.now());
  useEffect(() => {
    const id = setInterval(() => setDiff(target.getTime() - Date.now()), 1000);
    return () => clearInterval(id);
  }, [target]);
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
          backgroundColor: "#141414",
          border: "1.5px solid #a78bfa40",
          color: "#a78bfa",
          textShadow: "0 0 16px #a78bfa80",
        }}
      >
        {String(value).padStart(2, "0")}
      </div>
      <div className="text-gray-600 text-xs font-bold tracking-wider">{label}</div>
    </div>
  );
}

function NftArtPreview() {
  return (
    <div
      className="relative w-full aspect-square rounded-3xl overflow-hidden"
      style={{
        background: "radial-gradient(ellipse at 30% 30%, #1a0a2e 0%, #0a0a0a 70%)",
        border: "2px solid #a78bfa60",
        boxShadow: "0 0 40px #a78bfa30, inset 0 0 60px #7c3aed10",
      }}
    >
      {/* Crystal trophy visual (pure CSS/SVG) */}
      <svg viewBox="0 0 240 240" className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        {/* Glow background */}
        <defs>
          <radialGradient id="glowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="crystalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#7c3aed" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="shineGrad" x1="0%" y1="0%" x2="60%" y2="100%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="baseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.8" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Background glow */}
        <ellipse cx="120" cy="120" rx="90" ry="90" fill="url(#glowGrad)" />

        {/* Trophy cup body */}
        <path d="M80 180 L90 100 L150 100 L160 180 Z" fill="url(#crystalGrad)" filter="url(#glow)" opacity="0.9" />
        {/* Cup shine */}
        <path d="M88 108 L92 170 L105 170 L96 108 Z" fill="url(#shineGrad)" />

        {/* Trophy handles */}
        <path d="M90 115 Q65 115 65 130 Q65 145 90 145" fill="none" stroke="#c4b5fd" strokeWidth="5" strokeLinecap="round" opacity="0.7" filter="url(#glow)" />
        <path d="M150 115 Q175 115 175 130 Q175 145 150 145" fill="none" stroke="#c4b5fd" strokeWidth="5" strokeLinecap="round" opacity="0.7" filter="url(#glow)" />

        {/* Crystal facets on trophy */}
        <polygon points="120,105 105,130 120,125" fill="#c4b5fd" opacity="0.4" />
        <polygon points="120,105 135,130 120,125" fill="#7c3aed" opacity="0.5" />
        <polygon points="105,130 120,155 120,125" fill="#a78bfa" opacity="0.3" />
        <polygon points="135,130 120,155 120,125" fill="#4c1d95" opacity="0.5" />

        {/* Trophy base/stem */}
        <rect x="108" y="180" width="24" height="12" rx="3" fill="url(#baseGrad)" />
        {/* Trophy stand */}
        <rect x="95" y="192" width="50" height="10" rx="5" fill="url(#baseGrad)" />

        {/* ZIP text on trophy */}
        <text x="120" y="168" textAnchor="middle" fontFamily="monospace" fontSize="13" fontWeight="bold" fill="#e9d5ff" opacity="0.9" filter="url(#glow)">ZIP</text>

        {/* Sparkles */}
        {[
          [50, 55, 6], [185, 70, 4], [45, 170, 5], [195, 165, 4], [160, 50, 5], [70, 140, 4],
        ].map(([x, y, size], i) => (
          <g key={i} transform={`translate(${x}, ${y})`}>
            <line x1="0" y1={-size} x2="0" y2={size} stroke="#c4b5fd" strokeWidth="1.5" opacity="0.7" />
            <line x1={-size} y1="0" x2={size} y2="0" stroke="#c4b5fd" strokeWidth="1.5" opacity="0.7" />
          </g>
        ))}

        {/* OG Champion label */}
        <text x="120" y="228" textAnchor="middle" fontFamily="monospace" fontSize="9" fontWeight="bold" fill="#a78bfa" letterSpacing="3" opacity="0.8">OG CHAMPION</text>
      </svg>

      {/* Overlay gradient at bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 h-16"
        style={{ background: "linear-gradient(to top, #0a0a0a80, transparent)" }}
      />

      {/* Edition badge */}
      <div
        className="absolute top-3 right-3 px-2.5 py-1 rounded-xl text-xs font-black"
        style={{ backgroundColor: "#a78bfa20", border: "1px solid #a78bfa60", color: "#c4b5fd", backdropFilter: "blur(8px)" }}
      >
        #1 / 1000
      </div>
    </div>
  );
}

export function NftDetails() {
  const { data: user } = useFarcasterUser();
  const countdown = useCountdown(MINT_DATE);
  const [isWL, setIsWL] = useState(false);
  const [wlLoading, setWlLoading] = useState(true);

  useEffect(() => {
    if (!user?.fid) { setWlLoading(false); return; }
    getWhitelistStatus(user.fid).then((s) => {
      setIsWL(s?.status === "confirmed" || s?.status === "minted");
      setWlLoading(false);
    });
  }, [user?.fid]);

  return (
    <div className="px-4 pb-8 space-y-4 pt-1">

      {/* NFT art preview */}
      <NftArtPreview />

      {/* Name + description */}
      <div>
        <div
          className="text-2xl font-black tracking-tight"
          style={{ color: "#c4b5fd", textShadow: "0 0 20px #a78bfa60" }}
        >
          OG Champion NFT
        </div>
        <div className="text-gray-400 text-sm mt-1.5 leading-relaxed">
          A crystal trophy on-chain. The first 1,000 ZIP Puzzle players to secure their spot become OG Champions forever. Limited. Non-fungible. Yours.
        </div>
      </div>

      {/* Mint countdown */}
      <div
        className="rounded-2xl p-4"
        style={{
          background: "linear-gradient(135deg, #a78bfa12 0%, #7c3aed06 100%)",
          border: "1.5px solid #a78bfa40",
        }}
      >
        <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">MINT OPENS IN</div>
        {countdown.live ? (
          <div className="flex justify-between gap-2">
            <CountdownBlock value={countdown.days} label="DAYS" />
            <CountdownBlock value={countdown.hours} label="HRS" />
            <CountdownBlock value={countdown.mins} label="MIN" />
            <CountdownBlock value={countdown.secs} label="SEC" />
          </div>
        ) : (
          <div
            className="text-center py-3 rounded-xl font-bold text-lg"
            style={{ color: "#a78bfa", backgroundColor: "#a78bfa15" }}
          >
            🚀 Mint is LIVE!
          </div>
        )}
        <div className="text-center text-gray-600 text-xs mt-3">
          {MINT_DATE.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })} · 6:00 PM UTC
        </div>
      </div>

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
                style={{ backgroundColor: "#a78bfa20", border: "1px solid #a78bfa40" }}
              >
                ⭐
              </div>
              <div>
                <div className="text-white text-sm font-semibold">Whitelist Price</div>
                <div className="text-gray-600 text-xs">Whitelisted wallets only</div>
              </div>
            </div>
            <div className="text-right">
              <div
                className="text-base font-black"
                style={{ color: "#a78bfa" }}
              >
                {WL_PRICE_ETH} ETH
              </div>
              <div className="text-gray-600 text-xs">~$1.50</div>
            </div>
          </div>

          {/* Public price */}
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
                style={{ backgroundColor: "#00f5a015", border: "1px solid #00f5a030" }}
              >
                🌐
              </div>
              <div>
                <div className="text-white text-sm font-semibold">Public Price</div>
                <div className="text-gray-600 text-xs">Open to everyone</div>
              </div>
            </div>
            <div className="text-right">
              <div
                className="text-base font-black"
                style={{ color: "#00f5a0" }}
              >
                {PUBLIC_PRICE_ETH} ETH
              </div>
              <div className="text-gray-600 text-xs">~$6.00</div>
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
            backgroundColor: isWL ? "#a78bfa10" : "#141414",
            border: isWL ? "1.5px solid #a78bfa40" : "1.5px solid #1e1e1e",
          }}
        >
          <div className="text-2xl shrink-0">{isWL ? "⭐" : "🔒"}</div>
          <div className="flex-1">
            <div
              className="text-sm font-bold"
              style={{ color: isWL ? "#c4b5fd" : "#555" }}
            >
              {isWL ? "You're Whitelisted!" : "Not Whitelisted Yet"}
            </div>
            <div className="text-xs mt-0.5" style={{ color: isWL ? "#a78bfa90" : "#444" }}>
              {isWL
                ? `Mint at ${WL_PRICE_ETH} ETH — save ${(PUBLIC_PRICE_ETH - WL_PRICE_ETH).toFixed(4)} ETH vs public price`
                : "Complete tasks in the Earn tab to get whitelisted"}
            </div>
          </div>
          {isWL && (
            <div
              className="px-2.5 py-1 rounded-lg text-xs font-bold shrink-0"
              style={{ backgroundColor: "#a78bfa25", border: "1px solid #a78bfa50", color: "#a78bfa" }}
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
