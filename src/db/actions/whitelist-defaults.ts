// Plain TS file — NO "use server" directive
// Exports plain constants that can be used by both server actions and client components

export const WHITELIST_TASKS = [
  { id: "follow_x",         label: "Follow @anticswap on X",       points: 25 },
  { id: "follow_farcaster", label: "Follow @jhon90 on Farcaster",  points: 25 },
  { id: "join_telegram",    label: "Join Telegram group",           points: 20 },
  { id: "share_rank",       label: "Share ZIP on Farcaster",        points: 15 },
  { id: "play_3_days",      label: "Play 3 days in a row",          points: 15 },
] as const;

export type WhitelistTask = typeof WHITELIST_TASKS[number];

export type WhitelistStatus = {
  fid: number;
  completedTaskIds: string[];
  progress: number; // 0–100
  qualified: boolean;
  status: "pending" | "confirmed" | "minted";
  qualifiedAt: Date | null;
};
