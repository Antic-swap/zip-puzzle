"use client";

import { useEffect, useState } from "react";
import {
  getTokenInfo,
  type TokenInfo,
  type RoadmapPhase,
  type ExchangeListing,
  type TokenomicsSlice,
} from "@/db/actions/token-info-actions";
import {
  DEFAULT_ROADMAP,
  DEFAULT_LISTINGS,
  DEFAULT_TOKENOMICS,
} from "@/db/actions/token-info-defaults";

// ── Tokenomics donut chart (pure SVG) ────────────────────────────────────────

function DonutChart({ slices }: { slices: TokenomicsSlice[] }) {
  const size = 160;
  const r = 58;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const total = slices.reduce((s, x) => s + x.pct, 0);

  let offset = 0;
  const segments = slices.map((s) => {
    const len = (s.pct / total) * circ;
    const dash = `${len - 2} ${circ - len + 2}`;
    const seg = { ...s, dash, offset: circ - offset };
    offset += len;
    return seg;
  });

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Dark ring background */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1e1e1e" strokeWidth={22} />
        {segments.map((seg, i) => (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={20}
            strokeDasharray={seg.dash}
            strokeDashoffset={seg.offset}
            transform={`rotate(-90 ${cx} ${cy})`}
            strokeLinecap="butt"
          />
        ))}
        {/* Center label */}
        <text x={cx} y={cy - 6} textAnchor="middle" fill="#fff" fontSize={13} fontWeight="bold">100M</text>
        <text x={cx} y={cy + 10} textAnchor="middle" fill="#555" fontSize={9} fontWeight="bold" letterSpacing="1">TOTAL</text>
      </svg>

      {/* Legend */}
      <div className="w-full space-y-1.5">
        {slices.map((s) => (
          <div key={s.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              <span className="text-gray-400 text-xs">{s.label}</span>
            </div>
            <span className="text-white text-xs font-bold">{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: RoadmapPhase["status"] }) {
  const map = {
    done:     { label: "Done",    bg: "#00f5a020", border: "#00f5a050", color: "#00f5a0" },
    active:   { label: "Active",  bg: "#f5a62320", border: "#f5a62350", color: "#f5a623" },
    upcoming: { label: "Soon",    bg: "#ffffff10", border: "#ffffff20", color: "#666" },
  };
  const s = map[status];
  return (
    <span
      className="text-xs font-bold px-2 py-0.5 rounded-lg shrink-0"
      style={{ backgroundColor: s.bg, border: `1px solid ${s.border}`, color: s.color }}
    >
      {s.label}
    </span>
  );
}

function ExchangeBadge({ status }: { status: ExchangeListing["status"] }) {
  const map = {
    live:      { label: "Live",      color: "#00f5a0", bg: "#00f5a015", border: "#00f5a040" },
    announced: { label: "Announced", color: "#f5a623", bg: "#f5a62315", border: "#f5a62340" },
    tba:       { label: "TBA",       color: "#555",    bg: "#ffffff08", border: "#ffffff15" },
  };
  const s = map[status];
  return (
    <span
      className="text-xs font-bold px-2 py-0.5 rounded-lg"
      style={{ backgroundColor: s.bg, border: `1px solid ${s.border}`, color: s.color }}
    >
      {s.label}
    </span>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ZipTokenDetails() {
  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTokenInfo().then((d) => { setInfo(d); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <div className="px-4 pt-4 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-[#141414] border border-[#1e1e1e]" />
        ))}
      </div>
    );
  }

  const roadmap: RoadmapPhase[] = info?.roadmapJson ? JSON.parse(info.roadmapJson) : DEFAULT_ROADMAP;
  const listings: ExchangeListing[] = info?.listingsJson ? JSON.parse(info.listingsJson) : DEFAULT_LISTINGS;
  const tokenomics: TokenomicsSlice[] = info?.tokenomicsJson ? JSON.parse(info.tokenomicsJson) : DEFAULT_TOKENOMICS;

  return (
    <div className="px-4 pb-8 space-y-4 pt-1">

      {/* Hero card */}
      <div
        className="rounded-3xl p-5 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0a1a0a 0%, #050f05 100%)",
          border: "1.5px solid #1a2e1a",
        }}
      >
        {/* Background glow */}
        <div
          className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, #00f5a015 0%, transparent 70%)", transform: "translate(30%, -30%)" }}
        />
        <div className="flex items-center gap-4 relative">
          {/* Token logo */}
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-2xl shrink-0"
            style={{
              background: "linear-gradient(135deg, #00f5a030, #00f5a010)",
              border: "1.5px solid #00f5a040",
              color: "#00f5a0",
              textShadow: "0 0 20px #00f5a080",
            }}
          >
            Z
          </div>
          <div>
            <div className="text-white font-black text-xl tracking-tight">
              ZIP Token
            </div>
            <div className="text-gray-500 text-xs mt-0.5">{info?.ticker ?? "ZIP"} · {info?.chain ?? "Base"} Network</div>
            <div
              className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
              style={{ backgroundColor: "#00f5a015", border: "1px solid #00f5a040", color: "#00f5a0" }}
            >
              ERC-20
            </div>
          </div>
        </div>

        {/* Price + TGE row */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div
            className="rounded-2xl p-3 text-center"
            style={{ backgroundColor: "#0a0a0a", border: "1px solid #1a1a1a" }}
          >
            <div className="text-gray-600 text-xs mb-1">Token Price</div>
            <div className="text-white font-black text-base">{info?.tokenPrice ?? "TBA"}</div>
          </div>
          <div
            className="rounded-2xl p-3 text-center"
            style={{ backgroundColor: "#0a0a0a", border: "1px solid #1a1a1a" }}
          >
            <div className="text-gray-600 text-xs mb-1">TGE Date</div>
            <div
              className="font-black text-base"
              style={{ color: info?.tgeDate === "TBA" ? "#f5a623" : "#00f5a0" }}
            >
              {info?.tgeDate ?? "TBA"}
            </div>
          </div>
        </div>
      </div>

      {/* Supply details */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ border: "1.5px solid #1e1e1e" }}
      >
        <div
          className="px-4 py-3"
          style={{ backgroundColor: "#141414", borderBottom: "1px solid #1e1e1e" }}
        >
          <div className="text-xs font-bold tracking-widest text-gray-500">TOKEN DETAILS</div>
        </div>
        <div style={{ backgroundColor: "#0f0f0f" }}>
          {[
            { label: "Total Supply",        value: `${info?.totalSupply ?? "100,000,000"} ZIP`,    icon: "💰" },
            { label: "Circulating Supply",  value: info?.circulatingSupply ?? "TBA",                icon: "🔄" },
            { label: "Contract Address",    value: info?.contractAddress === "TBA" || !info?.contractAddress ? "TBA — deploying soon" : `${info.contractAddress.slice(0,6)}...${info.contractAddress.slice(-4)}`, icon: "📜" },
            { label: "Blockchain",          value: info?.chain ?? "Base",                           icon: "🔵" },
            { label: "Token Standard",      value: "ERC-20",                                        icon: "⚙️" },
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
              <span
                className="text-sm font-semibold font-mono"
                style={{ color: item.value.includes("TBA") ? "#f5a623" : "#fff" }}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tokenomics */}
      <div
        className="rounded-2xl p-4"
        style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
      >
        <div className="text-xs font-bold tracking-widest text-gray-500 mb-4">TOKENOMICS</div>
        <DonutChart slices={tokenomics} />
      </div>

      {/* Exchange listings */}
      <div>
        <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">EXCHANGE LISTINGS</div>
        <div className="space-y-2">
          {listings.map((ex) => (
            <a
              key={ex.name}
              href={ex.status === "live" ? ex.url : undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all active:scale-95"
              style={{
                backgroundColor: "#141414",
                border: "1.5px solid #1e1e1e",
                cursor: ex.status === "live" ? "pointer" : "default",
              }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-black shrink-0"
                style={{ backgroundColor: "#0a0a0a", border: "1px solid #222", color: "#888" }}
              >
                {ex.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-white text-sm font-semibold">{ex.name}</div>
                <div className="text-gray-600 text-xs">{ex.type === "CEX" ? "Centralized Exchange" : "Decentralized Exchange"}</div>
              </div>
              <ExchangeBadge status={ex.status} />
            </a>
          ))}
        </div>
      </div>

      {/* Roadmap */}
      <div>
        <div className="text-xs font-bold tracking-widest text-gray-500 mb-3">ROADMAP</div>
        <div className="relative">
          {/* Vertical line */}
          <div
            className="absolute left-[19px] top-5 bottom-5 w-px"
            style={{ backgroundColor: "#1e1e1e" }}
          />
          <div className="space-y-3">
            {roadmap.map((phase, i) => (
              <div key={i} className="flex gap-3">
                {/* Timeline dot */}
                <div className="flex flex-col items-center shrink-0 mt-1">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-black z-10 relative"
                    style={{
                      backgroundColor: phase.status === "done" ? "#00f5a020" : phase.status === "active" ? "#f5a62320" : "#141414",
                      border: phase.status === "done" ? "2px solid #00f5a060" : phase.status === "active" ? "2px solid #f5a62360" : "2px solid #222",
                      color: phase.status === "done" ? "#00f5a0" : phase.status === "active" ? "#f5a623" : "#444",
                    }}
                  >
                    {phase.status === "done" ? "✓" : i + 1}
                  </div>
                </div>

                {/* Content */}
                <div
                  className="flex-1 rounded-2xl p-4 mb-1"
                  style={{
                    backgroundColor: phase.status === "active" ? "#1a140a" : "#141414",
                    border: phase.status === "active" ? "1.5px solid #f5a62330" : "1.5px solid #1e1e1e",
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div
                        className="text-xs font-bold tracking-widest"
                        style={{ color: phase.status === "active" ? "#f5a623" : "#444" }}
                      >
                        {phase.phase.toUpperCase()}
                      </div>
                      <div className="text-white font-bold text-sm mt-0.5">{phase.title}</div>
                    </div>
                    <StatusBadge status={phase.status} />
                  </div>
                  <ul className="space-y-1.5">
                    {phase.items.map((item, j) => (
                      <li key={j} className="flex items-start gap-2">
                        <span
                          className="text-xs mt-0.5 shrink-0"
                          style={{ color: phase.status === "done" ? "#00f5a0" : phase.status === "active" ? "#f5a623" : "#333" }}
                        >
                          {phase.status === "done" ? "✓" : "·"}
                        </span>
                        <span
                          className="text-xs leading-relaxed"
                          style={{ color: phase.status === "upcoming" ? "#444" : "#888" }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TGE disclaimer */}
      <div
        className="rounded-2xl p-4 flex gap-3 items-start"
        style={{ backgroundColor: "#141414", border: "1.5px solid #1e1e1e" }}
      >
        <span className="text-xl shrink-0">⚡</span>
        <div className="text-xs text-gray-500 leading-relaxed">
          ZIP tokens are earned by playing daily puzzles, completing social tasks, and finishing in the weekly top 20.
          All earned ZIP will be airdropped at TGE to verified wallets.
          TGE date will be announced — follow <span className="text-white font-semibold">@jhon90</span> on Farcaster for updates.
        </div>
      </div>

    </div>
  );
}
