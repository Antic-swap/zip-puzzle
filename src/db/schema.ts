import { pgTable, text, integer, boolean, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Key-Value Store Table — DO NOT EDIT
 */
export const kv = pgTable("kv", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** Daily solves — one row per (fid, dateKey) */
export const dailySolves = pgTable("daily_solves", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  dateKey: text("date_key").notNull(),
  puzzleName: text("puzzle_name").notNull(),
  elapsedMs: integer("elapsed_ms").notNull(),
  moves: integer("moves").notNull(),
  hintsUsed: integer("hints_used").notNull().default(0),
  solvedAt: timestamp("solved_at").defaultNow().notNull(),
});

/** Daily streaks — one row per fid */
export const dailyStreaks = pgTable("daily_streaks", {
  fid: integer("fid").primaryKey(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  currentStreak: integer("current_streak").notNull().default(1),
  bestStreak: integer("best_streak").notNull().default(1),
  lastDateKey: text("last_date_key").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Completed social tasks per player — one row per (fid, taskType) */
export const playerTasks = pgTable("player_tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  taskType: text("task_type").notNull(), // "follow_x" | "follow_farcaster" | "join_telegram"
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

/** Weekly scores — computed/cached score per (fid, weekKey) */
export const weeklyScores = pgTable("weekly_scores", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  weekKey: text("week_key").notNull(), // "week-2026-03-29"
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  score: integer("score").notNull().default(0),
  streakDays: integer("streak_days").notNull().default(0),
  avgElapsedMs: integer("avg_elapsed_ms").notNull().default(0),
  taskPoints: integer("task_points").notNull().default(0),
  reputationPoints: integer("reputation_points").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Reward history — every ZIP/USDC/NFT reward ever sent */
export const rewardHistory = pgTable("reward_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  rewardType: text("reward_type").notNull(), // "zip_daily" | "zip_weekly" | "usdc_custom" | "nft_weekly"
  amount: text("amount"),                    // token amount or USDC amount string
  txHash: text("tx_hash"),
  weekKey: text("week_key"),
  dateKey: text("date_key"),
  note: text("note"),                        // creator note for custom USDC rewards
  status: text("status").notNull().default("pending"), // "pending" | "sent" | "failed"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  sentAt: timestamp("sent_at"),
});

/** OG NFT whitelist — one row per whitelisted fid */
export const nftWhitelist = pgTable("nft_whitelist", {
  fid: integer("fid").primaryKey(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  completedTasks: text("completed_tasks").notNull().default("[]"), // JSON array of task ids
  qualifiedAt: timestamp("qualified_at"),   // when they first hit 100%
  status: text("status").notNull().default("pending"), // "pending" | "confirmed" | "minted"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** ZIP distribution toggle — creator can pause/resume daily drops */
export const appConfig = pgTable("app_config", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Creator-published custom puzzles — one row per published puzzle */
export const customPuzzles = pgTable("custom_puzzles", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  gridSize: integer("grid_size").notNull().default(7),
  dotsJson: text("dots_json").notNull(),   // JSON: [{row,col,number}]
  isActive: boolean("is_active").notNull().default(false),
  publishedAt: timestamp("published_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
